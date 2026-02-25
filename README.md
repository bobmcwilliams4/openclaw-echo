# OpenClaw-ECHO PRIME Integration

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![OpenClaw](https://img.shields.io/badge/OpenClaw-Gateway-orange.svg)](https://openclaw.ai)
[![ECHO PRIME](https://img.shields.io/badge/ECHO-PRIME-red.svg)](https://echo-op.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020.svg)](https://workers.cloudflare.com/)

Hooks, configuration, cron jobs, and deployment scripts that connect an [OpenClaw](https://openclaw.ai) messaging gateway to the **ECHO OMEGA PRIME** autonomous intelligence platform. Deploy on a dedicated node (BRAVO) to give Discord, Telegram, and WhatsApp users direct access to 674+ Intelligence Engines, a 5-tier memory system, 6 cloned AI voices, and scheduled autonomous tasks.

---

## Architecture

```mermaid
flowchart TD
    subgraph Channels
        DC[Discord]
        TG[Telegram]
        WA[WhatsApp]
    end

    subgraph BRAVO ["BRAVO Node (192.168.1.11)"]
        GW[OpenClaw Gateway :18789]
        H1[echo-brain-bridge]
        H2[echo-engine-router]
        H3[echo-voice-bridge]
        H4[echo-memory-sync]
        CRON[Cron Scheduler]
    end

    subgraph ECHO ["ECHO PRIME (Cloudflare Workers)"]
        SB[Shared Brain]
        ER[Engine Runtime<br/>674 engines / 30K doctrines]
        MP[Memory Prime<br/>44 endpoints]
        OS[OmniSync]
        ES[Echo Speak v2<br/>Qwen3-TTS]
        KS[Knowledge Scout]
        FX[FORGE-X Cloud]
    end

    DC & TG & WA --> GW
    GW --> H1 & H2 & H3 & H4
    H1 -->|ingest / context / search| SB
    H2 -->|hybrid search| ER
    H3 -->|TTS / ElevenLabs| ES
    H4 -->|session sync| SB & MP & OS
    CRON -->|heartbeat / briefing / scan| SB & KS & FX
```

---

## Features

### 4 Integration Hooks

| Hook | Events | Purpose |
|------|--------|---------|
| **echo-brain-bridge** | `message:received`, `message:sent`, `agent:bootstrap`, `gateway:startup` | Bridges every message to ECHO Shared Brain for infinite cross-session memory. Retrieves relevant context on each incoming message and injects it into the agent. |
| **echo-engine-router** | `message:received` | Domain keyword detection across 10+ fields (tax, legal, landman, drilling, oilfield, chemistry, medical, probate, regulatory, energy). Routes to Engine Runtime hybrid search and injects doctrine context. |
| **echo-voice-bridge** | `message:sent` | Converts assistant responses to speech using Echo Speak (Qwen3-TTS) with ElevenLabs fallback. 6 personality-specific voice clones, 19 emotion tags. |
| **echo-memory-sync** | `command:new`, `command:reset`, `session:end` | Syncs session summaries to 4 memory tiers in parallel: Shared Brain, Memory Prime, OmniSync, and Memory Cortex V2. |

### 6 Scheduled Cron Jobs

| Job | Schedule | Description |
|-----|----------|-------------|
| **ECHO Heartbeat** | Every 30 min | Sends a status heartbeat to Shared Brain |
| **Morning Briefing** | 7:00 AM CST daily | Generates an intelligence briefing from system health, Knowledge Scout discoveries, FORGE-X progress, and critical broadcasts |
| **Memory Consolidation** | 4:00 AM CST daily | Triggers fact consolidation and checks memory system health |
| **Knowledge Scout** | Every 6 hours | Triggers a Knowledge Scout scan across GitHub, HuggingFace, ArXiv, Reddit, HackerNews, RSS, and ProductHunt |
| **Engine Build Sweep** | Every 2 hours | Reports FORGE-X engine build queue progress |
| **Security Scan** | Midnight CST daily | Audits all worker health endpoints and checks for broadcast alerts |

### Multi-Model LLM Support

The gateway configuration supports 7 LLM providers with automatic fallback:

| Model | Alias | Role |
|-------|-------|------|
| `anthropic/claude-opus-4-6` | Opus | Premium reasoning |
| `anthropic/claude-sonnet-4-5` | Sonnet | Primary (default) |
| `openai/gpt-4.1` | GPT | Fallback #1 |
| `openai/gpt-4.1-mini` | GPT-Mini | Lightweight tasks, cron jobs |
| `groq/llama-3.3-70b-versatile` | Groq | Fallback #2 |
| `groq/llama-4-scout-17b-16e-instruct` | Scout | Fast inference |
| `deepseek/deepseek-chat` | DeepSeek | Alternative reasoning |

### Multi-Channel Messaging

- **Discord** -- Group chat via `@echo` mention, DM allowlist
- **Telegram** -- DM via pairing flow
- **WhatsApp** -- DM allowlist

---

## Repository Structure

```
openclaw-echo/
├── config/
│   ├── openclaw.json          # Gateway config (agents, channels, hooks, tools, TTS)
│   ├── .env                   # Environment template (API keys, ECHO URLs)
│   └── cron-jobs.json         # 6 scheduled autonomous tasks
├── hooks/
│   ├── echo-brain-bridge/
│   │   ├── handler.ts         # Shared Brain integration (152 lines)
│   │   └── HOOK.md            # Hook metadata and documentation
│   ├── echo-engine-router/
│   │   ├── handler.ts         # Engine Runtime routing (146 lines)
│   │   └── HOOK.md
│   ├── echo-memory-sync/
│   │   ├── handler.ts         # 4-tier memory sync (127 lines)
│   │   └── HOOK.md
│   └── echo-voice-bridge/
│       ├── handler.ts         # TTS with 6 voice clones (142 lines)
│       └── HOOK.md
└── scripts/
    ├── deploy-bravo.sh        # Full deployment script for BRAVO node (bash)
    └── stage-for-bravo.ps1    # Stage files from ALPHA to BRAVO (PowerShell)
```

---

## Setup

### Prerequisites

- A dedicated Linux node (BRAVO) with Docker and Docker Compose
- An [OpenClaw](https://openclaw.ai) installation (or Docker image)
- API keys for at least one LLM provider (Anthropic, OpenAI, Groq, or DeepSeek)
- ECHO PRIME Cloudflare Workers deployed (Shared Brain, Engine Runtime, Memory Prime, OmniSync)

### 1. Clone this repository

```bash
git clone https://github.com/bobmcwilliams4/openclaw-echo.git
cd openclaw-echo
```

### 2. Configure environment variables

Copy `config/.env` and fill in real values:

```bash
cp config/.env ~/.openclaw/.env
```

Required variables:

| Variable | Description |
|----------|-------------|
| `OPENCLAW_GATEWAY_TOKEN` | Gateway auth token (auto-generated by deploy script) |
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude models |
| `ECHO_SHARED_BRAIN_URL` | Shared Brain worker URL |
| `ECHO_ENGINE_RUNTIME_URL` | Engine Runtime worker URL |
| `ECHO_MEMORY_PRIME_URL` | Memory Prime worker URL |
| `ECHO_OMNISYNC_URL` | OmniSync worker URL |
| `ECHO_SPEAK_URL` | Echo Speak TTS endpoint |
| `ECHO_API_KEY` | ECHO PRIME API key for authenticated worker endpoints |
| `ELEVENLABS_API_KEY` | ElevenLabs API key (voice bridge fallback) |
| `BRAVE_API_KEY` | Brave Search API key (web search tool) |

### 3. Configure OpenClaw

Copy the gateway configuration:

```bash
cp config/openclaw.json ~/.openclaw/openclaw.json
```

Key configuration sections:

- **`agents`** -- Define the Echo Prime agent with system prompt, model fallback chain, and mention patterns
- **`channels`** -- Enable/disable Discord, Telegram, WhatsApp with per-channel DM policies
- **`hooks`** -- Enable the 4 ECHO integration hooks
- **`session`** -- Per-channel-peer sessions with 72-hour thread TTL, daily reset at 4 AM, 4-hour idle timeout
- **`tools`** -- Brave web search and browser automation
- **`tts`** -- ElevenLabs voice synthesis

### 4. Install cron jobs

```bash
cp config/cron-jobs.json ~/.openclaw/workspace/cron-jobs.json
```

---

## Deployment

### Automated (recommended)

**From ALPHA (Windows):**

```powershell
# Stage files and SCP to BRAVO
.\scripts\stage-for-bravo.ps1
```

**On BRAVO (Linux):**

```bash
# Full deployment: Docker build, config install, gateway start
bash ~/openclaw-echo-staging/scripts/deploy-bravo.sh
```

The deploy script performs 6 phases:

1. **Prerequisites** -- Verify Docker and Docker Compose
2. **Directory structure** -- Create `~/.openclaw/workspace/hooks/`, `memory/`, `sessions/`, `skills/`
3. **Clone OpenClaw** -- Pull or clone the OpenClaw repository
4. **Install config + hooks** -- Copy configuration, hooks, and cron jobs
5. **Build Docker image** -- Build the OpenClaw gateway container
6. **Start gateway** -- Launch via `docker compose up -d`

### Manual

```bash
# 1. Create directory structure
mkdir -p ~/.openclaw/{workspace/hooks,workspace/memory,workspace/sessions}

# 2. Copy config files
cp config/openclaw.json ~/.openclaw/openclaw.json
cp config/.env ~/.openclaw/.env
cp config/cron-jobs.json ~/.openclaw/workspace/cron-jobs.json

# 3. Copy hooks
cp -r hooks/* ~/.openclaw/workspace/hooks/

# 4. Edit secrets
nano ~/.openclaw/.env

# 5. Start OpenClaw gateway
cd ~/openclaw && docker compose up -d openclaw-gateway
```

### Verify deployment

```bash
# Check gateway status
curl http://192.168.1.11:18789/health

# Check logs
docker compose logs -f openclaw-gateway
```

---

## API Reference

### Hook Events

#### echo-brain-bridge

```typescript
// message:received -- Ingest user message, retrieve context
POST /ingest { instance_id, role: "user", content, importance: 5, tags }
POST /context { instance_id, query, conversation_id }

// message:sent -- Store assistant response
POST /ingest { instance_id, role: "assistant", content, importance: 6, tags }

// agent:bootstrap -- Pull recent decisions
POST /search { query: "recent decisions and context", limit: 15 }

// gateway:startup -- Register instance
POST /register { instance_id, type: "openclaw", name }
POST /heartbeat { instance_id, current_task }
```

#### echo-engine-router

```typescript
// message:received -- Domain keyword detection + hybrid search
GET /search?q={query}&limit=5&mode=hybrid&domain={detected_domain}

// Domain keywords: tax, legal, landman, drilling, oilfield,
//   chemistry, medical, probate, regulatory, energy
// Minimum relevance score: 0.3
```

#### echo-voice-bridge

```typescript
// message:sent -- TTS generation (if voice mode active)
// Primary: Echo Speak (Qwen3-TTS)
POST {ECHO_SPEAK_URL}/tts { text, voice: "echo", format: "mp3", speed: 1.0 }

// Fallback: ElevenLabs
POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
  { text, model_id: "eleven_multilingual_v2", voice_settings }
```

#### echo-memory-sync

```typescript
// session:end / command:new / command:reset -- Parallel sync to 4 tiers
POST {BRAIN_URL}/ingest          { importance: 8, tags: ["session_summary"] }
POST {MEMORY_PRIME_URL}/store    { category: "session_summary" }
POST {OMNISYNC_URL}/memory/store { key: "OPENCLAW_LAST_SESSION" }
POST {CORTEX_URL}/ingest         { tier: "episodic", importance: 7 }
```

---

## Network Topology

```
┌─────────────────────────┐     ┌─────────────────────────────────────┐
│  BRAVO (192.168.1.11)   │     │  ECHO PRIME (Cloudflare Edge)       │
│                         │     │                                     │
│  OpenClaw Gateway       │────▶│  echo-shared-brain.workers.dev      │
│  :18789                 │────▶│  echo-engine-runtime.workers.dev    │
│                         │────▶│  echo-memory-prime.workers.dev      │
│  4 ECHO hooks           │────▶│  omniscient-sync.workers.dev        │
│  6 cron jobs            │────▶│  echo-knowledge-scout.workers.dev   │
│  Docker container       │────▶│  forge-x-cloud.workers.dev          │
│                         │     │                                     │
│  Discord / Telegram /   │     │  tts.echo-op.com (Tunnel → ALPHA)  │
│  WhatsApp bots          │     │  Memory Cortex V2 (ALPHA :3151)    │
└─────────────────────────┘     └─────────────────────────────────────┘
         ▲                                   ▲
         │ Tailscale / LAN                   │ Cloudflare Tunnel
         ▼                                   ▼
┌─────────────────────────┐     ┌─────────────────────────────────────┐
│  ALPHA (192.168.1.10)   │     │  Users                              │
│  Commander's PC         │     │  Discord servers, Telegram chats,   │
│  Claude Code instances  │     │  WhatsApp conversations             │
└─────────────────────────┘     └─────────────────────────────────────┘
```

---

## License

MIT License

Copyright (c) 2026 Bobby McWilliams / ECHO OMEGA PRIME

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
