#!/usr/bin/env node

const { spawn } = require('child_process');
const config = require('../lib/config');

const token = config.getToken();
if (!token) {
  console.error('❌ No token found. Run: jbai token set');
  process.exit(1);
}

if (config.isTokenExpired(token)) {
  console.error('⚠️  Token expired. Run: jbai token refresh');
  process.exit(1);
}

const endpoints = config.getEndpoints();
const args = process.argv.slice(2);

// Check if model specified
const hasModel = args.includes('--model') || args.includes('-m');
const finalArgs = hasModel ? args : ['--model', config.MODELS.claude.default, ...args];

// Set environment for OpenCode
const env = {
  ...process.env,
  ANTHROPIC_BASE_URL: endpoints.anthropic,
  ANTHROPIC_API_KEY: token,
  OPENAI_API_BASE: endpoints.openai,
  OPENAI_API_KEY: token
};

const child = spawn('opencode', finalArgs, {
  stdio: 'inherit',
  env
});

child.on('error', (err) => {
  if (err.code === 'ENOENT') {
    console.error('❌ OpenCode not found. Install: go install github.com/opencode-ai/opencode@latest');
  } else {
    console.error(`Error: ${err.message}`);
  }
  process.exit(1);
});

child.on('exit', (code) => process.exit(code || 0));
