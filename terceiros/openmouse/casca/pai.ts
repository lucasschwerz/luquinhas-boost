// Conversa com a janela do Luquinhas Boost, que é quem fala com o Windows. Só os pedidos que ela aceita (telas10.js) funcionam.
type Resp = { mz: "r"; id: number; ok: boolean; v?: unknown };
let n = 0; const espera = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>(), ouvintes = new Map<string, (d: any) => void>();
export const dizer = (t: string, d: Record<string, unknown> = {}) => window.parent.postMessage({ mz: t, ...d }, "*");
export const pedir = <T = any>(f: string, ...a: unknown[]) => new Promise<T>((ok, no) => { const id = ++n; espera.set(id, { ok, no }); dizer("p", { id, f, a }); });
export const ouvir = (t: string, f: (d: any) => void) => { ouvintes.set(t, f); };
window.addEventListener("message", (e) => {
  if (e.source !== window.parent || !e.data || typeof e.data !== "object") return; const d = e.data as Resp & { mz: string };
  if (d.mz === "r") { const p = espera.get(d.id); espera.delete(d.id); if (p) d.ok ? p.ok(d.v) : p.no(Object.assign(new Error(String((d.v as any)?.m ?? "erro")), { name: String((d.v as any)?.n || "Error") })); return; }
  ouvintes.get(d.mz)?.(d);
});
