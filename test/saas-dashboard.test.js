const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'saas-dashboard.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'js', 'saas-dashboard.js'), 'utf8');
const api = fs.readFileSync(path.join(root, 'js', 'api.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'saas.css'), 'utf8');

test('SaaS dashboard is a local demo and exposes all planned navigation areas', () => {
  assert.match(html, /AMBIENTE DEMONSTRATIVO/);
  for (const view of ['overview','publish','history','automation','connections','usage','plan','billing','settings','support']) assert.match(js, new RegExp("'" + view + "'"));
  for (const view of ['admin-overview','admin-clients','admin-plans','admin-subscriptions','admin-billing','admin-usage','admin-infrastructure','admin-audit']) assert.match(js, new RegExp("'" + view + "'"));
  assert.match(css, /#ff6b35/i);
  assert.match(js, /window\.API\.get/);
});

test('demo never enables real API by default and keeps sensitive actions unavailable', () => {
  assert.match(js, /const DEMO = !new URLSearchParams\(window\.location\.search\)\.has\('api'\)/);
  assert.match(js, /Nenhuma mensagem ou cobrança real|nenhuma mensagem ou cobrança real/i);
  assert.match(js, /Pagamento indisponível|checkout, PIX, cartão/i);
  assert.doesNotMatch(js, /EVOLUTION_API_KEY|WEBHOOK_SECRET|SECURITY_JWT_SECRET/);
});

test('connected adapters expose API and preserve the real session in DEMO', () => {
  assert.match(api, /window\.API\s*=\s*API/);
  assert.match(js, /api\/v1\/me\/automation\/status/);
  assert.match(js, /api\/v1\/me\/targeting\/profiles/);
  assert.match(js, /api\/v1\/me\/billing\/payment-intents/);
  assert.match(js, /Modo DEMO: a sessão real foi preservada/);
  assert.doesNotMatch(js, /window\.localStorage\.clear\(\)/);
  assert.doesNotMatch(api, /localStorage\.clear\(\)/);
});
