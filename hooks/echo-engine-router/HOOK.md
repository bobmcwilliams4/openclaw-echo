---
name: echo-engine-router
description: "Route messages to ECHO PRIME Intelligence Engines by domain keyword matching"
metadata:
  {
    "openclaw":
      {
        "emoji": "⚡",
        "events": ["message:received"],
        "requires": { "env": ["ECHO_ENGINE_RUNTIME_URL"] },
      },
  }
---

# Echo Engine Router Hook

Routes incoming messages to the appropriate ECHO PRIME Intelligence Engine based on domain keyword matching. 674 engines across 65+ domains including Tax, Legal, Landman, Drilling, Chemistry, Medical, and more.

## What It Does

- **On message:received** — Analyzes message content for domain keywords, queries the Engine Runtime for relevant doctrine, injects expert knowledge into the agent context

## Routing Logic

1. Parse message for domain keywords (tax, lease, drilling, contract, etc.)
2. Query Echo Engine Runtime hybrid search (keyword + semantic)
3. Inject top doctrine matches as agent context
4. Agent responds with engine-backed expertise

## Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `runtimeUrl` | string | env `ECHO_ENGINE_RUNTIME_URL` | Engine Runtime Worker URL |
| `maxDoctrines` | number | 5 | Max doctrine results to inject |
| `minScore` | number | 0.3 | Minimum relevance score threshold |

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "echo-engine-router": {
          "enabled": true,
          "maxDoctrines": 5,
          "minScore": 0.3
        }
      }
    }
  }
}
```
