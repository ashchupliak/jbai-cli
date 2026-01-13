#!/usr/bin/env node

const https = require('https');
const readline = require('readline');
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

// Get model from args or use default
let model = config.MODELS.gemini.default;
const modelIdx = args.indexOf('--model');
if (modelIdx !== -1 && args[modelIdx + 1]) {
  model = args[modelIdx + 1];
}

// If prompt provided as argument, run one-shot
const prompt = args.filter((a, i) =>
  a !== '--model' && (modelIdx === -1 || i !== modelIdx + 1)
).join(' ');

if (prompt) {
  runPrompt(prompt, model);
} else {
  runInteractive(model);
}

async function runPrompt(prompt, model) {
  const url = `${endpoints.google}/v1/projects/default/locations/default/publishers/google/models/${model}:generateContent`;

  try {
    const result = await httpPost(url, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    }, { 'Grazie-Authenticate-JWT': token });

    if (result.candidates && result.candidates[0]) {
      console.log(result.candidates[0].content.parts[0].text);
    } else if (result.error) {
      console.error(`Error: ${result.error.message}`);
    }
  } catch (e) {
    console.error(`Error: ${e.message}`);
  }
}

async function runInteractive(model) {
  console.log(`Gemini Interactive (${model})`);
  console.log('Type your message, press Enter to send. Ctrl+C to exit.\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const history = [];

  const askQuestion = () => {
    rl.question('You: ', async (input) => {
      if (!input.trim()) {
        askQuestion();
        return;
      }

      history.push({ role: 'user', parts: [{ text: input }] });

      const url = `${endpoints.google}/v1/projects/default/locations/default/publishers/google/models/${model}:generateContent`;

      try {
        const result = await httpPost(url, { contents: history }, { 'Grazie-Authenticate-JWT': token });

        if (result.candidates && result.candidates[0]) {
          const response = result.candidates[0].content.parts[0].text;
          history.push({ role: 'model', parts: [{ text: response }] });
          console.log(`\nGemini: ${response}\n`);
        } else if (result.error) {
          console.error(`Error: ${result.error.message}\n`);
        }
      } catch (e) {
        console.error(`Error: ${e.message}\n`);
      }

      askQuestion();
    });
  };

  rl.on('close', () => {
    console.log('\nGoodbye!');
    process.exit(0);
  });

  askQuestion();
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
