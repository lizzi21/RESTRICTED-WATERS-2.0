import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const base = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, base), 'utf8');
test('approved 1468 by 831 artboard SVG is retained as a design reference', () => {
    const svg = read('public/art/approved-mockup.svg');
    assert.match(svg, /viewBox="0 0 1468 831"/);
    assert.match(svg, /#090909/);
});
test('screen fits in one viewport, preserves exact artboard proportions and Helvetica', () => {
    const css = read('src/styles.css'); const app = read('src/App.jsx');
    assert.match(css, /height:100dvh/); assert.match(css, /overflow:hidden/);
    assert.match(css, /width:1468px;height:831px/); assert.match(css, /Helvetica/);
    assert.match(app, /Math\.min\(window\.innerWidth\/1468,window\.innerHeight\/831\)/);
    assert.doesNotMatch(app, /decor-frame|stage-fine-grid/);
});
test('three independent instruments, signal effects and stereo are wired', () => {
    const code = read('src/audio/engine.js');
    for (const term of ['Tone.PolySynth(Tone.FMSynth', 'Tone.PolySynth(Tone.Synth', 'Tone.Panner(', 'Tone.FeedbackDelay(', 'Tone.JCReverb(', 'Tone.Tremolo(', 'Tone.Chorus(', 'Tone.Transport.scheduleRepeat']) assert.ok(code.includes(term), term);
});
test('only one white traveller is rendered in Canvas, and keys control movement', () => {
    const code = read('src/components/SeaCanvas.jsx');
    for (const term of ['drawTraveller(', 'requestAnimationFrame', 'const bend = wave', 'const tail = Math.sin', 'const fin = Math.sin', 'ArrowRight']) assert.ok(code.includes(term), term);
    for (const absent of ['drawVisitor(', 'habitats=', 'arrivals=', 'onEncounter', 'pointermove']) assert.ok(!code.includes(absent), absent);
});
test('editable score, 3 modifiers, easing and FX drawer are present without save/recall buttons', () => {
    const app = read('src/App.jsx');
    assert.doesNotMatch(app, /<button[^>]*>SAVE<\/button>|<button[^>]*>RECALL<\/button>/);
    for (const term of ['ScoreDrawer', 'reverse', 'frag', 'random', 'soft', 'linear', 'snap', 'VoiceModule', 'FxDrawer', 'VOICES.map(voice=']) assert.ok(app.includes(term), term);
});
test('Vite GitHub Pages deployment is supplied', () => {
    const flow = read('.github/workflows/deploy.yml'); assert.match(flow, /upload-pages-artifact/); assert.match(flow, /path: .\/dist/);
    assert.ok(existsSync(new URL('vite.config.js', base)));
});
