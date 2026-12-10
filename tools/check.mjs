// One-shot verification: build, extract the module script, syntax-check it, verify cross-module imports.
// Usage: node tools/check.mjs   (run from the project root)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
execSync('node tools/bundle-offline.mjs', { stdio: 'inherit' });
const h = readFileSync('Exports/NeonSurvivor3D.html', 'utf8');
const m = h.match(/<script type="module">([\s\S]*)<\/script>/)[1];
const f = join(tmpdir(), 'ns3d_chk.mjs'); writeFileSync(f, m);
try { execSync(`node --check "${f}"`, { stdio: 'pipe' }); console.log('SYNTAX_OK'); } catch (e) { console.log('SYNTAX_FAIL\n' + e.stderr); process.exit(1); }
const rets = {};
for (const x of h.matchAll(/__m\.(\w+) = \(\(\) => \{[\s\S]*?\nreturn \{([^}]*)\};\n\}\)\(\);/g)) rets[x[1]] = x[2].split(',').map(s => s.trim().split(':')[0].trim()).filter(Boolean);
let bad = 0;
for (const x of h.matchAll(/const \{([^}]*)\} = __m\.(\w+);/g)) for (const n of x[1].split(',')) { const k = n.trim().split(':')[0].trim(); if (k && k !== 'Enemy' && !rets[x[2]].includes(k)) { console.log('MISSING', k, 'from', x[2]); bad++; } }
console.log(bad ? 'IMPORT_CHECK_FAIL' : 'IMPORTS_OK (type-only Enemy ignored)'); console.log(Math.round(h.length / 1024) + ' KB');
process.exit(bad ? 1 : 0);
