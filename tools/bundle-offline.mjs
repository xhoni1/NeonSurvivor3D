// Dependency-free bundler: builds Exports/NeonSurvivor3D.html without npm.
// Uses Node's built-in TypeScript type stripping; three.js is loaded from a CDN via importmap.
// Usage: node tools/bundle-offline.mjs [three-version]
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const THREE_VER = process.argv[2] || '0.187.0';

const order = ['core', 'audio', 'ui', 'fx', 'vfx', 'anim', 'scene', 'gdfx', 'efx', 'sig', 'fuse', 'tfx', 'weapons', 'holds', 'rmbx', 'claws', 'sword', 'abyss', 'space', 'dust', 'shrine', 'mia', 'aethora', 'reaper', 'paragon', 'nullstar', 'ults', 'game', 'sandbox', 'main'];
const gdDir = path.join(src, 'vendor', 'gdfx'); const gdfx = {};
for (const f of fs.existsSync(gdDir) ? fs.readdirSync(gdDir) : []) if (f.endsWith('.js')) gdfx[f.slice(0, -3)] = fs.readFileSync(path.join(gdDir, f), 'utf8');
const gdfxJson = JSON.stringify(gdfx).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');
const threeImports = new Set();
let body = '';

for (const name of order) {
  let code = stripTypeScriptTypes(fs.readFileSync(path.join(src, name + '.ts'), 'utf8'), { mode: 'strip' });
  const exportsList = [];

  // imports
  code = code.replace(/^import\s+([^;]+?)\s+from\s+'([^']+)';?[ \t]*$/gm, (m, what, from) => {
    if (from === 'three' || from.startsWith('three/')) { threeImports.add(m.trim().replace(/;?$/, ';')); return ''; }
    if (from.endsWith('?raw')) {
      const txt = fs.readFileSync(path.join(src, from.slice(0, -4)), 'utf8');
      return `const ${what.trim()} = ${JSON.stringify(txt)};`;
    }
    const mod = from.replace('./', '');
    const w = what.trim();
    if (w.startsWith('{')) return `const ${w.replace(/\s+as\s+/g, ': ')} = __m.${mod};`;
    throw new Error('unsupported import: ' + m);
  });
  // export { a, b as c };
  code = code.replace(/^export\s*\{([^}]*)\};?[ \t]*$/gm, (m, list) => {
    for (const part of list.split(',')) {
      const [a, b] = part.trim().split(/\s+as\s+/);
      if (a) exportsList.push([b || a, a]);
    }
    return '';
  });
  // export declarations
  code = code.replace(/\bexport\s+(const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g, (m, kw, id) => {
    exportsList.push([id, id]);
    return `${kw} ${id}`;
  });
  if (/\bexport\s+(const|let|var|function|class|\{|default)/.test(code)) throw new Error('unhandled export in ' + name);

  const ret = exportsList.map(([ext, loc]) => (ext === loc ? loc : `${ext}: ${loc}`)).join(', ');
  body += `\n// ---- ${name} ----\n__m.${name} = (() => {\n${code}\nreturn { ${ret} };\n})();\n`;
}

const css = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const html = css.replace(
  /<script type="module" src="\/src\/main.ts"><\/script>/,
  () => `<script type="importmap">{"imports":{"three":"https://unpkg.com/three@${THREE_VER}/build/three.module.js","three/examples/jsm/":"https://unpkg.com/three@${THREE_VER}/examples/jsm/"}}</script>
<script type="module">
${[...threeImports].join('\n')}
const __m = {};
globalThis.__GDFX = ${gdfxJson};
${body}
</script>`
);

const out = path.join(root, 'Exports');
const META='<meta name="claude:search" content="A 3D neon arena survivor game. Move around, auto-fire weapons, collect XP gems, pick upgrades and trigger ultimates against waves of glowing enemies. Synthwave look with bloom. Similar to Vampire Survivors.">';
const fin=html.replace('<title>Neon Survivor 3D</title>','<title>Neon Survivor 3D</title>'+META);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'NeonSurvivor3D.html'), fin);
console.log('wrote', path.join(out, 'NeonSurvivor3D.html'), html.length, 'bytes');
