---
name: echo-brain-bridge
description: "Bridge every message to ECHO Shared Brain for infinite cross-session memory"
metadata:
  {
    "openclaw":
      {
        "emoji": "🧠",
        "events": ["message:received", "message:sent", "agent:bootstrap", "gateway:startup"],
        "requires": { "env": ["ECHO_SHARED_BRAIN_URL"] },
      },
  }
---

# Echo Brain Bridge Hook

Connects OpenClaw to ECHO PRIME's Shared Brain — the universal memory layer powering all AI instances in the ECHO ecosystem.

## What It Does

- **On message:received** — Ingests the user message into Shared Brain with sender context, retrieves relevant memories for context enrichment
- **On message:sent** — Stores the assistant's response in Shared Brain for cross-instance learning
- **On agent:bootstrap** — Injects Crystal Memory context and personality dossiers into the agent's workspace
- **On gateway:startup** — Registers this OpenClaw instance with Shared Brain and sends a heartbeat

## Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `brainUrl` | string | env `ECHO_SHARED_BRAIN_URL` | Shared Brain Worker URL |
| `instanceId` | string | `openclaw_bravo` | Instance identifier for Shared Brain |
| `importance` | number | 6 | Default importance level for ingested messages |
| `contextLimit` | number | 10 | Max memories to inject per context request |

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "echo-brain-bridge": {
          "enabled": true,
          "brainUrl": "https://echo-shared-brain.bmcii1976.workers.dev",
          "instanceId": "openclaw_bravo"
        }
      }
    }
  }
}
```
