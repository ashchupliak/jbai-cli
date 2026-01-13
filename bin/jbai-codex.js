#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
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
const env = config.getEnvironment();
const providerName = env === 'staging' ? 'jbai-staging' : 'jbai';
const envVarName = env === 'staging' ? 'GRAZIE_STAGING_TOKEN' : 'GRAZIE_API_TOKEN';

// Ensure Codex config exists
const codexDir = path.join(os.homedir(), '.codex');
const codexConfig = path.join(codexDir, 'config.toml');

if (!fs.existsSync(codexDir)) {
  fs.mkdirSync(codexDir, { recursive: true });
}

// Check if our provider is configured
let configContent = '';
if (fs.existsSync(codexConfig)) {
  configContent = fs.readFileSync(codexConfig, 'utf-8');
}

if (!configContent.includes(`[model_providers.${providerName}]`)) {
  const providerConfig = `
# JetBrains AI (${env})
[model_providers.${providerName}]
name = "JetBrains AI (${env})"
base_url = "${endpoints.openai}"
env_http_headers = { "Grazie-Authenticate-JWT" = "${envVarName}" }
wire_api = "responses"
`;
  fs.appendFileSync(codexConfig, providerConfig);
  console.log(`✅ Added ${providerName} provider to Codex config`);
}

const args = process.argv.slice(2);
const hasModel = args.includes('--model');
const finalArgs = ['-c', `model_provider=${providerName}`];

if (!hasModel) {
  finalArgs.push('--model', config.MODELS.openai.default);
}
finalArgs.push(...args);

const childEnv = {
  ...process.env,
  [envVarName]: token
};

const child = spawn('codex', finalArgs, {
  stdio: 'inherit',
  env: childEnv
});

child.on('error', (err) => {
  if (err.code === 'ENOENT') {
    console.error('❌ Codex not found. Install: npm install -g @openai/codex');
  } else {
    console.error(`Error: ${err.message}`);
  }
  process.exit(1);
});

child.on('exit', (code) => process.exit(code || 0));
