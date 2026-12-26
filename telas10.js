// telas10.js - 1.5.0: aba Mouse. A tela é a interface do OpenMouse com a cara do app (pasta mouse/, gerada de terceiros/openmouse), dentro de um quadro separado.
// Aqui fica só a ponte: tema, idioma, e os poucos pedidos que o quadro pode fazer ao programa.
const MSE = { f: null, n: 0, ids: new Set(), t: 0 };
// WebHID: um quadro com endereço file:// não ganha acesso aos aparelhos, então quem fala com o mouse é a janela, e o quadro pede por mensagem
const MSW = { ids: new WeakMap(), m: new Map(), n: 0, web: () => MSE.hid || navigator.hid };
const mswId = d => { let i = MSW.ids.get(d); if (!i) { MSW.ids.set(d, i = ++MSW.n); MSW.m.set(i, d); } return i; }, mswDev = i => { const d = MSW.m.get(i); if (!d) throw new Error('The device was disconnected.'); return d; };
const mswInfo = d => ({ id: mswId(d), vendorId: d.vendorId, productId: d.productId, productName: d.productName, opened: d.opened, collections: JSON.parse(JSON.stringify(d.collections)) }), mswB = b => Uint8Array.from(b);
const mswIn = e => mseSay('entrada', { id: mswId(e.device || e.target), r: e.reportId, b: new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice() });
const mswClose = async d => { d.removeEventListener('inputreport', mswIn); if (d.opened) await d.close(); };
for (const t of ['connect', 'disconnect']) if (navigator.hid) navigator.hid.addEventListener(t, e => mseSay('pluga', { t, d: mswInfo(e.device) }));
// o que o quadro pode pedir. Nada além disto
const MSEP = {
  webList: async () => (MSW.web() ? (await MSW.web().getDevices()).map(mswInfo) : []), webOpen: async i => { const d = mswDev(i); if (!d.opened) await d.open(); d.removeEventListener('inputreport', mswIn); d.addEventListener('inputreport', mswIn); }, webClose: i => mswClose(mswDev(i)),
  webSend: (i, r, b) => mswDev(i).sendReport(r, mswB(b)), webFeat: (i, r, b) => mswDev(i).sendFeatureReport(r, mswB(b)), webGet: async (i, r) => { const v = await mswDev(i).receiveFeatureReport(r); return new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice(); },
  hidList: () => (MSE.api || api).hidList(), hidOpen: async id => { const r = await (MSE.api || api).hidOpen(id); if (r && r.ok) MSE.ids.add(id); return r; }, hidClose: id => { MSE.ids.delete(id); return (MSE.api || api).hidClose(id); }, hidSet: (id, n, b) => (MSE.api || api).hidSet(id, n, b), hidGet: (id, n) => (MSE.api || api).hidGet(id, n),
  progs: () => (MSE.api || api).mouseProgs(), abrir: async u => { u = String(u); if (u.startsWith('https://github.com/') || u === 'ms-settings:mousetouchpad') return (MSE.api || api).mouseAbrir(u); let h; try { h = new URL(u); } catch { return; } if (h.protocol !== 'https:') return; if (await modal({ title: 'Abrir no navegador?', html: `<p>${tf('Este link leva para {0}, fora do programa.', `<b>${esc(h.hostname)}</b>`)}</p>`, ok: 'Abrir' })) (MSE.api || api).mouseAbrir(h.href); }, sens: () => { go('sens'); }, historico: n => api.actAdd('hw', tf('Mudou o mouse {0}', String(n).slice(0, 80))), copiar: x => api.copy(String(x).slice(0, 200000)),
};
const mseVars = () => { const c = getComputedStyle(document.documentElement), v = {}; for (const k of ['bg', 'card', 'line', 'tx', 'mu', 'ac', 'ac2', 'ac3', 'acrgb', 'ac2rgb', 'onac', 'ok', 'hov', 'alt', 'sw', 'inset', 'elev', 'shadow']) v['--' + k] = c.getPropertyValue('--' + k).trim(); return { v, modo: document.documentElement.dataset.mode || 'dark', calmo: calm0() }; };
const mseSay = (mz, d = {}) => { if (MSE.f && MSE.f.contentWindow) MSE.f.contentWindow.postMessage({ mz, ...d }, '*'); };
window.addEventListener('message', async e => {
  if (!MSE.f || e.source !== MSE.f.contentWindow || !e.data || typeof e.data !== 'object') return; const d = e.data, w = e.source;
  if (d.mz === 'pronto') return mseSay('cfg', { ...mseVars(), idioma: S.lang || 'pt' });
  if (d.mz === 'pend') { MSE.n = d.n | 0; return; } if (d.mz === 'vivo') { MSE.vivo = 1; return; }
  if (d.mz !== 'p') return; const f = Object.hasOwn(MSEP, d.f) ? MSEP[d.f] : null; let ok = false, v; try { if (!f) throw new Error('pedido desconhecido'); v = await f(...(Array.isArray(d.a) ? d.a : [])); ok = true; } catch (x) { v = { n: x.name, m: x.message }; } try { w.postMessage({ mz: 'r', id: d.id, ok, v }, '*'); } catch { /* o quadro já foi embora */ }
});
function mseOpen() { clearTimeout(MSE.t); if (MSE.f) { mseSay('tema', mseVars()); return; } const f = document.createElement('iframe'); f.id = 'msef'; f.title = 'Mouse'; f.src = 'mouse/index.html' + (MSE.q || ''); MSE.vivo = 0; MSE.f = f; MSE.n = 0; $('#main').append(f); }
// tirar o quadro solta o mouse na hora: sem a aba na tela, o programa não fala com ele
function mseShut() { clearTimeout(MSE.t); if (!MSE.f) return; MSE.f.remove(); MSE.f = null; MSE.n = 0; for (const id of MSE.ids) (MSE.api || api).hidClose(id); MSE.ids.clear(); for (const d of MSW.m.values()) if (d.opened) mswClose(d).catch(() => {}); }
const mseSync = () => {
  const on = page === 'mouse' && !document.hidden; $('#main').classList.toggle('mse', page === 'mouse'); if (on) mseOpen(); if (MSE.f) MSE.f.hidden = page !== 'mouse';
  clearTimeout(MSE.t); if (!on && MSE.f) MSE.t = setTimeout(mseShut, MSE.n ? 120000 : 1200); // mudanças ainda não gravadas: espera um pouco antes de esquecer
};
PG.mouse = () => '';
document.addEventListener('visibilitychange', mseSync);
document.addEventListener('click', e => { if (e.target.closest('#cflic')) api.open('https://github.com/lucasschwerz/luquinhas-boost'); });
MENU[0][1].push(['mouse', 'Mouse', 'mouse']);
ORD.splice(ORD.indexOf('sens') + 1, 0, 'mouse');
PLACES.push(['mouse', 'mouse', 'Mouse', 'mouse dpi polling rate hz taxa lod motion sync debounce bateria botoes macro rgb luz logitech razer endgame openmouse sem fio com fio', () => go('mouse')]);
const _go10 = go; go = function (p) { const r = _go10(p); mseSync(); return r; };
const _th10 = applyTheme; applyTheme = function (t) { const r = _th10(t); mseSay('tema', mseVars()); return r; };
