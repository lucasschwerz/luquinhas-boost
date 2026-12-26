// aba Mouse: mouses de mentira que respondem byte a byte. Ler, gravar, conferir, voltar e falhar direito
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const M = require('../mouse'), F = require('./mouses-falsos'), L = new Function('window', fs.readFileSync(path.join(__dirname, '..', 'mouse-lib.js'), 'utf8') + ';return OMLib')(globalThis);
const up = async (dev, api) => { const hid = F.hid([].concat(dev || [])), logs = [], m = M.make({ lib: L, hid, api, log: x => logs.push(x) }), s = await m.scan(); return { m, s, hid, logs, v: s.list[0] && await m.open(s.list[0]) }; };
const set = (m, p) => m.apply({ ...M.pick(m.v), ...p });

test('Logitech com fio: lê o perfil gravado, muda DPI, nível e taxa, e tudo fica dentro do mouse', async () => {
  const d = F.G502(L), { m, v } = await up(d); A.equal(v.conn, 'wd'); A.equal(v.bat, null); A.equal(v.keep, 'profile'); A.equal(v.tested, true); A.deepEqual([v.dpi.st, v.dpi.act, v.hz.cur, v.hz.list], [[400, 800, 1600, 3200], 1, 1000, [125, 250, 500, 1000]]);
  const r = await set(m, { st: [400, 850, 1600], act: 2, hz: 500 }); A.deepEqual(r.miss, []); A.deepEqual(M.pick(r.v), { st: [400, 850, 1600], act: 2, hz: 500 }); A.equal(d.st.dpi, 1600); A.equal(d.st.hz, 500); A.ok(d.st.writes >= 1); await m.close();
  const b = await up(d); A.deepEqual(M.pick(b.v), { st: [400, 850, 1600], act: 2, hz: 500 }); await b.m.close(); A.equal(d.opened, false);
});
test('Logitech sem fio pelo receptor: bateria, LOD, 8000 Hz e o perfil do outro modo sem mudar', async () => {
  const d = F.GPX2(L), { m, v } = await up(d); A.equal(v.conn, 'wl'); A.deepEqual(v.bat, { p: 76, ch: false, full: false }); A.equal(v.hz.list.at(-1), 8000); A.equal(v.lod.cur, 'Medium');
  const old = Uint8Array.from(d.st.S[1]), r = await set(m, { hz: 4000, lod: 'Low' }); A.deepEqual([r.miss, r.v.hz.cur, r.v.lod.cur], [[], 4000, 'Low']); const now = d.st.S[1], ch = [...now].map((x, i) => x === old[i] ? -1 : i).filter(i => i >= 0 && i < 253); A.ok(ch.every(i => i === 0 || i >= 4 && i < 29), 'mudou byte fora da taxa sem fio e do LOD: ' + ch); await m.close();
});
test('Logitech no modo do computador volta para a memória do mouse ao gravar', async () => { const d = F.GPX2(L, { mode: 2 }), { m, v } = await up(d); A.equal(v.host, true); const r = await set(m, { act: 0 }); A.deepEqual(r.miss, []); A.equal(d.st.mode, 1); A.equal(d.st.dpi, 800); await m.close(); });
test('Logitech sem memória: muda na hora e avisa que é temporário', async () => { const d = F.logitech(L, { pid: 0xc332, name: 'G502 Proteus Spectrum', usb: 'G502', wired: true, fmt: 0, legacy: true, stages: [400, 800], max: 12000 }), { m, v } = await up(d); A.equal(v.keep, 'temp'); const r = await set(m, { dpi: 1200 }); A.deepEqual([r.miss, r.v.dpi.cur], [[], 1200]); await m.close(); });
test('Logitech: gravação que o mouse ignora aparece como não aceita', async () => { const d = F.G502(L), { m } = await up(d); d.stuck = true; const r = await set(m, { hz: 250 }); A.ok(r.miss.includes('hz')); A.ok(!r.done.includes('hz')); A.equal(r.v.hz.cur, 1000); await m.close(); });
test('CompX sem fio: DPI, quantidade de níveis, LOD, chaves, clique e taxa', async () => {
  const d = F.compx(L), { m, v } = await up(d); A.deepEqual(v.lod.list, ['Low', 'Medium']); A.deepEqual([v.dpi.st, v.dpi.act, v.hz.cur, v.lod.cur, v.deb.cur, v.tg.motionSync], [[400, 800, 1600], 1, 1000, 'Low', 4, false]);
  const w = { st: [400, 900, 1600, 3200], act: 3, hz: 500, lod: 'Medium', motionSync: true, deb: 2 }, r = await set(m, w); A.deepEqual(r.miss, [], r.raw); for (const k in w) A.deepEqual(M.pick(r.v)[k], w[k], k);
  const b = await set(m, { st: [400, 900], act: 1 }); A.deepEqual(b.miss, []); A.deepEqual([b.v.dpi.st, b.v.dpi.act], [[400, 900], 1]); await m.close();
});
test('nível de LOD que o mouse não tem: o resto é gravado e o nível some da lista', async () => { const { m } = await up(F.compx(L)), r = await set(m, { lod: 'High', deb: 9, hz: 500 }); A.deepEqual([r.miss, r.v.deb.cur, r.v.hz.cur], [['lod'], 9, 500]); A.ok(r.err); await m.close(); });
test('CompX: valor preso no mouse não vira sucesso', async () => { const d = F.compx(L), { m } = await up(d); d.stuck = true; const r = await set(m, { lod: 'Medium', deb: 8 }).catch(e => e); A.ok(r instanceof Error || r.miss.length === 2); await m.close(); });
test('Razer com fio e sem fio, pelo acesso do programa', async () => {
  const api = F.razer([{ pid: 0x0084, name: 'Razer DeathAdder V2', stages: [400, 800, 1600], act: 1 }, { pid: 0x00a6, name: 'Razer Viper V2 Pro', stages: [800, 1600], act: 0, wireless: true }]), m = M.make({ lib: L, hid: F.hid([]), api }), s = await m.scan(); A.equal(s.list.length, 2);
  const v = await m.open(s.list[0]); A.deepEqual([v.conn, v.bat, v.hz.list], ['wd', null, [125, 500, 1000]]); const r = await set(m, { st: [450, 800, 1600], act: 0, hz: 500 }); A.deepEqual(r.miss, [], r.raw); A.deepEqual([api.U[0].st, api.U[0].act, api.U[0].hz], [[450, 800, 1600], 0, 500]);
  const w = await m.open(s.list[1]); A.equal(api.U[0].open, false); A.equal(w.conn, 'wl'); A.equal(w.bat.p, 78); const q = await set(m, { slp: 600 }); A.deepEqual(q.miss, [], q.raw); A.equal(api.U[1].sleep, 600); await m.close(); A.ok(api.U.every(u => !u.open));
});
test('mouse dormindo, ocupado e desconectado: cada um com a sua explicação', async () => {
  const c = F.compx(L); c.busy = true; let m = M.make({ lib: L, hid: F.hid([c]) }), s = await m.scan(); await A.rejects(m.open(s.list[0]), e => e.k === 'busy'); A.equal(m.on, false);
  const z = F.compx(L); z.mute = true; m = M.make({ lib: L, hid: F.hid([z]) }); s = await m.scan(); const v = await m.open(s.list[0]).catch(e => e); A.ok(v instanceof Error ? v.k === 'sleep' : v.asleep || !v.ready, JSON.stringify(v)); await m.close();
  await A.rejects(m.again(), e => e.k === 'gone'); await A.rejects(m.apply({ hz: 1 }), e => e.k === 'gone');
  const g = F.compx(L), u = await up(g); g.mute = true; await A.rejects(set(u.m, { hz: 500 }), e => e.k === 'sleep'); await u.m.close();
});
test('mouse que a biblioteca não conhece aparece pelo nome, sem ser aberto', async () => { const api = F.razer([]); api.mice = [{ vid: 0x1bcf, pid: 5, name: 'USB Optical Mouse' }]; const { s } = await up(null, api); A.equal(s.list.length, 0); A.deepEqual(s.other.map(x => x.name), ['USB Optical Mouse']); });
test('nome e selo: pela resposta do mouse, nunca pelo número do receptor', async () => {
  const a = await up(F.GPX2(L)); A.equal(a.v.tested, true); A.equal(a.s.list[0].rec, true); A.equal(a.s.list[0].name, 'Logitech'); await a.m.close(); const b = await up(F.G502(L)); A.equal(b.s.list[0].name, 'Logitech G502 HERO'); await b.m.close();
  const c = await up(F.logitech(L, { pid: 0xc548, name: 'MX Futuro', uid: 0xc0ff, slot: 1, fmt: 0, legacy: true, stages: [800, 1000], max: 8000, bat: 50 })); A.equal(c.v.name, 'MX Futuro'); A.equal(c.v.tested, false); await c.m.close();
});
test('mouse que não informa os valores: grava tudo o que está na tela', async () => { const d = F.compx(L), { m } = await up(d), n = d.sent.filter(b => b[0] === 7).length; const r = await m.apply(M.pick(m.v), true); A.deepEqual(r.miss, []); A.ok(d.sent.filter(b => b[0] === 7).length > n + 6); await m.close(); });
test('SteelSeries: não informa valores, então envia tudo e lembra do que enviou', async () => { const d = F.rival3(), { m, v } = await up(d); A.equal(v.known, false); A.equal(v.conn, 'wd'); A.equal(v.bat, null); const w = { ...M.pick(v), hz: 500 }, n = d.sent.length, r = await m.apply(w, true); A.deepEqual(r.miss, []); A.ok(d.sent.length > n + 1); await m.close(); const b = await up(d); A.deepEqual(M.pick(M.put(b.v, w)), w); await b.m.close(); });
test('nada mudou: não grava nada', async () => { const d = F.G502(L), { m } = await up(d), n = d.st.writes; const r = await set(m, {}); A.deepEqual([r.done, r.miss, d.st.writes], [[], [], n]); await m.close(); });
test('pedidos juntos entram na fila', async () => { const d = F.compx(L), { m } = await up(d); const [a, b] = await Promise.all([set(m, { hz: 500 }), m.again()]); A.equal(a.v.hz.cur, 500); A.equal(b.hz.cur, 500); await m.close(); });
test('voltar ao original: só o que o mouse aceita agora', () => {
  const v = { dpi: { mode: 'st', st: [400, 800], act: 0, pick: true, count: 0 }, hz: { cur: 1000, list: [500, 1000] }, lod: { cur: 'Low', list: ['Low', 'High'] }, tg: { motionSync: true } };
  A.deepEqual(M.fit(v, { st: [450, 900, 1600], act: 2, hz: 8000, lod: 'High', motionSync: false, deb: 3 }), { st: [450, 900], act: 1, hz: 1000, lod: 'High', motionSync: false }); A.deepEqual(M.fit(v, null), M.pick(v));
});
test('DPI digitado vai para o valor aceito mais perto', async () => { const { m } = await up(F.compx(L)); A.equal(m.snap(812, 0), 800); A.equal(m.snap(99999, 0), 26000); A.equal(m.snap(1, 0), 50); A.equal(m.snap(NaN, 0), null); await m.close(); });
test('lista de compatíveis: marca, modelo e se já foi confirmado', () => { A.ok(L.MODELOS.length > 300); A.ok(L.MODELOS.every(x => x[0] && x[1] && Array.isArray(x[3]))); A.ok(L.MODELOS.filter(x => x[2]).length > 150); const j = require('../mouse-ids.json'); A.ok(j.vids.includes(0x046d) && j.vids.every(Number.isInteger)); });
test('acesso nativo: só Razer, só o que apareceu na busca, só relatório de configuração', async () => {
  const H = {}, Mod = require('module'), old = Mod._load; Mod._load = function (n, ...a) { return n === 'electron' ? { ipcMain: { handle: (c, f) => { H[c] = (...x) => f(null, ...x); } } } : old.call(this, n, ...a); };
  const opened = [], closed = [], HID = { devices: () => [{ vendorId: 0x1532, productId: 0x84, path: 'A', usagePage: 1, usage: 2, product: 'Razer DeathAdder V2', manufacturer: 'Razer' }, { vendorId: 0x1532, productId: 0x84, path: 'K', usagePage: 1, usage: 6 }, { vendorId: 0x046d, productId: 1, path: 'B', usagePage: 1, usage: 2, product: 'G502', manufacturer: 'Logitech' }], HIDAsync: { open: async p => { opened.push(p); return { sendFeatureReport: async b => b.length, getFeatureReport: async (r, n) => Buffer.alloc(n, 7), close: async () => { closed.push(p); } }; } } };
  let api; try { delete require.cache[require.resolve('../hidnativo')]; api = require('../hidnativo')({ log() {}, HID }); } finally { Mod._load = old; }
  A.equal((await H['hid:open']('h1')).ok, false); const l = await H['hid:list'](); A.deepEqual(l.razer.map(x => [x.page, x.usage]), [[1, 2]]); A.equal(l.mice.length, 2); A.ok(!JSON.stringify(l).includes('"A"'));
  const id = l.razer[0].id; A.equal((await H['hid:set'](id, 0, [1])).ok, false); A.equal((await H['hid:open'](id)).ok, true); A.equal((await H['hid:open']('B')).ok, false); A.deepEqual(opened, ['A']);
  A.equal((await H['hid:set'](id, 0, Array(90).fill(0))).ok, true); A.equal((await H['hid:set'](id, 0, [300])).ok, false); A.equal((await H['hid:set'](id, 0, Array(400).fill(0))).ok, false); A.equal((await H['hid:get'](id, 0)).data.length, 90); await api.closeAll(); A.deepEqual(closed, ['A']);
});
test('programas das marcas abertos', () => { const Mod = require('module'), old = Mod._load; Mod._load = function (n, ...a) { return n === 'electron' ? { ipcMain: {} } : old.call(this, n, ...a); }; try { const { progs } = require('../hidnativo'); A.deepEqual(progs('"lghub_agent.exe","1"\r\n"lghub.exe","2"\r\n"cs2.exe","3"\r\n"RazerAppEngine.exe","4"'), [{ name: 'Logitech G HUB', brand: 'Logitech' }, { name: 'Razer Synapse', brand: 'Razer' }]); A.deepEqual(progs(''), []); } finally { Mod._load = old; } });
test('Attack Shark X11: a leitura completa vem depois da básica', async () => {
  const f = { d: null, readStatus: async () => ({ brand: 'Attack Shark', name: 'X11', ui: { x11ConfigurationAvailable: true }, connectionType: 'Wireless' }), readX11Configuration: async () => { if (f.no) throw new Error('Wake the X11 to load its settings.'); return { ...(await f.readStatus()), ui: { dpiStageEditor: { minDpi: 50, maxDpi: 200, stepDpi: 50, maxStages: 6 } }, dpiStages: [50, 100], activeDpiStage: 0, pollingRateHz: 500 }; }, setDpiStageValue() {}, setPollingRate() {}, getDpiOptions: () => [] };
  const lib = { ...L, createSupportedClient: () => f, abrir: async () => {}, collapseBoltPeers: x => x, eggWeMergeLogicalDevices: x => x, clientSupportScore: () => 1, deviceBrand: () => 'Attack Shark' }, m = M.make({ lib, hid: F.hid([new F.Dev(0x1d57, 1, 'X11', [])]) }), s = await m.scan();
  const v = await m.open(s.list[0]); A.deepEqual([v.dpi.st, v.dpi.min, v.dpi.max, v.hz.cur], [[50, 100], 50, 200, 500]); A.equal(m.snap(120), 100); f.no = true; await A.rejects(m.open(s.list[0]), e => e.k === 'sleep');
});
