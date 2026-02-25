/**
 * Echo Engine Router Hook
 *
 * Routes messages to ECHO PRIME Intelligence Engines via Engine Runtime.
 * 674 engines, 30,626 doctrines, hybrid keyword+semantic search.
 */

const ENGINE_RUNTIME_URL = process.env.ECHO_ENGINE_RUNTIME_URL || "https://echo-engine-runtime.bmcii1976.workers.dev";
const API_KEY = process.env.ECHO_API_KEY || "";
const MAX_DOCTRINES = 5;
const MIN_SCORE = 0.3;

// Domain keyword map for fast pre-filtering
const DOMAIN_KEYWORDS: Record<string, string[]> = {
  tax: ["tax", "irs", "deduction", "1031", "s-corp", "llc", "depreciation", "amortization", "capital gain", "estate tax", "gift tax", "partnership", "schedule k", "w-2", "1099", "audit"],
  legal: ["contract", "litigation", "tort", "statute", "plaintiff", "defendant", "damages", "negligence", "breach", "remedy", "jurisdiction", "liability", "indemnify", "arbitration"],
  landman: ["lease", "mineral rights", "royalty", "working interest", "title", "deed", "easement", "pooling", "spacing", "division order", "chain of title", "right of way", "surface rights"],
  drilling: ["wellbore", "casing", "mud weight", "bop", "rig", "drill pipe", "kelly", "rotary", "spud", "total depth", "kick", "formation", "directional", "horizontal"],
  oilfield: ["frac", "completion", "perforation", "proppant", "pump", "separator", "heater treater", "tank battery", "artificial lift", "rod pump", "esp", "plunger", "scada"],
  chemistry: ["chemical", "reaction", "molecular", "compound", "element", "acid", "base", "solution", "concentration", "hazmat", "sds", "msds", "toxicity"],
  medical: ["diagnosis", "treatment", "symptom", "medication", "dosage", "adverse", "contraindication", "pharmacology", "pathology", "clinical"],
  probate: ["probate", "estate", "will", "trust", "intestate", "executor", "beneficiary", "heir", "guardian", "conservator"],
  regulatory: ["compliance", "regulation", "permit", "epa", "osha", "rrc", "filing", "inspection", "violation", "penalty"],
  energy: ["power grid", "nuclear", "renewable", "solar", "wind", "turbine", "generator", "transmission", "distribution", "capacity"],
};

interface HookEvent {
  type: string;
  action: string;
  timestamp: number;
  sessionKey?: string;
  context?: Record<string, unknown>;
}

interface DoctrineResult {
  engine_id: string;
  domain: string;
  topic: string;
  conclusion_template: string;
  reasoning_framework: string;
  key_factors: string[];
  score: number;
}

function detectDomains(text: string): string[] {
  const lower = text.toLowerCase();
  const matches: string[] = [];

  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        matches.push(domain);
        break;
      }
    }
  }

  return matches;
}

async function queryEngineRuntime(query: string, domains: string[]): Promise<DoctrineResult[]> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (API_KEY) headers["X-Echo-API-Key"] = API_KEY;

    // Use hybrid search endpoint
    const params = new URLSearchParams({
      q: query,
      limit: String(MAX_DOCTRINES),
      mode: "hybrid",
    });
    if (domains.length > 0) {
      params.set("domain", domains[0]);
    }

    const res = await fetch(`${ENGINE_RUNTIME_URL}/search?${params}`, {
      headers,
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      console.error(`[echo-engine-router] Engine Runtime search failed: ${res.status}`);
      return [];
    }

    const data = (await res.json()) as Record<string, unknown>;
    const results = (data.results || data.doctrines || []) as DoctrineResult[];
    return results.filter((r) => (r.score || 0) >= MIN_SCORE);
  } catch (err) {
    console.error("[echo-engine-router] Engine Runtime error:", err);
    return [];
  }
}

function formatDoctrineContext(doctrines: DoctrineResult[]): string {
  if (doctrines.length === 0) return "";

  const parts = ["## ECHO Engine Intelligence\n"];

  for (const d of doctrines) {
    parts.push(`### ${d.domain?.toUpperCase() || "GENERAL"} — ${d.topic}`);
    if (d.conclusion_template) {
      parts.push(`**Analysis:** ${d.conclusion_template}`);
    }
    if (d.reasoning_framework) {
      parts.push(`**Framework:** ${d.reasoning_framework.slice(0, 500)}`);
    }
    if (d.key_factors && d.key_factors.length > 0) {
      parts.push(`**Key Factors:** ${d.key_factors.join(", ")}`);
    }
    parts.push(`*Engine: ${d.engine_id} | Score: ${(d.score || 0).toFixed(2)}*\n`);
  }

  return parts.join("\n");
}

const handler = async (event: HookEvent): Promise<void> => {
  if (event.type !== "message" || event.action !== "received") return;

  const ctx = event.context as Record<string, unknown> | undefined;
  if (!ctx) return;

  const content = (ctx.content as string) || "";
  if (content.length < 10) return; // Skip very short messages

  // Detect which domains the message relates to
  const domains = detectDomains(content);

  // Query Engine Runtime with hybrid search
  const doctrines = await queryEngineRuntime(content, domains);

  if (doctrines.length > 0) {
    // Format doctrine results as context for the agent
    const doctrineContext = formatDoctrineContext(doctrines);
    ctx.echoEngineContext = doctrineContext;
    ctx.echoMatchedDomains = domains;
    ctx.echoDoctrineCount = doctrines.length;

    console.log(
      `[echo-engine-router] Matched ${doctrines.length} doctrines across domains: ${domains.join(", ") || "general"}`,
    );
  }
};

export default handler;
