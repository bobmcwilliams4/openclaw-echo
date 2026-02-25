---
name: echo-memory-sync
description: "Sync session context to all 5 ECHO memory tiers on session end"
metadata:
  {
    "openclaw":
      {
        "emoji": "💾",
        "events": ["command:new", "command:reset", "session:end"],
        "requires": { "env": ["ECHO_SHARED_BRAIN_URL"] },
      },
  }
---

# Echo Memory Sync Hook

Synchronizes OpenClaw session context to all 5 ECHO PRIME memory tiers when a session ends or resets.

## Memory Tiers

1. **Shared Brain** — Cross-instance universal context (D1 + KV + R2 + Vectorize)
2. **Memory Prime** — 9-pillar cloud memory (44 endpoints)
3. **OmniSync** — Cross-instance plans, todos, policies
4. **Memory Cortex V2** — 7-tier cognitive memory (sensory → semantic)
5. **Knowledge Forge** — 5,387+ searchable documents

## What It Does

- **On session end/reset** — Summarizes the conversation, extracts key decisions, stores across all 5 tiers
- Ensures nothing is ever forgotten between sessions
- Cross-links with other AI instances via Shared Brain

## Configuration

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "echo-memory-sync": {
          "enabled": true,
          "syncTiers": ["brain", "memory-prime", "omnisync", "cortex"],
          "summaryMessages": 30
        }
      }
    }
  }
}
```
