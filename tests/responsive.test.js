import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('all instrument cards use precise grid anchors, responsive layout and no overflow', () => {
  const css = read('src/styles.css');
  assert.match(css, /grid-template-columns:repeat\(12,minmax\(0,1fr\)\)/);
  assert.match(css, /grid-template-rows:32px 32px repeat\(3,minmax\(0,1fr\)\)/);
  for (const field of ['project-header', 'voice-pearl', 'voice-glass', 'voice-nature', 'step-pearl', 'step-glass', 'modifier-pearl']) {
    assert.match(css, new RegExp('\\.console-grid > \\.' + field + ' \\{grid-column:'));
  }
  assert.match(css, /voice-module \.voice-index,\.voice-pearl \.voice-index/);
  assert.match(css, /left:10px;top:97px/);
});
test('SAVE and RECALL are removed from the visible interface', () => {
  const app = read('src/App.jsx');
  assert.doesNotMatch(app, /<button[^>]*>SAVE<\/button>|<button[^>]*>RECALL<\/button>/);
  assert.match(app, /className="mobile-transform-trigger"/);
  assert.match(app, /mobile-transform-overlay/);
});
test('traveller uses eased tempo multiplier from BPM, while tail and fins stay animated', () => {
  const app = read('src/App.jsx'), fish = read('src/components/SeaCanvas.jsx');
  assert.match(app, /bpm=\{bpm\}/);
  for (const term of ['targetTempo=clamp(a.bpm/102', 'fish.tempo+=', 'travelTempo', 'fish.motionTime+=', 'const tail = Math.sin', 'const fin = Math.sin']) assert.ok(fish.includes(term), term);
  assert.doesNotMatch(fish, /pointermove/);
});
