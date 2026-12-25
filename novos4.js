// novos4.js - funções da 1.4.6 no processo principal: lista de miras que vem do GitHub, taxa do monitor e backup em um arquivo.
const { app, ipcMain, dialog, screen } = require('electron'), fs = require('fs'), path = require('path');
const M = require('./miras'), Mon = require('./monitor'), Copia = require('./copia'), HOUR = 36e5;

module.exports = function ({ T, psx, load, save, log, act, win, game, repo, fetchText, ver, launch }) {
  const upd = f => { const c = load(); f(c); save(c); }, send = (ch, d) => { const w = win(); if (w && !w.isDestroyed()) w.webContents.send(ch, d); };
  const on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { log(ch + ': ' + e.message); return { ok: false, err: 'Algo falhou. Veja o log do programa.' }; } });

  // ---------- Miras ----------
  const CACHE = path.join(app.getPath('userData'), 'miras.txt'), URLM = `https://raw.githubusercontent.com/${repo}/main/miras.txt`;
  const read = f => { try { const r = M.parseMiras(fs.readFileSync(f, 'utf8')); return M.mirasOk(r) ? r : null; } catch { return null; } };
  let list = null, at = 0, job = null; const pub = () => ({ cs2: list.cs2, val: list.val, date: list.date });
  const first = () => { if (list) return; const own = read(path.join(__dirname, 'miras.txt')), net = read(CACHE); list = net && (!own || M.mirasDay(net) >= M.mirasDay(own)) ? net : own; }; // versão nova do programa pode trazer lista mais nova que a baixada
  const sync = force => job || (job = (async () => {
    first(); if (!force && Date.now() - at < 3 * HOUR) return { ok: true, same: true, ...pub() };
    let t; try { t = await fetchText(URLM); } catch (e) { log('miras: ' + e.message); return { ok: false, err: 'Não consegui falar com o GitHub. Confira a internet e tente de novo.' }; }
    const r = M.parseMiras(t); if (!M.mirasOk(r)) { log('miras: lista do GitHub recusada'); return { ok: false, err: 'A lista do GitHub está com defeito. Continuo com a que já estava aqui.' }; }
    at = Date.now(); const same = JSON.stringify([r.cs2, r.val, r.date]) === JSON.stringify([list.cs2, list.val, list.date]);
    if (!same && M.mirasDay(r) >= M.mirasDay(list)) { list = r; try { fs.writeFileSync(CACHE, t); } catch (e) { log('miras: ' + e.message); } send('miras:change', pub()); return { ok: true, same: false, ...pub() }; }
    return { ok: true, same: true, ...pub() };
  })().finally(() => { job = null; }));
  on('miras:sync', f => sync(!!f));

  // ---------- Monitor ----------
  let mons = null, pend = null, busy = Promise.resolve(); const seq = f => { const p = busy.then(f, f); busy = p.catch(() => {}); return p; }; // um comando de tela por vez
  const mout = () => { const skip = load().hzSkip || {}; return { ok: true, list: (mons || []).map(m => ({ ...m, skip: skip[m.id || m.dev] === m.max })), pend: pend ? { dev: pend.dev, to: pend.to, left: Math.max(0, Math.ceil((pend.end - Date.now()) / 1000)) } : null }; };
  const readMons = async () => { const l = Mon.parse((await psx(Mon.LIST, 45000)).out); if (l) mons = l; return l; };
  const revert = why => { const p = pend; if (!p) return Promise.resolve(false); clearTimeout(p.timer); pend = null; return seq(async () => { const r = Mon.code((await psx(Mon.backScript(p.dev), 45000)).out); if (r !== 0) log(`monitor: voltar (${why}) deu ${r}`); await readMons(); send('mon:change', { ...mout(), back: why }); return r === 0; }); };
  on('mon:list', fresh => fresh || !mons ? seq(async () => { if (!pend) await readMons(); return mons ? mout() : { ok: false, err: 'O Windows não informou os monitores.', list: [] }; }) : mout());
  on('mon:set', (dev, hz) => seq(async () => {
    if (pend) return { ok: false, err: 'Confirme a troca anterior primeiro.' }; const m = (mons || []).find(x => x.dev === dev); if (!m || !m.rates.includes(hz)) return { ok: false, err: 'Este monitor não aceita essa taxa.' }; if (m.cur === hz) return mout();
    const p = pend = { dev, id: m.id, n: m.n, i: m.i, from: m.cur, to: hz, end: Date.now() + 60000 }, r = Mon.code((await psx(Mon.setScript(dev, hz, false), 45000)).out), l = r === 0 && await readMons(), now = l && l.find(x => x.dev === dev);
    if (!now || Math.abs(now.cur - hz) > 1) { pend = null; if (r === 0) { await psx(Mon.backScript(dev), 45000); await readMons(); } log(`monitor: trocar para ${hz} deu ${r}`); return { ...mout(), ok: false, err: 'O Windows não aceitou essa taxa. Nada foi mudado.' }; }
    p.end = Date.now() + 15000; p.timer = setTimeout(() => revert('time'), 15000); return mout();
  }));
  on('mon:keep', () => seq(async () => {
    const p = pend; if (!p) return { ...mout(), ok: false, err: 'O tempo acabou e a taxa anterior voltou.' }; clearTimeout(p.timer); pend = null;
    const r = Mon.code((await psx(Mon.setScript(p.dev, p.to, true), 45000)).out); await readMons(); if (r !== 0) { log('monitor: gravar deu ' + r); return { ...mout(), ok: false, err: 'O Windows não guardou a taxa. Ela pode voltar ao reiniciar.' }; }
    act('hw', `Mudou o monitor ${p.n || p.i} de ${p.from} para ${p.to} Hz`); return mout();
  }));
  on('mon:back', async () => { const ok = await revert('user'); return { ...mout(), ok }; });
  on('mon:skip', dev => { const m = (mons || []).find(x => x.dev === dev); if (m) upd(c => { c.hzSkip = { ...(c.hzSkip || {}), [m.id || m.dev]: m.max }; }); return mout(); });
  app.on('before-quit', () => { if (pend) revert('quit'); });

  // ---------- Backup ----------
  const opt = () => ({ tweaks: T.map(t => t.id), launch }); let last = null;
  on('bk:save', async d => {
    const day = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), { filePath } = await dialog.showSaveDialog({ defaultPath: `backup-luquinhas-boost-${day}.json`, filters: [{ name: 'Backup do Luquinhas Boost', extensions: ['json'] }] }); if (!filePath) return { ok: false, cancel: true };
    const c = load(), g = game.state().conf, a = c.auto || {}; fs.writeFileSync(filePath, Copia.pack({ ...d, tweaks: (c.applied || []).filter(i => T.some(t => t.id === i)), nv: c.nvSel, game: { auto: g.auto, power: g.power, bg: g.bg, search: g.search, update: g.update, report: g.report, extra: g.extra, close: g.close.map(({ exe, n, back, force }) => ({ exe, n, back, force })) }, auto: { freq: a.freq, items: a.items, background: a.background } }, ver, Date.now()));
    act('cfg', 'Salvou um backup do programa'); return { ok: true, file: path.basename(filePath) };
  });
  on('bk:open', async () => {
    const { filePaths } = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Backup do Luquinhas Boost', extensions: ['json'] }] }); if (!filePaths || !filePaths[0]) return { ok: false, cancel: true };
    if (fs.statSync(filePaths[0]).size > 1e6) return { ok: false, err: 'Este arquivo é grande demais para ser um backup do programa.' };
    const r = Copia.open(fs.readFileSync(filePaths[0], 'utf8'), opt()); last = r.ok ? r.data : null; return r;
  });
  on('bk:nv', () => { if (last && last.nv) upd(c => { if (!(c.applied || []).includes('nvidia')) c.nvSel = last.nv; }); return { ok: true }; }); // com o perfil já ligado, a escolha deste PC fica
  on('bk:game', () => { if (!last || !last.game) return { ok: false }; game.set(last.game); act('cfg', 'Trouxe o Modo Jogo de um backup'); return { ok: true, auto: last.auto || null }; }); // usa o que foi conferido aqui, não o que a tela mandar

  return { monitors: () => mons ? Promise.resolve(mons) : seq(readMons), miras: () => { first(); return pub(); }, start() {
    setTimeout(() => sync().catch(() => {}), 6000); setInterval(() => sync().catch(() => {}), HOUR).unref();
    let t = null; const again = () => { if (pend) return; clearTimeout(t); t = setTimeout(() => seq(async () => { if (pend) return; if (await readMons()) send('mon:change', mout()); }), 3000); };
    for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, again);
  } };
};
