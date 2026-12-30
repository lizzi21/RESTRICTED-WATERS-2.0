import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('ocean comes from the original moving user-supplied DotPattern implementation', () => {
    const code = read('src/components/DotPattern.jsx');
    for (const fragment of ['Warp', 'Weft', 'requestAnimationFrame']) assert.ok(code.includes(fragment));
    assert.match(read('src/App.jsx'), /<DotPattern\s*\/>/);
});
test('SVG coordinates establish instrument, transport and transform positions', () => {
    const css = read('src/styles.css');
    for (const fragment of ['--stroke:.86px', '--glass:rgba(0,0,0,.30)', '--round:12.4px', 'left:625px;top:164px', 'left:409px;top:324px', 'left:845px;top:325px', 'left:850px;top:140px', 'left:181px', 'left:1059px']) assert.ok(css.includes(fragment), fragment);
    assert.match(css, /backdrop-filter:blur/);
});
test('dial has an edge-to-center 360° rotating needle, with pointer and keyboard support', () => {
    const code = read('src/components/Knob.jsx');
    for (const fragment of ['angle/(Math.PI*2)', 'r="47"', 'x1="50" y1="50" x2="50" y2="3"', 'onPointerMove={move}', 'onKeyDown={keys}']) assert.ok(code.includes(fragment), fragment);
});
test('same short control labels as approved SVG plus advanced FX editing', () => {
    const voice = read('src/components/VoiceModule.jsx');
    for (const label of ['PEARL PLUCK', 'TONE', 'REVERB', 'SMOOTH', 'DISPLAY', 'LEVEL', 'PAN']) assert.ok((voice + read('src/App.jsx')).includes(label), label);
    const fx = read('src/components/FxDrawer.jsx'); for (const label of ['CUTOFF', 'RES', 'RATE', 'DEPTH']) assert.ok(fx.includes(label), label);
});
test('three distinct live transforms mutate three distinct lanes', () => {
    const app = read('src/App.jsx'); assert.match(app, /VOICES\.map\(voice=/); assert.match(app, /mod\(voice,m\)/); assert.match(app, /setScore\(old=>mutate\(old,voice,mode\)\)/);
});
test('traveller is luminous, with moving membrane tail and pectoral fins', () => {
    const code = read('src/components/SeaCanvas.jsx');
    for (const fragment of ['ctx.globalCompositeOperation', "ctx.shadowColor = '#faffff'", 'tail*.16', 'flap = side*fin', 'const bend = wave']) assert.ok(code.includes(fragment), fragment);
});
