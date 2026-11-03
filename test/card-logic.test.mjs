import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('openwiki card face defines element and contains zero template artifacts or mock arrays', () => {
  const cardPath = path.resolve(__dirname, '..', 'ui', 'card.js');
  const source = fs.readFileSync(cardPath, 'utf8');

  // Verify custom element definition
  assert.ok(source.includes("customElements.define('tr-openwiki-card'"), 'Defines tr-openwiki-card');

  // Verify mock hubs array and template classes are eradicated
  assert.ok(!source.includes('README.md\', lines: 11'), 'Must not contain hardcoded mock hubs in constructor');
  assert.ok(!source.includes('telemetry-row'), 'Must not contain .telemetry-row metric strip');
  assert.ok(!source.includes('terminal-deck'), 'Must not contain .terminal-deck');
  assert.ok(!source.includes('terminal-readout'), 'Must not contain .terminal-readout');
  assert.ok(!source.includes('id="card-out"'), 'Must not contain #card-out text sink');

  // Verify bespoke functional components exist
  assert.ok(source.includes('wordmark-badge'), 'Includes Brain Dump wordmark');
  assert.ok(source.includes('hub-list'), 'Includes live hub list');
  assert.ok(source.includes('ingest-deck'), 'Includes structured ingestion controller deck');
  assert.ok(source.includes('prefers-reduced-motion'), 'Includes reduced motion styling');
  assert.ok(source.includes('min-height: 44px'), 'Includes 44px minimum touch targets');

  // Verify multi-screen navigation and configuration deck
  assert.ok(source.includes("static get screens()"), 'Declares static screens getter');
  assert.ok(source.includes("id: 'config'"), 'Declares config screen');
  assert.ok(source.includes("id: 'refresh'"), 'Declares refresh screen');
  assert.ok(source.includes("id: 'upstream'"), 'Declares upstream screen');
  assert.ok(source.includes("config-deck"), 'Includes config deck');
  assert.ok(source.includes("preset-chip"), 'Includes recommended model preset chips');
  assert.ok(source.includes("auth-notice-card"), 'Includes Total Recall auth secret integration notice');
});
