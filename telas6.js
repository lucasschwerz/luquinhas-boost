// telas6.js - 1.4.6: opções de inicialização do CS2, lista de miras do GitHub com favoritas, taxa do monitor e backup em um arquivo

// ---------- opções de inicialização do CS2 ----------
const cfgWord = () => cname() || ({ en: 'yourcfg', es: 'tucfg' })[S.lang] || 'nomedacfg';
const launch = () => loLine(S.lo, cfgWord());
const launchHtml = () => { const l = launch(); return l ? '<span class="lcl">' + esc(l).replace(/(\+exec .*)$/, '<span class="hl">$1</span>') + '</span>' : `<span class="mu">${tr('Nenhuma opção ligada.')}</span>`; };
const loCount = () => tf('{0} de {1} ligadas', LOPT.filter(m => loOn(S.lo, m)).length, LOPT.length);
const loCell = m => { const on = loOn(S.lo, m); return `<div class="lop ${on ? 'on' : ''}" data-lop="${m.id}"><div class="lot"><code>${esc(m.id === 'exec' ? '+exec ' + cfgWord() : m.c)}</code>${swi(on, `data-lo="${m.id}" aria-label="${esc(tr(m.n))}"`)}</div><div class="lon"><b>${m.n}</b>${m.y ? tg('Cuidado', 'y', 'warn') : ''}</div><p>${m.d}</p>${m.w ? `<p class="low"><b>Atenção</b>: <span>${m.w}</span></p>` : ''}</div>`; };
launchBox = () => `<div class="card cs2c lob st"><div class="cs2h"><span class="mi2">${ico('play')}</span><h3>Opções de inicialização</h3><span class="mct" id="loct">${loCount()}</span><button class="btn alt sm" id="lodef">Voltar ao padrão</button></div>
<p class="sub1">Ligue só o que quiser. O comando embaixo muda na hora, e o botão copia apenas o que está ligado.</p>
<h4 class="loh">Funcionam no CS2</h4><div class="log">${LOPT.filter(m => !m.old).map(loCell).join('')}</div>
<h4 class="loh">Herança do CS:GO, sem efeito comprovado no CS2</h4><div class="log">${LOPT.filter(m => m.old).map(loCell).join('')}</div>
<div class="lof"><div class="fld"><label for="lcfg">Nome da cfg, usado no +exec</label><input id="lcfg" class="inp" maxlength="30" placeholder="ex: minhacfg" value="${esc(S.cfgName)}"><span class="mu">.cfg</span></div><div class="loc"><small>O que será copiado</small><code class="cd" id="cmd">${launchHtml()}</code></div><button class="btn" data-copy="launch" id="locp" ${launch() ? '' : 'disabled'}>${ico('copy')}Copiar</button></div>
<div class="lop1"><span class="sub1">Na Steam, cole em Propriedades → Geral → Opções de inicialização, no lugar do que estiver lá.</span><button class="btn alt sm" id="lost">Copiar e abrir na Steam</button></div></div>`;
launchSync = () => { const m = $('#cmd'), c = $('#loct'), b = $('#locp'); if (m) m.innerHTML = launchHtml(); if (c) c.textContent = loCount(); if (b) b.disabled = !launch(); document.querySelectorAll('[data-lop]').forEach(e => { const o = LOPT.find(x => x.id === e.dataset.lop), on = loOn(S.lo, o), s = e.querySelector('.sw'); e.classList.toggle('on', on); s.classList.toggle('on', on); s.setAttribute('aria-checked', on); if (o.id === 'exec') e.querySelector('code').textContent = '+exec ' + cfgWord(); }); };

// ---------- lista de miras ----------
function mirasSet(r) { // chega ao abrir o programa e quando o GitHub traz uma lista nova
  if (!setPro(r)) return false;
  document.querySelectorAll('[data-mbx]').forEach(b => { const g = b.dataset.mbx, e = b.querySelector('.mgr'), y = e.scrollTop; mDraw(b, true); e.scrollTop = y; const c = b.querySelector('.mct'); if (c) c.textContent = tf('{0} jogadores', PRO[g].length); const d = b.querySelector('.mdt'); if (d) d.textContent = tf('Lista de {0}.', PRO.date); }); return true;
}

// ---------- monitor ----------
const monN = m => m.n ? esc(m.n) : tf('Tela {0}', m.i), monLow = () => ((S.mon && S.mon.list) || []).filter(m => m.low);
const _warn6 = renderWarn; renderWarn = function () {
  _warn6(); const l = monLow().filter(m => !m.skip), e = $('#warn'); if (!e || !l.length || page !== 'home' || (S.mon && S.mon.pend)) return; const m = l[0]; // só no Início: nas outras telas, o aviso repetido atrapalha
  e.insertAdjacentHTML('beforeend', `<div class="warn wat"><span class="bwi">${ico('mon')}</span><span class="wtx"><b>${tf('O monitor {0} está em {1} Hz, mas aceita {2} Hz', monN(m), m.cur, m.max)}</b><small>Em uma taxa menor o jogo parece menos liso, mesmo com FPS alto.</small></span><button class="lnk" data-monx="${esc(m.dev)}">Deixar assim</button><button class="btn" data-monh="${m.max}" data-mond="${esc(m.dev)}">${tf('Usar {0} Hz', m.max)}</button></div>`); i18n(e);
};
const monPg = () => {
  const l = S.mon && S.mon.list; if (!l) return '<div class="card hwn2 st"><span class="ptile">' + ico('mon') + '</span><b>Lendo os monitores...</b></div>'; if (!l.length) return '<div class="card hwn2 st"><span class="ptile">' + ico('mon') + '</span><b>O Windows não informou os monitores.</b></div>';
  return `<div class="${l.length > 1 ? 'g2' : ''}">${l.map(m => `<div class="card bl pn st mnc"><div class="pnh"><span class="ptile">${ico('mon')}</span><div><h3>${monN(m)}</h3><p class="sub1">${m.w} × ${m.h}${m.main ? ` · ${tr('Tela principal')}` : ''}</p></div>${tg(m.low ? 'Abaixo do máximo' : 'No máximo', m.low ? 'y' : 'g', m.low ? 'warn' : 'check')}</div><div class="mhz"><b>${m.cur}<small>Hz</small></b><span class="sub1">${m.low ? tf('Este monitor aceita {0} Hz nesta resolução.', m.max) : 'É a maior taxa que o Windows oferece nesta resolução.'}</span></div>${m.rates.length > 1 ? `<div class="mrt"><small>Taxas nesta resolução</small><div>${m.rates.slice().reverse().map(r => `<button class="chip ${r === m.cur ? 'on' : ''}" data-monh="${r}" data-mond="${esc(m.dev)}" ${r === m.cur ? 'disabled' : ''}>${r} Hz</button>`).join('')}</div></div>` : ''}${m.low ? `<button class="btn" data-monh="${m.max}" data-mond="${esc(m.dev)}">${tf('Usar {0} Hz', m.max)}</button>` : ''}</div>`).join('')}</div>
<div class="card sgr st mtop"><h3 class="gh">Seu monitor tem mais Hz do que aparece aqui?</h3>${[['Confira o cabo', 'Use DisplayPort ou o HDMI que veio com o monitor. Cabo antigo segura a taxa em 60 Hz.'], ['Confira onde o cabo está ligado', 'Ele precisa ir na placa de vídeo, não na placa-mãe.'], ['Confira o menu do próprio monitor', 'Alguns vêm com a taxa alta desligada, com nomes como Overclock ou DisplayPort 1.4.']].map(([t, d]) => `<div class="gtp"><span class="gdt">${ico('check')}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</div>`;
};
const monDraw = () => { renderWarn(); if (page === 'hw' && S.hwt === 'mon') { const e = $('#hwx'); if (e) calm(() => { e.innerHTML = monPg(); i18n(e); }); } };
const monLoad = fresh => api.monList(!!fresh).then(r => { S.mon = r; monDraw(); return r; }).catch(() => {});
let monM = null, monT = null; const monClose = () => { clearInterval(monT); if (monM) monM.close(); monM = null; };
function monAsk(r) { // se a imagem sumir, basta não clicar: quem volta é o processo principal, não esta janela
  monClose(); let n = r.pend.left; const p = r.pend; monM = ovl(`<h3>${tf('Manter em {0} Hz?', p.to)}</h3><p>Se a imagem sumiu ou ficou estranha, não faça nada. A taxa anterior volta sozinha.</p><p class="mcd"><b id="mcd">${n}</b> <span>segundos para voltar</span></p>`, [{ t: 'Voltar agora', cls: 'alt', f: async () => { monClose(); const x = await api.monBack(); S.mon = x; monDraw(); } }, { t: 'Manter', f: async () => { monClose(); const x = await api.monKeep(); S.mon = x; monDraw(); toast(x.ok === false ? x.err : tf('Monitor em {0} Hz', p.to), x.ok === false ? 'err' : ''); } }]);
  monT = setInterval(() => { n = Math.max(0, n - 1); const e = $('#mcd'); if (e) e.textContent = n; if (!n) clearInterval(monT); }, 1000);
}
async function monGo(b) { const dev = b.dataset.mond, hz = +b.dataset.monh; await busy(b, async () => { const r = await api.monSet(dev, hz); if (!r || r.ok === false) { if (r && r.list) S.mon = r; toast((r && r.err) || 'O Windows não aceitou essa taxa. Nada foi mudado.', 'err'); return; } S.mon = r; if (r.pend) monAsk(r); }); monDraw(); }
HWT.splice(1, 0, ['mon', 'Monitor', 'mon', '96,165,250']);
const _hwX6 = hwX; hwX = k => k === 'mon' ? monPg() : _hwX6(k);

// ---------- backup em um arquivo ----------
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch { return d; } };
backupRows = () => srow('Salvar backup', 'Um arquivo com os ajustes ligados, presets, cores, miras favoritas, Modo Jogo com a lista de programas, guias marcados, comparações, conversor de sensibilidade e as suas teclas e sensibilidade do CS2. Guarde fora deste PC antes de formatar, ou mande para um amigo.', '<button class="btn sm" id="bksv">Salvar arquivo</button>') + srow('Usar um backup', 'Você escolhe o que trazer. Os ajustes do Windows aparecem em uma lista, com os avisos, antes de ligar qualquer um.', '<button class="btn alt sm" id="bkop">Abrir arquivo</button>');
async function bkSave() { savePrefs(); const r = await api.bkSave({ prefs: lsGet('lb', {}), mira: lsGet('lbMira', {}), cols: myCols(), presets: lsGet('lbp', []), guides: lsGet('lbg', {}), cmp: lsGet('lbcmp', {}), sn: lsGet('lbsn', {}), calm: calm0() }); if (r.ok) toast(tf('Backup salvo: {0}', r.file)); else if (!r.cancel) toast(r.err, 'err'); }
async function bkOpen() {
  const r = await api.bkOpen(); if (r.cancel) return; if (!r.ok) return toast(r.err, 'err'); const d = r.data, red = d.tweaks.filter(i => (byId(i) || {}).lv === 'r'), tw = d.tweaks.filter(i => !red.includes(i)), nf = d.mira ? d.mira.fav.cs2.length + d.mira.fav.val.length : 0;
  const G = [d.look && ['look', 'Nome, idioma e cores', [d.look.nick, (LANGS.find(l => l[0] === d.look.lang) || [])[1], tr(d.look.theme.mode === 'light' ? 'Tema claro' : 'Tema escuro')].filter(Boolean).map(esc).join(', ')], d.cs2 && ['cs2', 'Config do CS2', 'Nome da cfg, sensibilidade, teclas e opções de inicialização. Depois é só clicar em Instalar na aba CS2.'], d.mira && ['mira', 'Miras', !nf ? 'A mira escolhida' : nf === 1 ? 'A mira escolhida e 1 favorita' : tf('A mira escolhida e {0} favoritas', nf)], d.presets.length && ['presets', 'Meus presets', d.presets.map(p => esc(p.n)).join(', ')], d.game && ['game', 'Modo Jogo e limpeza automática', (d.game.close && d.game.close.length ? `<span>${tr('Fecha ao jogar:')}</span> ${esc(d.game.close.map(x => x.n).join(', '))}. ` : '') + '<span>A Lixeira automática não vem junto. Ela precisa ser autorizada em cada PC.</span>'], (d.guides || d.cmp || d.sn) && ['guides', 'Guias, comparações e sensibilidade', 'O que você já marcou nos guias dos jogos, os testes do "Antes e depois" e o conversor de sensibilidade.'], tw.length && ['tweaks', 'Ajustes do Windows', tw.length === 1 ? '1 ajuste. Você confere antes de ligar.' : tf('{0} ajustes. Você confere a lista antes de ligar.', tw.length)]].filter(Boolean);
  const pick = await modal({ title: 'O que trazer do backup?', html: `<p>${r.at ? `<span>${tf('Salvo em {0}.', new Date(r.at).toLocaleString(LOC(), { dateStyle: 'short', timeStyle: 'short' }))}</span> ` : ''}<span>O que você marcar substitui o que está no programa hoje. Os presets são somados aos seus.</span></p><div>${G.map(([k, t, s]) => `<label class="rkp"><input type="checkbox" data-bk="${k}" checked><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div>${red.length ? `<p style="margin-top:14px"><b>Não entram</b></p><ul>${red.map(i => `<li><span>${esc(byId(i).n)}</span><small>É arriscado. Ligue na aba dele, se quiser mesmo.</small></li>`).join('')}</ul>` : ''}`, ok: 'Trazer', get: m => { const l = [...m.querySelectorAll('[data-bk]:checked')].map(x => x.dataset.bk); return l.length ? l : (toast('Marque ao menos um item.', 'err'), null); } });
  if (!pick) return; const has = k => pick.includes(k);
  if (has('look')) { S.nick = d.look.nick; S.lang = d.look.lang; S.theme = d.look.theme; setCols(d.look.cols); setCalm(d.look.calm); api.cfgSet({ lang: S.lang }); }
  if (has('cs2')) { const c = d.cs2; S.cfgName = c.cfgName; if (c.sens) S.sens = c.sens; S.binds = { ...DEF_B, ...c.binds }; S.tName = c.tName || 'treino'; S.tbinds = { ...DEF_T, ...c.tbinds }; S.opts = { ...DEF_O, ...c.opts }; S.lo = c.lo; }
  if (has('mira')) { if (d.mira.cs2) S.mira = d.mira.cs2; mSave({ ...(d.mira.val ? { val: d.mira.val } : {}), fav: d.mira.fav }); }
  if (has('presets')) { const n = new Set(d.presets.map(p => p.n)); setP(lsGet('lbp', []).filter(p => p && !n.has(p.n)).concat(d.presets)); }
  if (has('game')) { const g = await api.bkGame(); if (g.ok && g.auto) S.auto = await api.autoSet(g.auto); if (g.ok) S.gm = await api.gameGet(); }
  if (has('guides')) { if (d.guides) lsSet('lbg', d.guides); if (d.cmp) lsSet('lbcmp', d.cmp); if (d.sn) lsSet('lbsn', d.sn); }
  if (has('tweaks') && d.nv) await api.bkNv();
  savePrefs(); applyTheme(S.theme); syncBar(); renderNav(); renderLang(); renderWarn(); go('cfg');
  if (has('tweaks')) await reviewApply($('#bkop'), tr('Ajustes do backup'), tw); if (pick.some(k => k !== 'tweaks')) toast('Backup aplicado');
}

// ---------- ligação com o resto ----------
const _ui6 = ui2Init; ui2Init = async function () {
  setPro(S.miras); api.onMiras(mirasSet);
  api.onMon(r => { const had = monM; S.mon = r; if (r.back) { monClose(); if (r.back === 'time' && had) toast('A taxa anterior do monitor voltou.'); } monDraw(); }); setTimeout(() => monLoad(), 2500);
  return _ui6();
};
const _go6 = go; go = function (p) { const r = _go6(p); if (p === 'hw' && S.hwt === 'mon' && !S.mon) monLoad(); if (p === 'cs2' || p === 'val') api.mirasSync(false).catch(() => {}); return r; };
document.addEventListener('click', async e => {
  const c = s => e.target.closest(s); let el; const b = c('[data-mbx]');
  if (el = c('[data-lo]')) { const m = LOPT.find(x => x.id === el.dataset.lo); S.lo = { ...S.lo, [m.id]: !loOn(S.lo, m) }; savePrefs(); return launchSync(); }
  if (c('#lodef')) { S.lo = {}; savePrefs(); return launchSync(); }
  if (c('#lost')) { if (!launch()) return toast('Ligue ao menos uma opção.', 'err'); await api.copy(launch()); api.steam('props'); return toast('Copiado! Cole na janela que a Steam abrir.'); }
  if (b && (el = c('[data-mfav]'))) { favSet(b.dataset.mbx, el.dataset.mfav); return mDraw(b, true); }
  if (b && c('[data-mfo]')) { S.mfo = { ...S.mfo, [b.dataset.mbx]: !(S.mfo || {})[b.dataset.mbx] }; mDraw(b, true); b.querySelector('.mgr').scrollTop = 0; return; }
  if (b && (el = c('[data-mup]'))) return busy(el, async () => { const r = await api.mirasSync(true); toast(!r.ok ? r.err : r.same ? 'A lista já é a mais nova.' : 'Lista de miras atualizada!', r.ok ? '' : 'err'); });
  if (el = c('[data-monh]')) return monGo(el);
  if (el = c('[data-monx]')) { S.mon = await api.monSkip(el.dataset.monx); renderWarn(); return toast('Certo, não aviso mais sobre este monitor'); }
  if (el = c('#bksv')) return busy(el, bkSave);
  if (el = c('#bkop')) return bkOpen();
});
