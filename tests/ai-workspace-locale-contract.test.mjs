import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const workspace = read('../src/features/ai/AIWorkspaceView.vue');
const routes = read('../src/router/routes-workspace.ts');
const nav = read('../src/router/shell-labels.ts');
const header = read('../src/layouts/AppShell/AppHeaderNavigation/AppHeaderNavigation.vue');

test('AI workspace is mounted only in the authenticated workspace route with explicit permission', () => {
  const aiRoute = routes.match(/^\s*path: 'ai',[\s\S]*?(?=^\s*path: |^\s*\],)/m)?.[0] ?? '';
  assert.ok(aiRoute, 'authenticated workspace route must declare path ai');
  assert.match(aiRoute, /name: 'ai-workspace'/);
  assert.match(aiRoute, /component: \(\) => import\('@\/features\/ai\/AIWorkspaceView\.vue'\)/);
  assert.match(aiRoute, /meta: \{ permission: 'ai\.conversation\.use' \}/);
});

test('AI workspace navigation is Amharic-first and permission-scoped', () => {
  assert.match(nav, /id: 'ai-workspace',[\s\S]*?label: 'ዓርና አይ',[\s\S]*?to: '\/ai',[\s\S]*?permission: 'ai\.conversation\.use'/);
  assert.match(header, /'ai-workspace': 'ARNA Intelligence'/);
  assert.match(header, /'ai-workspace': 'ዓርና አይ'/);
});

test('workspace persists conversations and user messages through the authenticated API client', () => {
  assert.match(workspace, /api\.get<Page<Conversation>>\('\/api\/ai\/conversations'\)/);
  assert.match(workspace, /api\.post<\{ conversation: Conversation/);
  assert.match(workspace, /\/api\/ai\/conversations\/\$\{encodeURIComponent\(activeConversation\.value\.id\)\}\/messages/);
  assert.match(workspace, /idempotency_key: crypto\.randomUUID\(\)/);
  assert.match(workspace, /\/archive/);
});

test('Amharic and English labels are driven by the existing locale store', () => {
  assert.match(workspace, /useLocaleStore\(\)/);
  assert.match(workspace, /isEnglish\.value \? \{/);
  assert.match(workspace, /title: 'ዓርና አርቴፊሻል ኢንተሊጀንስ'/);
  assert.match(workspace, /title: 'ARNA Intelligence'/);
  assert.match(workspace, /በአማርኛ ወይም በእንግሊዝኛ/);
});

test('workspace clearly communicates that messages are stored but model execution is disabled', () => {
  assert.match(workspace, /AI execution is disabled/);
  assert.match(workspace, /የAI አፈጻጸም ተዘግቷል/);
  assert.match(workspace, /execution: \{ status: string \}/);
  assert.doesNotMatch(workspace, /fetch\(['"]https?:|axios\.create|openai|anthropic|gemini/i);
});

test('conversation history uses localized labels, counts and localized timestamps', () => {
  assert.match(workspace, /history: 'Conversation history'/);
  assert.match(workspace, /history: 'የውይይት ታሪክ'/);
  assert.match(workspace, /new Intl\.NumberFormat\(/);
  assert.match(workspace, /formatDateTime\(item\.updated_at\)/);
  assert.match(workspace, /<time :datetime="item\.updated_at">/);
});

test('Amharic dates use the Ethiopic calendar and Addis Ababa timezone with a safe locale fallback', () => {
  assert.match(workspace, /am-ET-u-ca-ethiopic/);
  assert.match(workspace, /timeZone: 'Africa\/Addis_Ababa'/);
  assert.match(workspace, /new Intl\.DateTimeFormat\(isEnglish\.value \? 'en-ET' : 'am-ET', options\)/);
});

test('message roles and timestamps are localized without altering stored message content', () => {
  assert.match(workspace, /function formatMessageRole\(role: Message\['role'\]\)/);
  assert.match(workspace, /formatMessageRole\(message\.role\)/);
  assert.match(workspace, /formatDateTime\(message\.created_at\)/);
  assert.match(workspace, /<p>\{\{ message\.content \}\}<\/p>/);
});

test('evidence panel retrieves and renders only the governed People aggregate contract', () => {
  assert.match(workspace, /type EvidenceItem =/);
  assert.match(workspace, /api\.get<EvidenceResponse>\(/);
  assert.match(workspace, /evidence\?domain=people&metric=active_workforce/);
  assert.match(workspace, /evidenceItems\.value = Array\.isArray\(result\.items\)/);
  assert.match(workspace, /item\.source\.label/);
  assert.match(workspace, /item\.source\.reference/);
  assert.match(workspace, /item\.summary/);
  assert.match(workspace, /formatDateTime\(item\.observed_at\)/);
  assert.match(workspace, /evidenceScope: 'Only the server-approved active-workforce aggregate is enabled/);
  assert.match(workspace, /evidenceScope: 'በአገልጋዩ የተፈቀደው/);
  assert.doesNotMatch(workspace, /source_url|evidence\.url|window\.open\(/);
});

test('evidence retrieval is refreshed per conversation and fails closed without authorized data', () => {
  assert.match(workspace, /await loadEvidence\(\)/);
  assert.match(workspace, /evidenceItems\.value = \[\]/);
  assert.match(workspace, /evidenceStatus\.value = 'unavailable'/);
  assert.match(workspace, /evidenceError\.value = labels\.value\.evidenceError/);
  assert.match(workspace, /:disabled="evidenceBusy"/);
});
