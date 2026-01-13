# jbai-cli

**Use AI coding tools with your JetBrains AI subscription** — no separate API keys needed.

One token, all tools: Claude Code, Codex, Aider, Gemini, OpenCode.

## Install

```bash
npm install -g jbai-cli
```

## Setup (2 minutes)

### Step 1: Get your token

1. Go to [platform.jetbrains.ai](https://platform.jetbrains.ai/) (or [staging](https://platform.stgn.jetbrains.ai/))
2. Click your **Profile** icon (top right)
3. Click **"Copy Developer Token"**

### Step 2: Save your token

```bash
jbai token set
# Paste your token when prompted
```

### Step 3: Verify it works

```bash
jbai test
```

Expected output:
```
Testing JetBrains AI Platform (staging)

1. OpenAI Proxy (GPT): ✅ Working
2. Anthropic Proxy (Claude): ✅ Working
3. Google Proxy (Gemini): ✅ Working
```

## Usage

### Claude Code
```bash
jbai-claude
```

### Codex CLI
```bash
# Interactive mode
jbai-codex

# One-shot task
jbai-codex exec "explain this codebase"
```

### Aider
```bash
jbai-aider
```

### Gemini
```bash
# Interactive chat
jbai-gemini

# One-shot question
jbai-gemini "What is Kubernetes?"
```

### OpenCode
```bash
jbai-opencode
```

## Using Different Models

Each tool has a sensible default, but you can specify any available model:

```bash
# Claude with Opus
jbai-claude --model claude-opus-4-1-20250805

# Codex with GPT-5
jbai-codex --model gpt-5-2025-08-07

# Gemini with Pro
jbai-gemini --model gemini-2.5-pro "Your question"
```

### Available Models

**Claude (Anthropic)**
| Model | Notes |
|-------|-------|
| `claude-sonnet-4-5-20250929` | Default, recommended |
| `claude-opus-4-1-20250805` | Most capable |
| `claude-sonnet-4-20250514` | |
| `claude-3-7-sonnet-20250219` | |
| `claude-3-5-haiku-20241022` | Fast |

**GPT (OpenAI)**
| Model | Notes |
|-------|-------|
| `gpt-4o-2024-11-20` | Default |
| `gpt-5-2025-08-07` | Latest |
| `gpt-5.1-2025-11-13` | |
| `gpt-5-mini-2025-08-07` | Fast |
| `o3-2025-04-16` | Reasoning |
| `o3-mini-2025-01-31` | |

**Gemini (Google)**
| Model | Notes |
|-------|-------|
| `gemini-2.5-flash` | Default, fast |
| `gemini-2.5-pro` | More capable |
| `gemini-3-pro-preview` | Preview |
| `gemini-3-flash-preview` | Preview |

## Commands Reference

| Command | Description |
|---------|-------------|
| `jbai help` | Show help |
| `jbai token` | Show token status |
| `jbai token set` | Set/update token |
| `jbai test` | Test API connections |
| `jbai models` | List all models |
| `jbai env staging` | Use staging environment |
| `jbai env production` | Use production environment |

## Prerequisites

Install the underlying tools you want to use:

| Tool | Install Command |
|------|-----------------|
| Claude Code | `npm i -g @anthropic-ai/claude-code` |
| Codex | `npm i -g @openai/codex` |
| Aider | `pip install aider-chat` |
| OpenCode | `go install github.com/opencode-ai/opencode@latest` |
| Gemini | Built-in, no install needed |

## Token Management

```bash
# Check token status (shows expiry date)
jbai token

# Update expired token
jbai token set
```

Tokens are stored securely at `~/.jbai/token`

## Switching Environments

```bash
# Staging (default) - for testing
jbai env staging

# Production - for real work
jbai env production
```

> **Note**: Staging and production use different tokens. Get the right one from the corresponding platform URL.

## How It Works

jbai-cli uses JetBrains AI Platform's **Guarded Proxy**, which provides API-compatible endpoints:

- OpenAI API → `api.jetbrains.ai/user/v5/llm/openai/v1`
- Anthropic API → `api.jetbrains.ai/user/v5/llm/anthropic/v1`
- Google Vertex → `api.jetbrains.ai/user/v5/llm/google/v1/vertex`

Your JetBrains AI token authenticates all requests via the `Grazie-Authenticate-JWT` header.

## Troubleshooting

### "Token expired"
```bash
jbai token set
# Get fresh token from platform.jetbrains.ai
```

### "Claude Code not found"
```bash
npm install -g @anthropic-ai/claude-code
```

### "Connection failed"
```bash
# Test which endpoints work
jbai test

# Check your environment
jbai token
```

### Wrong environment
```bash
# Staging token won't work with production
jbai env staging   # if using staging token
jbai env production  # if using production token
```

## License

MIT
