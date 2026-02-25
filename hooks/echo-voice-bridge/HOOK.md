---
name: echo-voice-bridge
description: "Bridge to ECHO Speak v2.0 TTS/STT with personality-specific voice clones"
metadata:
  {
    "openclaw":
      {
        "emoji": "🎤",
        "events": ["message:sent"],
        "requires": { "env": ["ECHO_SPEAK_URL"] },
      },
  }
---

# Echo Voice Bridge Hook

Connects OpenClaw to ECHO Speak v2.0 — a Qwen3-TTS + Whisper + Demucs voice engine with 6 cloned voices and 19 emotion tags.

## What It Does

- **On message:sent** — When voice mode is active, converts the assistant's text response to speech using the active personality's voice clone and sends the audio to the channel

## Voices

| Voice | ID | Personality |
|-------|----|-------------|
| Echo | keDMh3sQlEXKM4EQxvvi | Default AI |
| Bree | pzKXffibtCDxnrVO8d1U | Friendly assistant |
| GS343 | 8ATB4Ory7NkyCVRpePdw | Error healer (Cartesia) |
| Prometheus | WSd8ZDUcldL8KQKxz1KN | Security/OSINT |
| Phoenix | SOYHLrjzK2X1ezoPC6cr | Auto-healing |
| Commander | B5SCR8VDENzUF0L4eZY8 | Bobby McWilliams |

## Emotion Tags

Supports: [laughs] [whispers] [sighs] [sarcastic] [excited] [crying] [curious] and 12 more

## Configuration

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "echo-voice-bridge": {
          "enabled": true,
          "defaultVoice": "echo",
          "voiceMode": "auto"
        }
      }
    }
  }
}
```
