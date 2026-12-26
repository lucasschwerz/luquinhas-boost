// navigator.hid deste quadro. Os aparelhos comuns são os da janela do programa, por mensagem (telas10.js), porque um quadro file:// não ganha acesso ao WebHID.
// Os mouses da Razer têm outro caminho: O Chromium não deixa mais a página usar a parte protegida deles, então o acesso vem do programa (hidnativo.js).
import { ouvir, pedir } from "./pai.ts";
type Nativo = { id: string; vid: number; pid: number; name: string; page: number; usage: number };
const RAZER = 0x1532, bytes = (d: BufferSource) => [...(d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength))];
const nota = (d: Nativo) => (d.page === 1 && d.usage === 2 ? 0 : d.page === 12 ? 1 : 2); // a parte que costuma responder primeiro

class RazerNativo {
  readonly openMouseTransport = "bridge"; readonly key: string; readonly vendorId: number; readonly productId: number; readonly productName: string; readonly collections: HIDCollectionInfo[]; opened = false; partes: Nativo[]; atual = 0;
  constructor(partes: Nativo[]) { this.partes = partes; const d = partes[0]!; this.key = `${d.vid}:${d.pid}`; this.vendorId = d.vid; this.productId = d.pid; this.productName = d.name || "Razer"; this.collections = [{ usagePage: 1, usage: 2, children: [], inputReports: [], outputReports: [], featureReports: [{ reportId: 0, items: [{ reportSize: 8, reportCount: 90 }] }] }] as unknown as HIDCollectionInfo[]; }
  private async abrir(i: number) { const r = await pedir("hidOpen", this.partes[i]!.id); if (!r || !r.ok) throw new Error((r && r.err) || "Failed to open the device."); }
  async open() { if (this.opened) return; let erro: unknown; for (let k = 0; k < this.partes.length; k++) { const i = (this.atual + k) % this.partes.length; try { await this.abrir(i); this.atual = i; this.opened = true; return; } catch (e) { erro = e; } } throw erro; }
  async close() { if (!this.opened) return; this.opened = false; await pedir("hidClose", this.partes[this.atual]!.id); }
  async sendReport() { throw new Error("Failed to write the report."); }
  async sendFeatureReport(id: number, dados: BufferSource) {
    const b = bytes(dados), manda = (i: number) => pedir("hidSet", this.partes[i]!.id, id, b); const r = await manda(this.atual); if (r && r.ok) return;
    // o aparelho aparece em partes, e só uma aceita configuração: tenta as outras e fica com a que aceitar
    for (let i = 0; i < this.partes.length; i++) { if (i === this.atual) continue; try { await this.abrir(i); const q = await manda(i); if (q && q.ok) { await pedir("hidClose", this.partes[this.atual]!.id); this.atual = i; return; } await pedir("hidClose", this.partes[i]!.id); } catch { /* segue para a próxima */ } }
    throw new Error((r && r.err) || "Failed to write the feature report.");
  }
  async receiveFeatureReport(id: number) { const r = await pedir("hidGet", this.partes[this.atual]!.id, id); if (!r || !r.ok) throw new Error((r && r.err) || "Failed to receive the feature report."); return new DataView(Uint8Array.from(r.data as number[]).buffer); }
  addEventListener() {} removeEventListener() {}
}

// um aparelho que a janela abre por este quadro. Tem as mesmas funções do HIDDevice do navegador
type Info = { id: number; vendorId: number; productId: number; productName: string; opened: boolean; collections: HIDCollectionInfo[] };
class Remoto extends EventTarget {
  readonly id: number; readonly vendorId: number; readonly productId: number; readonly productName: string; readonly collections: HIDCollectionInfo[]; opened = false; oninputreport = null;
  constructor(d: Info) { super(); this.id = d.id; this.vendorId = d.vendorId; this.productId = d.productId; this.productName = d.productName; this.collections = d.collections; }
  async open() { if (this.opened) throw Object.assign(new Error("The device is already open."), { name: "InvalidStateError" }); await pedir("webOpen", this.id); this.opened = true; }
  async close() { if (!this.opened) return; this.opened = false; await pedir("webClose", this.id); }
  async sendReport(id: number, d: BufferSource) { await pedir("webSend", this.id, id, bytes(d)); }
  async sendFeatureReport(id: number, d: BufferSource) { await pedir("webFeat", this.id, id, bytes(d)); }
  async receiveFeatureReport(id: number) { const b = (await pedir("webGet", this.id, id)) as Uint8Array<ArrayBuffer>; return new DataView(b.buffer, b.byteOffset, b.byteLength); }
}
type Tipo = "connect" | "disconnect";
export let outros: string[] = []; // mouses que o Windows vê, para dizer o nome quando nenhum é compatível
export function instalarHid() {
  const rem = new Map<number, Remoto>(), remoto = (d: Info) => { let r = rem.get(d.id); if (!r) rem.set(d.id, r = new Remoto(d)); return r as unknown as HIDDevice; };
  const f: Record<Tipo, Set<(e: any) => void>> = { connect: new Set(), disconnect: new Set() }, avisa = (t: Tipo, device: unknown) => { const e = Object.assign(new Event(t), { device }); for (const g of [...f[t]]) g(e); };
  let nat = new Map<string, RazerNativo>(), pronto = false, fila: Promise<void> | null = null;
  const nativos = () => fila ??= (async () => {
    const l = await pedir("hidList").catch(() => null); if (!l || !l.ok) return; outros = (l.mice as Nativo[]).map((m) => m.name).filter(Boolean);
    const g = new Map<string, Nativo[]>(); for (const d of l.razer as Nativo[]) { const k = `${d.vid}:${d.pid}`; g.set(k, [...(g.get(k) ?? []), d]); }
    const novo = new Map<string, RazerNativo>(), vem: RazerNativo[] = [], vai: RazerNativo[] = [];
    for (const [k, p] of g) { p.sort((a, b) => nota(a) - nota(b)); const v = nat.get(k), ids = (x: Nativo[]) => x.map((y) => y.id).sort().join(); if (v && ids(v.partes) === ids(p)) novo.set(k, v); else { if (v) vai.push(v); const d = new RazerNativo(p); novo.set(k, d); vem.push(d); } }
    for (const [k, v] of nat) if (!novo.has(k)) vai.push(v); nat = novo; for (const d of vai) d.opened = false; if (pronto) { for (const d of vai) avisa("disconnect", d); for (const d of vem) avisa("connect", d); } pronto = true;
  })().finally(() => { fila = null; });
  const todos = async () => { const [w] = await Promise.all([pedir<Info[]>("webList").then((l) => l.map(remoto)).catch(() => [] as HIDDevice[]), nativos()]); return [...w.filter((d) => d.vendorId !== RAZER), ...(nat.values() as unknown as Iterable<HIDDevice>)]; };
  const casa = (d: HIDDevice, x: HIDDeviceFilter) => (x.vendorId === undefined || x.vendorId === d.vendorId) && (x.productId === undefined || x.productId === d.productId) && (x.usagePage === undefined || d.vendorId === RAZER || d.collections.some((c) => c.usagePage === x.usagePage && (x.usage === undefined || x.usage === c.usage)));
  ouvir("entrada", (m) => { const d = rem.get(m.id); if (d?.opened) d.dispatchEvent(Object.assign(new Event("inputreport"), { device: d, reportId: m.r, data: new DataView(m.b.buffer, m.b.byteOffset, m.b.byteLength) })); });
  ouvir("pluga", (m) => { if (m.d.vendorId === RAZER) return void nativos(); const d = remoto(m.d) as unknown as Remoto; if (m.t === "disconnect") { d.opened = false; rem.delete(d.id); } avisa(m.t, d); });
  setInterval(() => { if (!document.hidden) void nativos(); }, 5000);
  Object.defineProperty(navigator, "hid", { configurable: true, value: { getDevices: todos, requestDevice: async (o: { filters: HIDDeviceFilter[] }) => (await todos()).filter((d) => !o.filters.length || o.filters.some((x) => casa(d, x))), addEventListener: (t: Tipo, g: (e: any) => void) => f[t]?.add(g), removeEventListener: (t: Tipo, g: (e: any) => void) => f[t]?.delete(g) } });
}
