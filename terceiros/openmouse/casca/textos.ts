// Textos da aba Mouse. 1) os da casca (T). 2) as traduções do OpenMouse, ajustadas para o português do Brasil e para as palavras que o resto do app usa.
// 3) os textos fixos em inglês que o OpenMouse só traduz para o turco (literais.txt): aqui eles ganham português e espanhol.
import CASCA_TXT from "./textos/casca.txt";
import CHAVES from "./textos/chaves.txt";
import LITERAIS from "./textos/literais.txt";
export type Idioma = "pt" | "en" | "es";
const linhas = (s: string) => s.trim().split("\n").map((l) => l.split("|").map((x) => x.replaceAll("¦", "|").replaceAll("\\n", "\n"))), CASCA: Record<string, [string, string]> = Object.fromEntries(linhas(CASCA_TXT).map(([p, e, x]) => [p, [e, x]])) as any;
const poe = (s: string, a: unknown[]) => s.replace(/\{(\d)\}/g, (_, n) => String(a[+n] ?? ""));
export const T = (i: Idioma, k: string, ...a: unknown[]) => poe(i === "pt" ? k : CASCA[k]?.[i === "en" ? 0 : 1] ?? k, a);

const BR: [RegExp, string][] = [
  [/\b(D|d)o rato\b/g, "$1o mouse"], [/\bratos\b/g, "mouses"], [/\brato\b/g, "mouse"], [/\bRecetor\b/g, "Receptor"], [/\brecetor\b/g, "receptor"], [/\bRepor definições\b/g, "Restaurar configurações"], [/\bRepor todas as definições\b/g, "Restaurar todas as configurações"], [/\bDefinições\b/g, "Configurações"], [/\bdefinições\b/g, "configurações"],
  [/\bPrima\b/g, "Pressione"], [/\bPremir\b/g, "Pressionar"], [/\bpremid([oa]s?)\b/g, "pressionad$1"], [/\bemparelhamento\b/g, "pareamento"], [/\bemparelhar\b/g, "parear"], [/\bLargar\b/g, "Soltar"], [/\blibertação\b/g, "liberação"], [/\bGuardad([oa]s?)\b/g, "Salv$1"], [/\bguardad([oa]s?)\b/g, "salv$1"], [/\bGuardar\b/g, "Salvar"], [/\bguardar\b/g, "salvar"], [/\be guarde\b/g, "e salve"], [/\bA ler\b/g, "Lendo"], [/\bA gravar\b/g, "Gravando"], [/\bA aguardar\b/g, "Aguardando"], [/\bem direto\b/g, "ao vivo"], [/\butilização\b/g, "uso"], [/normalmente a verde/g, "normalmente em verde"],
  [/\bneste navegador\b/g, "neste PC"], [/\bnavegador\b/g, "programa"], [/\bO OpenMouse\b/g, "O programa"], [/\bo OpenMouse\b/g, "o programa"], [/\bno OpenMouse\b/g, "no programa"], [/\bpelo OpenMouse\b/g, "pelo programa"],
  [/\bEstágios de CPI\b/g, "Níveis de DPI por eixo"], [/\bEstágios\b/g, "Níveis"], [/\bestágios\b/g, "níveis"], [/\bEstágio\b/g, "Nível"], [/\bestágio\b/g, "nível"], [/\bSuavização de ângulo\b/g, "Correção de linha reta"], [/\bControle de ondulação\b/g, "Ripple control"], [/\bSincronização de movimento\b/g, "Motion Sync"], [/\bRemapeamento\b/g, "Troca de botões"],
  [/\bTaxas? de (polling|reporte|sondagem|relatório|consulta)( dos botões)?\b/g, "Polling rate$2"], [/\bFrequência de reporte\b/g, "Polling rate"], [/\ba (taxa de polling|frequência de reporte|taxa de reporte)\b/g, "o polling rate"], [/\b(taxa de polling|frequência de reporte|taxa de reporte|taxa de sondagem)\b/g, "polling rate"], [/\bDistância de (lift-off|elevação)\b/g, "LOD (altura)"], [/\ba distância de lift-off\b/g, "o LOD"], [/\bdistância de lift-off\b/g, "LOD"], [/\bLift-off\b/g, "LOD"], [/\bmodo canhoto\b/gi, "Modo canhoto"], [/\bsidebar\b/g, "lista"], [/\bonboard\b/g, "internos"], [/ — /g, ": "],
];
const ES: [RegExp, string][] = [[/\bMouse\b/g, "Ratón"], [/\b(el|un|este|al|del) mouse\b/gi, "$1 ratón"], [/\bmouse\b/g, "ratón"], [/\beste navegador\b/g, "este PC"], [/\bel navegador\b/g, "el programa"], [/\bEl navegador\b/g, "El programa"], [/(^|\. )OpenMouse\b/g, "$1El programa"], [/\bOpenMouse\b/g, "el programa"], [/\b(en|a) modo host\b/g, "$1 modo ordenador"], [/ — /g, ": "]];
const EN: [RegExp, string][] = [[/^CPI stages$/, "Per-axis DPI stages"], [/\b(this|the|your) browser\b/g, "$1 PC"], [/\bOpenMouse's\b/g, "the app's"], [/(^|\. )OpenMouse\b(?! Bridge)/g, "$1The app"], [/\bOpenMouse\b(?! Bridge)/g, "the app"]];
const REGRAS: Record<string, [RegExp, string][]> = { pt: BR, es: ES, en: EN };
const chaves: Record<string, Map<string, string>> = { pt: new Map(), es: new Map() }, lit: Record<string, Map<string, string>> = { pt: new Map(), es: new Map() }, mol: Record<string, { r: RegExp; n: string[]; t: string }[]> = { pt: [], es: [] };
for (const [k, p, e] of linhas(CHAVES)) { if (p) chaves.pt!.set(k!, p); if (e) chaves.es!.set(k!, e); }
for (const [k, p, e] of linhas(LITERAIS)) {
  for (const [i, x] of [["pt", p], ["es", e || p]] as const) { if (!x) continue; lit[i]!.set(k!, x); if (!/\{\w\}/.test(k!)) continue;
    const n: string[] = []; const r = k!.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w)\}/g, (_, c) => { n.push(c); return "(.+?)"; }); mol[i]!.push({ r: new RegExp(`^${r}$`), n, t: x }); }
}
for (const i of ["pt", "es"]) mol[i]!.sort((a, b) => b.r.source.length - a.r.source.length);
/** tabela do OpenMouse já com as palavras do app */
export function tabela(i: string, t: Record<string, string>) { if (!REGRAS[i]) return t; const o: Record<string, string> = {}; for (const [k, v] of Object.entries(t)) { let x = v; for (const [r, p] of REGRAS[i]!) x = x.replace(r, p); o[k] = chaves[i]?.get(k) ?? x; } return o; }
/** texto fixo em inglês → português ou espanhol; null quando não há tradução */
export function literal(i: string, s: string, volta = 0): string | null {
  if ((i !== "pt" && i !== "es") || volta > 3) return null; const d = lit[i]!.get(s); if (d) return d;
  if (s.includes(", ")) { const l = s.split(", ").map((x) => lit[i]!.get(x)); if (l.every(Boolean)) return l.join(", "); }
  for (const m of mol[i]!) { const a = m.r.exec(s); if (a) return m.t.replace(/\{(\w)\}/g, (_, c) => { const v = a[m.n.indexOf(c) + 1] ?? ""; return literal(i, v, volta + 1) ?? v; }); }
  if (/ · |; |\n/.test(s)) { let q = false; const r = s.split(/( · |; |\n)/).map((x, n) => { if (n % 2) return x; const y = literal(i, x.trim(), volta + 1); if (y) q = true; return y ?? x; }).join(""); if (q) return r; } return null;
}
// um texto que já saiu daqui traduzido não passa de novo pelos moldes: "Apagar o LED ao levantar o mouse" cairia em "{0} mouse"
const prontos = new Set<string>(); let feitos = new Set<string>(); const feito = (s: string) => { if (feitos.size > 4000) feitos = new Set(); feitos.add(s); return s; };
const mm = (s: string) => s.replace(/(\d)\.(\d+ ?mm\b)/g, "$1,$2"), milimetros = (i: string, s: string) => (i !== "en" && /^\d+\.\d+ ?mm$/.test(s) ? mm(s) : null);
// erro que a biblioteca escreve em inglês e que não tem tradução: diz o que importa e guarda o original como detalhe
const erro = (i: string, t: string, original: string) => (i === "en" || t !== original || prontos.has(t) || feitos.has(t) || !/\b(the|is|not|must|unsupported|invalid|failed|unable|cannot|did|expected|unknown|needs|outside|no)\b/i.test(t) ? t : (i === "pt" ? "O mouse não aceitou esta mudança. Detalhe: " : "El ratón no aceptó este cambio. Detalle: ") + t);
(globalThis as any).__lbTextos = { feito, erro, exato: (i: string, s: string) => { const r = lit[i]?.get(s); return r ? feito(r) : undefined; }, tabela: (i: string, t: Record<string, string>) => { const o = tabela(i, t); for (const v of Object.values(o)) if (!lit[i]?.has(v)) prontos.add(v); return o; }, literal: (i: string, s: string) => { if (prontos.has(s) || feitos.has(s)) return null; const a = milimetros(i, s) ?? literal(i, s), r = a && mm(a); if (r) feito(r); return r; } };
