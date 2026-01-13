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

// Build aider arguments
const hasModel = args.includes('--model');
const aiderArgs = [
  '--openai-api-base', endpoints.openai,
  '--openai-api-key', 'placeholder',
  '--extra-headers', JSON.stringify({ 'Grazie-Authenticate-JWT': token })
];

if (!hasModel) {
  aiderArgs.push('--model', config.MODELS.openai.default);
}
aiderArgs.push(...args);

const child = spawn('aider', aiderArgs, {
  stdio: 'inherit',
  env: process.env
});

child.on('error', (err) => {
  if (err.code === 'ENOENT') {
    console.error('❌ Aider not found. Install: pip install aider-chat');
  } else {
    console.error(`Error: ${err.message}`);
  }
  process.exit(1);
});

child.on('exit', (code) => process.exit(code || 0));
