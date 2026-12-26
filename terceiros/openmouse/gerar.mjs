// gerar.mjs - monta o ../../mouse-lib.js a partir do código do OpenMouse que está em fonte.tgz, sem nenhuma mudança nele.
// Uso: npm i --no-save esbuild && node terceiros/openmouse/gerar.mjs
import { build } from 'esbuild'; import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const d = fileURLToPath(new URL('.', import.meta.url)); rmSync(d + 'fonte', { recursive: true, force: true }); mkdirSync(d + 'fonte'); execFileSync('tar', ['xzf', 'fonte.tgz', '-C', 'fonte'], { cwd: d });
const ex = JSON.parse(readFileSync(d + 'fonte/package.json', 'utf8')).exports, origem = { name: 'origem', setup(b) { // usa os .ts originais no lugar da pasta dist, que só existe depois de compilar
  b.onResolve({ filter: /^@openmouse\/protocol/ }, a => ({ path: join(d, 'fonte', ex['.' + a.path.slice('@openmouse/protocol'.length)].import.replace('./dist/', 'src/').replace(/\.js$/, '.ts')), sideEffects: true }));
  b.onResolve({ filter: /host-protocol\.js$/ }, a => ({ path: join(dirname(a.importer), a.path), sideEffects: true })); // só cria uma variável global; sem isto o esbuild descarta
} };
await build({ plugins: [origem], entryPoints: [d + 'entrada.ts'], bundle: true, format: 'iife', globalName: 'OMLib', target: 'chrome130', minify: true, keepNames: true, legalComments: 'none', charset: 'utf8', outfile: d + '../../mouse-lib.js',
  banner: { js: '/* mouse-lib.js - gerado. Contém @openmouse/protocol (https://github.com/OpenMouse-Project/mouse-protocol, commit da38edb512abda0cabde626f6f60c0aab914e8ae),\n   Copyright dos autores do OpenMouse, licença AGPL-3.0-or-later. O código-fonte está em terceiros/openmouse no repositório do Luquinhas Boost. */' } });
rmSync(d + 'fonte', { recursive: true, force: true });
globalThis.window = globalThis; const L = new Function(readFileSync(d + '../../mouse-lib.js', 'utf8') + ';return OMLib')(); // as marcas que o app pode abrir, sem carregar a biblioteca inteira no processo principal
writeFileSync(d + '../../mouse-ids.json', JSON.stringify({ vids: [...new Set(L.SUPPORTED_HID_FILTERS.map(f => f.vendorId).filter(Boolean))].sort((a, b) => a - b), pages: [...new Set(L.SUPPORTED_HID_FILTERS.filter(f => !f.vendorId && f.usagePage >= 0xff00).map(f => f.usagePage))] }));
