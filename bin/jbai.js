#!/usr/bin/env node

const { spawn } = require('child_process');
const readline = require('readline');
const https = require('https');
const config = require('../lib/config');

const VERSION = require('../package.json').version;

const HELP = `
jbai-cli v${VERSION} - JetBrains AI Platform CLI Tools

COMMANDS:
  jbai token           Show token status
  jbai token set       Set token interactively
  jbai token refresh   Refresh expired token
  jbai test            Test all API endpoints
  jbai env [staging|production]  Switch environment
  jbai models          List available models
  jbai help            Show this help

TOOL WRAPPERS:
  jbai-claude   Launch Claude Code with JetBrains AI
  jbai-codex    Launch Codex CLI with JetBrains AI
  jbai-aider    Launch Aider with JetBrains AI
  jbai-gemini   Launch Gemini with JetBrains AI
  jbai-opencode Launch OpenCode with JetBrains AI

EXAMPLES:
  jbai token set                    # Set your token
  jbai-claude                       # Start Claude Code
  jbai-codex exec "explain code"    # Run Codex task
  jbai-aider                        # Start Aider

TOKEN:
  Get token: ${config.getEndpoints().tokenUrl}
  Stored at: ${config.TOKEN_FILE}
`;

async function showTokenStatus() {
  const token = config.getToken();

  if (!token) {
    console.log('❌ No token found');
    console.log(`   Run: jbai token set`);
    console.log(`   Get token: ${config.getEndpoints().tokenUrl}`);
    return;
  }

  console.log(`Token file: ${config.TOKEN_FILE}`);
  console.log(`Token length: ${token.length} chars`);
  console.log(`Environment: ${config.getEnvironment()}`);

  const expiry = config.getTokenExpiry(token);
  if (expiry) {
    const now = new Date();
    const daysLeft = Math.floor((expiry - now) / (1000 * 60 * 60 * 24));

    if (config.isTokenExpired(token)) {
      console.log(`⚠️  Token EXPIRED: ${expiry.toLocaleString()}`);
      console.log(`   Run: jbai token refresh`);
    } else {
      console.log(`✅ Expires: ${expiry.toLocaleString()} (${daysLeft} days left)`);
    }
  }
}

async function setToken() {
  const endpoints = config.getEndpoints();
  console.log(`Get token from: ${endpoints.tokenUrl}`);
  console.log(`Click Profile → 'Copy Developer Token'\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question('Paste your token: ', (token) => {
      rl.close();

      if (!token || !token.includes('.')) {
        console.log('❌ Invalid token format');
        resolve(false);
        return;
      }

      config.setToken(token);
      console.log('\n✅ Token saved!');
      showTokenStatus();
      resolve(true);
    });
  });
}

async function testEndpoints() {
  const token = config.getToken();
  if (!token) {
    console.log('❌ No token found. Run: jbai token set');
    return;
  }

  const endpoints = config.getEndpoints();
  console.log(`Testing JetBrains AI Platform (${config.getEnvironment()})\n`);

  // Test OpenAI
  process.stdout.write('1. OpenAI Proxy (GPT): ');
  try {
    const result = await httpPost(
      `${endpoints.openai}/chat/completions`,
      { model: 'gpt-4o-2024-11-20', messages: [{ role: 'user', content: 'Say OK' }], max_tokens: 5 },
      { 'Grazie-Authenticate-JWT': token }
    );
    console.log(result.choices ? '✅ Working' : '❌ Failed');
  } catch (e) {
    console.log(`❌ ${e.message}`);
  }

  // Test Anthropic
  process.stdout.write('2. Anthropic Proxy (Claude): ');
  try {
    const result = await httpPost(
      `${endpoints.anthropic}/messages`,
      { model: 'claude-sonnet-4-5-20250929', messages: [{ role: 'user', content: 'Say OK' }], max_tokens: 10 },
      { 'Grazie-Authenticate-JWT': token, 'anthropic-version': '2023-06-01' }
    );
    console.log(result.content ? '✅ Working' : '❌ Failed');
  } catch (e) {
    console.log(`❌ ${e.message}`);
  }

  // Test Google
  process.stdout.write('3. Google Proxy (Gemini): ');
  try {
    const result = await httpPost(
      `${endpoints.google}/v1/projects/default/locations/default/publishers/google/models/gemini-2.5-flash:generateContent`,
      { contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }] },
      { 'Grazie-Authenticate-JWT': token }
    );
    console.log(result.candidates ? '✅ Working' : '❌ Failed');
  } catch (e) {
    console.log(`❌ ${e.message}`);
  }
}

function httpPost(url, body, headers) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const data = JSON.stringify(body);

    const req = https.request({
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        ...headers
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          reject(new Error('Invalid response'));
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function showModels() {
  console.log('Available Models:\n');

  console.log('Claude (Anthropic):');
  config.MODELS.claude.available.forEach((m, i) => {
    const def = m === config.MODELS.claude.default ? ' (default)' : '';
    console.log(`  - ${m}${def}`);
  });

  console.log('\nGPT (OpenAI):');
  config.MODELS.openai.available.forEach((m, i) => {
    const def = m === config.MODELS.openai.default ? ' (default)' : '';
    console.log(`  - ${m}${def}`);
  });

  console.log('\nGemini (Google):');
  config.MODELS.gemini.available.forEach((m, i) => {
    const def = m === config.MODELS.gemini.default ? ' (default)' : '';
    console.log(`  - ${m}${def}`);
  });
}

function setEnvironment(env) {
  if (!['staging', 'production'].includes(env)) {
    console.log('Usage: jbai env [staging|production]');
    console.log(`Current: ${config.getEnvironment()}`);
    return;
  }

  const cfg = config.getConfig();
  cfg.environment = env;
  config.setConfig(cfg);
  console.log(`✅ Switched to ${env}`);
  console.log(`   Token URL: ${config.ENDPOINTS[env].tokenUrl}`);
}

// Main
const [,, command, ...args] = process.argv;

switch (command) {
  case 'token':
    if (args[0] === 'set' || args[0] === 'refresh') {
      setToken();
    } else {
      showTokenStatus();
    }
    break;
  case 'test':
    testEndpoints();
    break;
  case 'models':
    showModels();
    break;
  case 'env':
    setEnvironment(args[0]);
    break;
  case 'help':
  case '--help':
  case '-h':
  case undefined:
    console.log(HELP);
    break;
  case 'version':
  case '--version':
  case '-v':
    console.log(`jbai-cli v${VERSION}`);
    break;
  default:
    console.log(`Unknown command: ${command}`);
    console.log('Run: jbai help');
}
