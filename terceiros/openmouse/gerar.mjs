// gerar.mjs - junta a interface do OpenMouse (openmouse.tgz, sem mudanças) com a casca do Luquinhas Boost (pasta casca) e grava ../../mouse/.
// Uso, na raiz do projeto: node terceiros/openmouse/gerar.mjs [pasta de saída]. OM_TESTE=1 inclui os mouses de demonstração do OpenMouse, só para testes.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = resolve(AQUI, '../..'), FONTE = join(AQUI, 'fonte'), SRC = join(FONTE, 'src'), SAIDA = resolve(process.argv[2] || join(RAIZ, 'mouse')), TESTE = process.env.OM_TESTE === '1';
rmSync(FONTE, { recursive: true, force: true }); mkdirSync(FONTE); execFileSync('tar', ['xzf', join(AQUI, 'openmouse.tgz'), '-C', FONTE]);

// partes do site que não entram: estatísticas de uso, notícias, o ajudante "Bridge" (o app já tem o acesso nativo), sons, fotos na internet e teclados
const TROCAS = { 'platform/analytics': 'sem-estatisticas.ts', 'platform/sound-manager': 'sem-som.ts', 'features/bridge/bridge': 'sem-bridge.ts', 'features/bridge/bridge-hid': 'sem-bridge.ts', 'features/bridge/bridge-status-store': 'sem-bridge.ts', 'shared/device-images': 'imagens.ts', 'shared/social-links': 'links.ts', 'features/devices/cards/KeyboardPanel': 'sem-teclado.ts' };
const VAZIO = /\/(locales\/(fr|de|zh|ja|ko|ru|vi|ar|tr)|features\/(news|games)\/[^/]+)(\.tsx?)?$/, PREVIA = /\/preview\/(?!preview-modes)[^/]+(\.ts)?$/;
const REMENDOS = [
  ['device/device-clients.ts', 'export function createKeyboardClient(device: HIDDevice): KeyboardClient | null {', 'export function createKeyboardClient(device: HIDDevice): KeyboardClient | null {\n  if (true as boolean) return null; // Luquinhas Boost: só mouses'],
  ['device/controller.ts', 'if (hasPendingChanges()) event.preventDefault();', '/* Luquinhas Boost: não prende o fechamento da janela */'],
  ['i18n/index.ts', 'tables[locale] = table;', 'tables[locale] = (globalThis as any).__lbTextos.tabela(locale, table);'],
  ['i18n/index.ts', 'if (locale === "en") return en[key] ?? key;', 'if (locale === "en") return ((globalThis as any).__lbEn ??= (globalThis as any).__lbTextos.tabela("en", en))[key] ?? key;'],
  ['i18n/index.ts', 'export function tp(locale: InterfaceLocale, key: I18nKey, vars: Record<string, string | number>): string {', 'export function tp(locale: InterfaceLocale, key: I18nKey, vars: Record<string, string | number>): string { return (globalThis as any).__lbTextos.feito(tpBase(locale, key, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === "string" ? (globalThis as any).__lbTextos.exato(locale, v) ?? v : v])))); }\nfunction tpBase(locale: InterfaceLocale, key: I18nKey, vars: Record<string, string | number>): string {'],
  ['i18n/index.ts', 'const key = sourceTextKeys.get(source);', 'const exato = (globalThis as any).__lbTextos.exato(locale, source); if (exato) return exato; const key = sourceTextKeys.get(source);'],
  ['devices/cards/AdvancedCards.tsx', '/devices/steelseries-rival-650-button-layout.svg', 'rival-650.svg'],
  ['shared/ui.tsx', '<span id={labelId} className="switch-row-label">{displayText(__uiLocale, label)}</span>', '<span id={labelId} className="switch-row-label">{displayText(__uiLocale, label)}{(globalThis as any).__lbInfo(id, __uiLocale, displayText(__uiLocale, label))}</span>'],
  ['app/PendingBar.tsx', 'snapshot.pending.labels.join(" · ")', '(globalThis as any).__lbTextos.feito(snapshot.pending.labels.map((x) => displayText(snapshot.preferences.locale, x)).join(" · "))'],
  ['app/Toasts.tsx', '<span>{displayText(locale, toast.detail)}</span>', '<span>{toast.kind === "error" ? (globalThis as any).__lbTextos.erro(locale, displayText(locale, toast.detail), toast.detail) : displayText(locale, toast.detail)}</span>'],
  ['device/firmware-updates.ts', 'const response = await fetch(url, { signal, cache: "no-store" });', 'if (url === FALLBACK_URL) return (globalThis as any).__lbFw; // a lista que veio com o programa\n  const response = await fetch(url, { signal, cache: "no-store" });'],
  ['i18n/index.ts', 'if (locale !== "tr") return value;', 'if (locale !== "tr") return (globalThis as any).__lbTextos.literal(locale, source) ?? (globalThis as any).__lbTextos.literal(locale, value) ?? value;'],
];
// confirm() e prompt() não abrem dentro de um quadro: passam para a pergunta do app (casca/pergunta.ts), que é assíncrona
const PERG = '(globalThis as any).__lbPergunta(', NOME = '(globalThis as any).__lbNome(', C = 'device/controller.ts', as = (nome, args = '') => [C, `export function ${nome}(${args}): void {`, `export async function ${nome}(${args}): Promise<void> {`];
REMENDOS.push([C, 'pushToast("success", st("ctl.connectedTo", { name: statusNameForClient(client) }));', '/* a tela já mostra o mouse conectado: sem aviso por cima dos ajustes */'], as('createM2NexProfile'), [C, 'const name = window.prompt(displayText(interfacePreferences.locale, "Profile name"), suggested)?.trim();', `const name = (await ${NOME}displayText(interfacePreferences.locale, "Profile name"), suggested))?.trim();`],
  [C, 'function confirmDiscardingProfileEdits(target: number | "host"): boolean {', 'async function confirmDiscardingProfileEdits(target: number | "host"): Promise<boolean> {'], [C, 'return window.confirm(displayTemplate(interfacePreferences.locale,', `return ${PERG}displayTemplate(interfacePreferences.locale,`],
  as('openOnboardProfile', 'sector: number | "host"'), [C, 'if (confirmDiscardingProfileEdits(sector)) showOnboardProfile(sector);', 'if (await confirmDiscardingProfileEdits(sector)) showOnboardProfile(sector);'], [C, '!confirmDiscardingProfileEdits("host")', '!(await confirmDiscardingProfileEdits("host"))'], [C, 'if (!confirmDiscardingProfileEdits(sector)) return;', 'if (!(await confirmDiscardingProfileEdits(sector))) return;'],
  [C, 'const confirmed = window.confirm(displayTemplate(interfacePreferences.locale,', `const confirmed = await ${PERG}displayTemplate(interfacePreferences.locale,`], as('renameOnboardProfile', 'sector: number'), [C, 'if (editedProfile !== sector) openOnboardProfile(sector);', 'if (editedProfile !== sector) await openOnboardProfile(sector);'],
  [C, 'const input = window.prompt(displayText(', `const input = await ${NOME}displayText(`], [C, 'window.confirm(\n    displayText(interfacePreferences.locale, "Delete every', `await ${PERG}\n    displayText(interfacePreferences.locale, "Delete every`], [C, 'window.confirm(\n    displayText(interfacePreferences.locale, "This mouse has', `await ${PERG}\n    displayText(interfacePreferences.locale, "This mouse has`],
  ...[['stageKeychronReset', 'if (!latestDeviceStatus?.keychronMouse?.factoryReset) return;', 't(interfacePreferences.locale, "magnetic.factoryHint")'], ['stageWLMouseFactoryReset', 'if (!latestDeviceStatus?.wlmouse) return;', 't(interfacePreferences.locale, "wl.factoryConfirm")'], ['stageAqirysFactoryReset', 'if (latestDeviceStatus?.brand !== "AQIRYS") return;', 't(interfacePreferences.locale, "magnetic.factoryHint")']].map(([f, g, m]) => [C, `export function ${f}(): void {\n  ${g}\n  if (!window.confirm(${m})) return;`, `export async function ${f}(): Promise<void> {\n  ${g}\n  if (!(await ${PERG}${m}))) return;`]),
  as('stageMaintenanceAction', 'action: MaintenanceAction'), [C, 'if (!window.confirm(st(`extra.${action}Confirm`))) return;', 'if (!(await (globalThis as any).__lbPergunta(st(`extra.${action}Confirm`)))) return;'],
  ...['wl.macroOverwrite', 'wl.macroDeleteConfirm'].map(k => ['devices/cards/WLMouseCards.tsx', `!window.confirm(tp(locale, "${k}", { n: slot }))`, `!(await ${PERG}tp(locale, "${k}", { n: slot })))`]));
const usados = new Set();
const casca = { name: 'casca', setup(b) {
  b.onResolve({ filter: /^\.\.?\// }, a => {
    if (!a.importer.startsWith(SRC)) return; const p = resolve(a.resolveDir, a.path), r = p.slice(SRC.length + 1).replace(/\.tsx?$/, '');
    if (TROCAS[r]) return { path: join(AQUI, 'casca', TROCAS[r]) };
    if (VAZIO.test(p) || (!TESTE && PREVIA.test(p))) return { path: r, namespace: 'vazio' };
  });
  b.onLoad({ filter: /.*/, namespace: 'vazio' }, () => ({ contents: 'module.exports = {}', loader: 'js' }));
  b.onLoad({ filter: /\/fonte\/src\/(device\/(device-clients|controller|firmware-updates)|i18n\/index|shared\/ui|app\/(Toasts|PendingBar)|features\/devices\/cards\/(AdvancedCards|WLMouseCards))\.tsx?$/ }, a => { let t = readFileSync(a.path, 'utf8'); for (const [f, de, para] of REMENDOS) if (a.path.endsWith(f)) { if (t.split(de).length !== 2) throw new Error('remendo não encaixa em ' + f); t = t.replace(de, () => para); usados.add(f + de); } return { contents: t, loader: a.path.endsWith('x') ? 'tsx' : 'ts' }; });
} };
mkdirSync(SAIDA, { recursive: true });
const r = await build({ entryPoints: { app: join(AQUI, 'casca/entrada.tsx') }, outdir: SAIDA, bundle: true, format: 'iife', platform: 'browser', target: 'chrome140', jsx: 'automatic', jsxImportSource: 'preact', minify: !TESTE, legalComments: 'none', charset: 'utf8', metafile: true, logLevel: 'warning', nodePaths: [join(RAIZ, 'node_modules')],
  alias: { react: 'preact/compat', 'react-dom': 'preact/compat' }, loader: { '.txt': 'text', '.svg': 'dataurl', '.ttf': 'empty', '.woff2': 'empty' }, external: ['/fonts/*'],
  define: { __APP_VERSION__: '"2.0.0"', __BUILD_CHANNEL__: TESTE ? '"insiders"' : '"beta"', __BUILD_ID__: '""', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env': '{}' },
  banner: { js: '/* Interface e biblioteca do OpenMouse (AGPL-3.0), https://github.com/OpenMouse-Project. Código em terceiros/openmouse. */' }, plugins: [casca] });
if (usados.size !== REMENDOS.length) throw new Error('faltou aplicar um remendo');
writeFileSync(join(SAIDA, 'index.html'), readFileSync(join(AQUI, 'casca/index.html')));
writeFileSync(join(SAIDA, 'rival-650.svg'), readFileSync(join(AQUI, 'casca/rival-650.svg')));
// marcas que a biblioteca conhece: o programa só deixa a página enxergar aparelhos delas
const m = await build({ stdin: { contents: "import { SUPPORTED_HID_FILTERS as F } from '@openmouse/protocol/drivers/vendors'; export default F;", resolveDir: RAIZ }, bundle: true, format: 'esm', write: false }), F = (await import('data:text/javascript;base64,' + Buffer.from(m.outputFiles[0].text).toString('base64'))).default;
if (!process.argv[2]) writeFileSync(join(RAIZ, 'mouse-ids.json'), JSON.stringify({ vids: [...new Set(F.map(f => f.vendorId).filter(Number.isInteger))].sort((a, b) => a - b), pages: [...new Set(F.filter(f => !f.vendorId && f.usagePage).map(f => f.usagePage))] }) + '\n');
if (process.env.OM_META) writeFileSync(process.env.OM_META, JSON.stringify(r.metafile));
rmSync(FONTE, { recursive: true, force: true }); for (const [f, x] of Object.entries(r.metafile.outputs)) console.log(f.split('/').pop(), Math.round(x.bytes / 1024) + ' KB');
