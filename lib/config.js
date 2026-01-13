const fs = require('fs');
const path = require('path');
const os = require('os');

const CONFIG_DIR = path.join(os.homedir(), '.jbai');
const TOKEN_FILE = path.join(CONFIG_DIR, 'token');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const ENDPOINTS = {
  staging: {
    base: 'https://api.stgn.jetbrains.ai',
    openai: 'https://api.stgn.jetbrains.ai/user/v5/llm/openai/v1',
    anthropic: 'https://api.stgn.jetbrains.ai/user/v5/llm/anthropic/v1',
    google: 'https://api.stgn.jetbrains.ai/user/v5/llm/google/v1/vertex',
    tokenUrl: 'https://platform.stgn.jetbrains.ai/'
  },
  production: {
    base: 'https://api.jetbrains.ai',
    openai: 'https://api.jetbrains.ai/user/v5/llm/openai/v1',
    anthropic: 'https://api.jetbrains.ai/user/v5/llm/anthropic/v1',
    google: 'https://api.jetbrains.ai/user/v5/llm/google/v1/vertex',
    tokenUrl: 'https://platform.jetbrains.ai/'
  }
};

const MODELS = {
  claude: {
    default: 'claude-sonnet-4-5-20250929',
    available: [
      'claude-sonnet-4-5-20250929',
      'claude-opus-4-1-20250805',
      'claude-sonnet-4-20250514',
      'claude-3-7-sonnet-20250219',
      'claude-3-5-haiku-20241022'
    ]
  },
  openai: {
    default: 'gpt-4o-2024-11-20',
    available: [
      'gpt-4o-2024-11-20',
      'gpt-5-2025-08-07',
      'gpt-5.1-2025-11-13',
      'gpt-5-mini-2025-08-07',
      'o3-2025-04-16',
      'o3-mini-2025-01-31'
    ]
  },
  gemini: {
    default: 'gemini-2.5-flash',
    available: [
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-3-pro-preview',
      'gemini-3-flash-preview'
    ]
  }
};

function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  }
}

function getToken() {
  if (!fs.existsSync(TOKEN_FILE)) {
    return null;
  }
  return fs.readFileSync(TOKEN_FILE, 'utf-8').trim();
}

function setToken(token) {
  ensureConfigDir();
  fs.writeFileSync(TOKEN_FILE, token.trim(), { mode: 0o600 });
}

function getConfig() {
  ensureConfigDir();
  if (!fs.existsSync(CONFIG_FILE)) {
    return { environment: 'staging' };
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
  } catch {
    return { environment: 'staging' };
  }
}

function setConfig(config) {
  ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), { mode: 0o600 });
}

function getEnvironment() {
  const config = getConfig();
  return config.environment || 'staging';
}

function getEndpoints() {
  return ENDPOINTS[getEnvironment()];
}

function parseJWT(token) {
  try {
    const payload = token.split('.')[1];
    const decoded = Buffer.from(payload, 'base64url').toString('utf-8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function getTokenExpiry(token) {
  const payload = parseJWT(token);
  if (!payload || !payload.exp) return null;
  return new Date(payload.exp * 1000);
}

function isTokenExpired(token) {
  const expiry = getTokenExpiry(token);
  if (!expiry) return true;
  return expiry < new Date();
}

module.exports = {
  CONFIG_DIR,
  TOKEN_FILE,
  CONFIG_FILE,
  ENDPOINTS,
  MODELS,
  ensureConfigDir,
  getToken,
  setToken,
  getConfig,
  setConfig,
  getEnvironment,
  getEndpoints,
  parseJWT,
  getTokenExpiry,
  isTokenExpired
};
