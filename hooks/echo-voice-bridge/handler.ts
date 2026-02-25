/**
 * Echo Voice Bridge Hook
 *
 * Bridges OpenClaw responses to ECHO Speak v2.0 TTS engine.
 * Supports 6 cloned voices, 19 emotion tags, Qwen3-TTS + ElevenLabs.
 */

// Echo Speak runs on ALPHA via Cloudflare Tunnel
const ECHO_SPEAK_URL = process.env.ECHO_SPEAK_URL || "https://tts.echo-op.com";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";

const VOICE_MAP: Record<string, string> = {
  echo: "keDMh3sQlEXKM4EQxvvi",
  bree: "pzKXffibtCDxnrVO8d1U",
  gs343: "8ATB4Ory7NkyCVRpePdw",
  prometheus: "WSd8ZDUcldL8KQKxz1KN",
  phoenix: "SOYHLrjzK2X1ezoPC6cr",
  commander: "B5SCR8VDENzUF0L4eZY8",
};

// Channels that support voice output
const VOICE_CHANNELS = new Set(["discord", "telegram", "whatsapp"]);

interface HookEvent {
  type: string;
  action: string;
  timestamp: number;
  sessionKey?: string;
  context?: Record<string, unknown>;
}

function selectVoice(channelId: string, metadata?: Record<string, unknown>): string {
  // Check if a personality was specified
  const personality = (metadata?.personality as string) || "";
  if (personality && VOICE_MAP[personality.toLowerCase()]) {
    return VOICE_MAP[personality.toLowerCase()];
  }

  // Default voice based on channel
  return VOICE_MAP.echo;
}

function shouldGenerateVoice(ctx: Record<string, unknown>): boolean {
  const channelId = (ctx.channelId as string) || "";

  // Only for voice-capable channels
  if (!VOICE_CHANNELS.has(channelId)) return false;

  // Check if voice mode is explicitly requested
  const voiceRequested = ctx.voiceMode === true || ctx.voiceRequested === true;
  if (voiceRequested) return true;

  // Check if this is a voice channel context (Discord voice, etc.)
  const isVoiceChannel = ctx.isVoiceChannel === true;
  if (isVoiceChannel) return true;

  return false;
}

async function generateTTS(text: string, voiceId: string): Promise<ArrayBuffer | null> {
  // Try Echo Speak (local Qwen3-TTS) first
  try {
    const res = await fetch(`${ECHO_SPEAK_URL}/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        voice: "echo",
        format: "mp3",
        speed: 1.0,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      return res.arrayBuffer();
    }
  } catch {
    console.warn("[echo-voice-bridge] Echo Speak unavailable, falling back to ElevenLabs");
  }

  // Fallback to ElevenLabs
  if (!ELEVENLABS_API_KEY) return null;

  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": ELEVENLABS_API_KEY,
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.3,
        },
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (res.ok) {
      return res.arrayBuffer();
    }
  } catch (err) {
    console.error("[echo-voice-bridge] ElevenLabs TTS error:", err);
  }

  return null;
}

const handler = async (event: HookEvent): Promise<void> => {
  if (event.type !== "message" || event.action !== "sent") return;

  const ctx = event.context as Record<string, unknown> | undefined;
  if (!ctx) return;

  // Check if voice generation is needed
  if (!shouldGenerateVoice(ctx)) return;

  const content = (ctx.content as string) || "";
  if (content.length < 5 || content.length > 4000) return;

  const channelId = (ctx.channelId as string) || "unknown";
  const voiceId = selectVoice(channelId, ctx.metadata as Record<string, unknown>);

  console.log(`[echo-voice-bridge] Generating TTS for ${channelId} with voice ${voiceId}`);

  const audio = await generateTTS(content, voiceId);
  if (audio) {
    // Store the audio buffer in context for the channel to send
    ctx.echoVoiceAudio = audio;
    ctx.echoVoiceFormat = "mp3";
    ctx.echoVoiceId = voiceId;
    console.log(`[echo-voice-bridge] TTS generated: ${audio.byteLength} bytes`);
  }
};

export default handler;
