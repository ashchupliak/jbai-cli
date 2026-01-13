#!/usr/bin/env node

const config = require('./config');

console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    jbai-cli installed!                       ║
╚══════════════════════════════════════════════════════════════╝

Next steps:

1. Get your token from: ${config.ENDPOINTS.staging.tokenUrl}
   (Click Profile → 'Copy Developer Token')

2. Set your token:
   $ jbai token set

3. Start using AI tools:
   $ jbai-claude     # Claude Code
   $ jbai-codex      # OpenAI Codex
   $ jbai-aider      # Aider
   $ jbai-gemini     # Gemini

Run 'jbai help' for more options.
`);
