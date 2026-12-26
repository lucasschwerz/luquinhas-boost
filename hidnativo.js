// hidnativo.js - fala com mouses Razer pelo Windows (hidapi). Desde o Chromium 153 a janela não pode mais usar a parte protegida deles.
// Só abre aparelho da Razer que apareceu na última busca, e só troca relatórios de configuração: não lê clique, movimento nem teclado.
const { ipcMain } = require('electron'), RAZER = 0x1532;
// programas das marcas: se um deles estiver aberto, ele pode responder no meio da conversa ou trocar o valor de volta
const PROGS = [[/^(lghub|lghub_agent|lcore|logioptionsplus(_agent)?)\.exe$/i, 'Logitech', n => /opt/i.test(n) ? 'Logi Options+' : /lcore/i.test(n) ? 'Logitech Gaming Software' : 'Logitech G HUB'], [/^(razer synapse|razerappengine|rzsynapse|razer synapse 3)[^.]*\.exe$/i, 'Razer', () => 'Razer Synapse'], [/^steelseries(gg|engine)[^.]*\.exe$/i, 'SteelSeries', () => 'SteelSeries GG'], [/^icue\.exe$/i, 'Corsair', () => 'Corsair iCUE'], [/^glorious ?core[^.]*\.exe$/i, 'Glorious', () => 'Glorious Core'], [/^ngenuity[^.]*\.exe$/i, 'HyperX', () => 'HyperX NGENUITY'], [/^(armourycrate|asus_framework)[^.]*\.exe$/i, 'ASUS', () => 'Armoury Crate'], [/^(openmouse)[^.]*\.exe$/i, '*', () => 'OpenMouse']];
const progs = csv => { const m = new Map(); for (const x of String(csv).matchAll(/^"([^"]+)"/gm)) for (const [re, b, f] of PROGS) if (re.test(x[1])) m.set(f(x[1]), b); return [...m].map(([name, brand]) => ({ name, brand })); };
module.exports = ({ log, HID, out }) => {
  let H = HID || null, n = 0; const lib = () => H || (H = require('node-hid')), byPath = new Map(), known = new Map(), open = new Map();
  const on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { return { ok: false, err: e.message }; } });
  const idOf = p => { if (!byPath.has(p)) byPath.set(p, 'h' + ++n); return byPath.get(p); };
  on('hid:list', async () => {
    let l = []; try { const h = lib(); l = await (h.devicesAsync ? h.devicesAsync() : h.devices()); } /* fora da linha principal: a janela não trava */ catch (e) { log('mouses: ' + e.message); return { ok: false, razer: [], mice: [] }; }
    known.clear(); const razer = [], mice = new Map();
    for (const d of l) {
      if (d.usagePage === 1 && d.usage === 2) { const k = d.vendorId + ':' + d.productId; if (!mice.has(k)) mice.set(k, { vid: d.vendorId, pid: d.productId, name: [d.manufacturer, d.product].filter(Boolean).join(' ').trim().slice(0, 80) }); }
      if (d.vendorId !== RAZER || !d.path || !(d.usagePage === 1 && d.usage === 2 || d.usagePage === 12 && d.usage === 1 || d.usagePage >= 0xff00)) continue;
      const id = idOf(d.path); known.set(id, d.path); razer.push({ id, vid: d.vendorId, pid: d.productId, name: String(d.product || '').slice(0, 80), page: d.usagePage, usage: d.usage });
    }
    return { ok: true, razer, mice: [...mice.values()] };
  });
  const get = id => { const d = open.get(id); if (!d) throw new Error('The device must be opened first.'); return d; }, rid = r => { if (!Number.isInteger(r) || r < 0 || r > 255) throw new Error('Invalid report.'); return r; };
  on('hid:open', async id => { if (open.has(id)) return { ok: true }; const p = known.get(id); if (!p) throw new Error('Device not found.'); open.set(id, await lib().HIDAsync.open(p)); return { ok: true }; });
  const shut = async id => { const d = open.get(id); open.delete(id); if (d) await d.close().catch(() => {}); }; on('hid:close', async id => { await shut(id); return { ok: true }; });
  on('hid:set', async (id, r, b) => { const d = get(id); rid(r); if (!Array.isArray(b) || b.length > 256 || b.some(x => !Number.isInteger(x) || x < 0 || x > 255)) throw new Error('Invalid report.'); await d.sendFeatureReport([r, ...b]); return { ok: true }; });
  on('hid:get', async (id, r) => { const o = [...await get(id).getFeatureReport(rid(r), 91)]; return { ok: true, data: o.length === 91 ? o.slice(1) : o }; }); // o primeiro byte é o número do relatório
  on('mouse:progs', async () => progs(await out('tasklist', ['/FO', 'CSV', '/NH'])));
  return { closeAll: () => Promise.all([...open.keys()].map(shut)) };
};
module.exports.progs = progs;
