import assert from 'node:assert/strict';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'vite';

// Separate local preview. Instrument the three.js stages at their call sites so a
// frame gap can be compared with CPU-side elapsed time on the actual phone.
assert.ok(process.argv[2], 'Pass a separate local output directory');
const outDir = resolve(process.argv[2]);
const edits = {
  'Studio.jsx': [
    ['pmrem.fromScene(studio, ROOM.blur).dispose()', "stage('studio-precompile', () => pmrem.fromScene(studio, ROOM.blur).dispose())"],
    ['environment = pmrem.fromScene(studio, ROOM.blur)', "environment = stage('studio-bake', () => pmrem.fromScene(studio, ROOM.blur))"],
  ],
  'frameBudget.jsx': [
    ['gl.compileAsync(shadows, camera, scene)', "stage('shadow-compile-submit', () => gl.compileAsync(shadows, camera, scene))"],
    ['gl.compileAsync(scene, camera)', "stage('model-compile-submit', () => gl.compileAsync(scene, camera))"],
    ['program.getUniforms()', "stage('model-uniforms', () => program.getUniforms())"],
  ],
  'Shears.jsx': [
    ['clip ? buildSnipTimeline(clip) : null', "clip ? stage('model-animation', () => buildSnipTimeline(clip)) : null"],
    ['() => modelBox(scene)', "() => stage('model-bounds', () => modelBox(scene))"],
  ],
  'Scissors3D.jsx': [
    ['onCreated={({ gl }) => {', `onCreated={({ gl, scene }) => {
      const render = gl.render;
      let draws = 0;
      gl.render = function (object, camera) {
        if (object !== scene) return render.apply(this, arguments);
        if (++draws === 2) gl.render = render;
        return stage('model-draw-' + draws, () => render.call(this, object, camera));
      };`],
  ],
};

const seen = new Set();
await build({
  base: process.argv[3] || '/STRAND/hero-stages/',
  build: { outDir, emptyOutDir: false },
  plugins: [{
    name: 'local-hero-startup-measurements',
    enforce: 'pre',
    transform(code, id) {
      const name = id.split('/src/components/scissors/')[1];
      if (!Object.hasOwn(edits, name)) return;
      for (const [source, replacement] of edits[name]) {
        assert.equal(code.split(source).length, 2, name + ' — ' + source);
        code = code.replace(source, replacement);
      }
      seen.add(name);
      return code + `
        function stage(label, fn) {
          const start = performance.now();
          try { return fn(); } finally {
            (window.__strandHeroStages ??= []).push([label, start, performance.now() - start]);
          }
        }`;
    },
  }],
});
assert.equal(seen.size, Object.keys(edits).length);
const html = await readFile(join(outDir, 'index.html'), 'utf8');
assert.ok(html.includes('</body>'));
await copyFile(new URL('./record.js', import.meta.url), join(outDir, 'hero-cut-record.js'));
await writeFile(join(outDir, 'hero-cut-run.html'), html.replace('</body>',
  '<script src="./hero-cut-record.js" defer></script></body>'));
