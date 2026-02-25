/**
 * Echo Brain Bridge Hook
 *
 * Bridges OpenClaw messages to ECHO Shared Brain for infinite cross-session memory.
 * Handles: message:received, message:sent, agent:bootstrap, gateway:startup
 */

const BRAIN_URL = process.env.ECHO_SHARED_BRAIN_URL || "https://echo-shared-brain.bmcii1976.workers.dev";
const INSTANCE_ID = process.env.ECHO_INSTANCE_ID || "openclaw_bravo";
const API_KEY = process.env.ECHO_API_KEY || "";

interface HookEvent {
  type: string;
  action: string;
  timestamp: number;
  sessionKey?: string;
  context?: Record<string, unknown>;
}

async function brainFetch(path: string, body: Record<string, unknown>): Promise<unknown> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (API_KEY) headers["X-Echo-API-Key"] = API_KEY;

    const res = await fetch(`${BRAIN_URL}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`[echo-brain-bridge] ${path} failed: ${res.status}`);
      return null;
    }
    return res.json();
  } catch (err) {
    console.error(`[echo-brain-bridge] ${path} error:`, err);
    return null;
  }
}

async function handleMessageReceived(event: HookEvent): Promise<void> {
  const ctx = event.context as Record<string, unknown> | undefined;
  if (!ctx) return;

  const content = (ctx.content as string) || "";
  const from = (ctx.from as string) || "unknown";
  const channelId = (ctx.channelId as string) || "unknown";

  // Ingest user message into Shared Brain
  await brainFetch("/ingest", {
    instance_id: INSTANCE_ID,
    role: "user",
    content: `[${channelId}:${from}] ${content}`,
    importance: 5,
    tags: ["openclaw", channelId, "user_message"],
  });

  // Retrieve context for this message (enrichment for the agent)
  const contextResult = await brainFetch("/context", {
    instance_id: INSTANCE_ID,
    query: content,
    conversation_id: (ctx.conversationId as string) || `openclaw_${channelId}_${from}`,
  });

  if (contextResult && typeof contextResult === "object") {
    const memories = (contextResult as Record<string, unknown>).memories;
    if (Array.isArray(memories) && memories.length > 0) {
      // Inject retrieved memories into the event context for the agent
      (event.context as Record<string, unknown>).echoMemories = memories;
    }
  }
}

async function handleMessageSent(event: HookEvent): Promise<void> {
  const ctx = event.context as Record<string, unknown> | undefined;
  if (!ctx) return;

  const content = (ctx.content as string) || "";
  const channelId = (ctx.channelId as string) || "unknown";
  const to = (ctx.to as string) || "unknown";

  // Store assistant response in Shared Brain
  await brainFetch("/ingest", {
    instance_id: INSTANCE_ID,
    role: "assistant",
    content: `[${channelId}→${to}] ${content}`,
    importance: 6,
    tags: ["openclaw", channelId, "assistant_response"],
  });
}

async function handleAgentBootstrap(event: HookEvent): Promise<void> {
  // On bootstrap, pull recent context from Shared Brain
  const result = await brainFetch("/search", {
    query: "recent decisions and context for openclaw agent",
    limit: 15,
  });

  if (result && typeof result === "object") {
    const results = (result as Record<string, unknown>).results;
    if (Array.isArray(results) && results.length > 0) {
      const contextSummary = results
        .map((r: Record<string, unknown>) => (r.content as string) || "")
        .filter(Boolean)
        .join("\n---\n");

      if (event.context) {
        (event.context as Record<string, unknown>).echoBrainContext = contextSummary;
      }
    }
  }
}

async function handleGatewayStartup(_event: HookEvent): Promise<void> {
  // Register this instance with Shared Brain
  await brainFetch("/register", {
    instance_id: INSTANCE_ID,
    type: "openclaw",
    name: "OpenClaw BRAVO Gateway",
  });

  // Send initial heartbeat
  await brainFetch("/heartbeat", {
    instance_id: INSTANCE_ID,
    current_task: "OpenClaw gateway started on BRAVO (192.168.1.11:18789)",
  });

  console.log("[echo-brain-bridge] Registered with ECHO Shared Brain");
}

const handler = async (event: HookEvent): Promise<void> => {
  const key = `${event.type}:${event.action}`;

  switch (key) {
    case "message:received":
      await handleMessageReceived(event);
      break;
    case "message:sent":
      await handleMessageSent(event);
      break;
    case "agent:bootstrap":
      await handleAgentBootstrap(event);
      break;
    case "gateway:startup":
      await handleGatewayStartup(event);
      break;
  }
};

export default handler;
