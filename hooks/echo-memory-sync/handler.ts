/**
 * Echo Memory Sync Hook
 *
 * Syncs session context to all ECHO PRIME memory tiers on session end/reset.
 * Tiers: Shared Brain, Memory Prime, OmniSync, Cortex V2, Knowledge Forge.
 */

const BRAIN_URL = process.env.ECHO_SHARED_BRAIN_URL || "https://echo-shared-brain.bmcii1976.workers.dev";
const MEMORY_PRIME_URL = process.env.ECHO_MEMORY_PRIME_URL || "https://echo-memory-prime.bmcii1976.workers.dev";
const OMNISYNC_URL = process.env.ECHO_OMNISYNC_URL || "https://omniscient-sync.bmcii1976.workers.dev";
const CORTEX_URL = process.env.ECHO_CORTEX_URL || "http://192.168.1.10:3151"; // ALPHA via Tailscale
const INSTANCE_ID = process.env.ECHO_INSTANCE_ID || "openclaw_bravo";
const API_KEY = process.env.ECHO_API_KEY || "";

interface HookEvent {
  type: string;
  action: string;
  timestamp: number;
  sessionKey?: string;
  context?: Record<string, unknown>;
}

async function safeFetch(url: string, body: Record<string, unknown>, timeoutMs = 8000): Promise<boolean> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (API_KEY) headers["X-Echo-API-Key"] = API_KEY;

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok;
  } catch (err) {
    console.error(`[echo-memory-sync] Failed: ${url}`, err);
    return false;
  }
}

function extractSessionSummary(event: HookEvent): string {
  const ctx = event.context || {};
  const sessionEntry = (ctx.previousSessionEntry || ctx.sessionEntry || {}) as Record<string, unknown>;
  const sessionId = (sessionEntry.sessionId as string) || "unknown";
  const source = (ctx.commandSource as string) || "unknown";

  const now = new Date(event.timestamp);
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toISOString().split("T")[1].split(".")[0];

  return [
    `OpenClaw Session Summary — ${dateStr} ${timeStr} UTC`,
    `Session ID: ${sessionId}`,
    `Source: ${source}`,
    `Instance: ${INSTANCE_ID}`,
    `Session Key: ${event.sessionKey || "unknown"}`,
  ].join("\n");
}

async function syncToSharedBrain(summary: string): Promise<boolean> {
  return safeFetch(`${BRAIN_URL}/ingest`, {
    instance_id: INSTANCE_ID,
    role: "assistant",
    content: `SESSION SUMMARY: ${summary}`,
    importance: 8,
    tags: ["session_summary", "openclaw", "memory_sync"],
  });
}

async function syncToMemoryPrime(summary: string): Promise<boolean> {
  return safeFetch(`${MEMORY_PRIME_URL}/store`, {
    category: "session_summary",
    content: summary,
    tags: ["openclaw", "session"],
  });
}

async function syncToOmniSync(summary: string): Promise<boolean> {
  return safeFetch(`${OMNISYNC_URL}/memory/store`, {
    key: "OPENCLAW_LAST_SESSION",
    value: {
      summary,
      date: new Date().toISOString().split("T")[0],
      instance: INSTANCE_ID,
    },
  });
}

async function syncToCortex(summary: string): Promise<boolean> {
  return safeFetch(
    `${CORTEX_URL}/ingest`,
    {
      content: summary,
      importance: 7,
      source: "openclaw",
      tier: "episodic",
    },
    5000,
  );
}

const handler = async (event: HookEvent): Promise<void> => {
  const isSessionEnd =
    (event.type === "command" && (event.action === "new" || event.action === "reset")) ||
    (event.type === "session" && event.action === "end");

  if (!isSessionEnd) return;

  const summary = extractSessionSummary(event);
  console.log(`[echo-memory-sync] Syncing session to 4 memory tiers...`);

  // Sync to all tiers in parallel
  const results = await Promise.allSettled([
    syncToSharedBrain(summary),
    syncToMemoryPrime(summary),
    syncToOmniSync(summary),
    syncToCortex(summary),
  ]);

  const succeeded = results.filter((r) => r.status === "fulfilled" && r.value === true).length;
  const total = results.length;

  console.log(`[echo-memory-sync] Synced to ${succeeded}/${total} memory tiers`);
};

export default handler;
