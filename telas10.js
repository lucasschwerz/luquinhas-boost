// telas10.js - 1.5.0: aba Mouse. Lê o mouse, mostra só o que ele aceita, grava com confirmação e confere. A conversa com o aparelho fica em mouse.js
const MSE = { st: '', list: [], other: [], v: null, w: null, orig: null, err: null, res: null, progs: [], gen: 0, sig: '', on: false, m: null, t: 0, all: false, q: '' };
const mzApi = () => MSE.api || api, mzHid = () => MSE.hid || navigator.hid;
const MSEC = { wd: ['Com fio', 'usb'], wl: ['Sem fio', 'wifi'], bt: ['Bluetooth', 'bt'] }, MSEL = { Low: 'Baixo', Medium: 'Médio', High: 'Alto' };
const MSET = { motionSync: ['Motion Sync', 'Junta a leitura do sensor com o envio ao PC. O movimento fica mais regular, com um atraso bem pequeno.'], angleSnapping: ['Correção de linha reta', 'O mouse endireita o seu movimento sozinho (angle snapping). Em jogo de tiro, deixe desligado: ele mexe na sua mira.'], rippleControl: ['Suavização do sensor', 'Alisa o tremor em DPI alto (ripple control), mas acrescenta atraso. Em jogo de tiro, deixe desligado.'] };
const mzHz = h => h >= 2000 ? 'O mouse avisa o PC mais vezes e pede mais do processador. Se o FPS cair ou o jogo engasgar, volte para 1000 Hz.' : h === 1000 ? 'Quantas vezes por segundo o mouse avisa o PC. 1000 Hz funciona bem em qualquer PC.' : 'O mouse avisa o PC menos vezes, e o movimento fica menos suave. Para jogar, 1000 Hz é melhor.';
const mzSec = s => s === 0 ? tr('Nunca') : s < 60 ? s + ' s' : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : s / 60 + ' min', mzMm = n => snT(String(Math.round(n * 100) / 100)) + ' mm';
const mzDirty = () => MSE.v && MSE.v.ready && MSE.w ? MOUSE.diff(MOUSE.pick(MSE.v), MSE.w) : [];
const mzKey = () => { const g = MSE.m && MSE.m.g; return g ? `${g.vid}:${g.pid}:${MSE.v.name}` : ''; };

// a biblioteca é grande (2 MB): só entra na memória quando a aba abre
const mzLib = () => MSE.lib = MSE.lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'mouse-lib.js'; s.onload = () => typeof OMLib === 'object' ? ok(OMLib) : no(new Error('lib')); s.onerror = () => no(new Error('lib')); document.head.append(s); }).catch(e => { MSE.lib = null; throw e; });
// com um mouse aberto que não é Razer, não precisa perguntar ao Windows a lista inteira de aparelhos a cada volta
const mzSig = async lite => { const [w, n] = await Promise.all([mzHid() ? mzHid().getDevices().catch(() => []) : [], lite ? null : mzApi().hidList().catch(() => null)]); if (!lite) MSE.nsig = [((n && n.razer) || []).map(d => d.id).sort(), ((n && n.mice) || []).map(d => d.vid + ':' + d.pid).sort()]; return JSON.stringify([w.map(d => `${d.vendorId}:${d.productId}:${d.productName}`).sort(), MSE.nsig]); };

// ---------- procurar, abrir e soltar ----------
async function mzStart(key) {
  const g = ++MSE.gen, old = MSE.keep; MSE.on = true; clearTimeout(MSE.t); MSE.st = 'scan'; MSE.err = null; MSE.v = null; mzR();
  try {
    const lib = await mzLib(); if (g !== MSE.gen) return;
    if (!MSE.m) { MSE.m = MOUSE.make({ lib, hid: mzHid(), api: mzApi(), log: x => { MSE.log = [...(MSE.log || []), x].slice(-30); } }); if (mzHid()) for (const e of ['connect', 'disconnect']) mzHid().addEventListener(e, () => { MSE.plug = 1; if (MSE.on) mzTick(400); }); }
    MSE.sig = await mzSig(); const r = await MSE.m.scan(); if (g !== MSE.gen) return; MSE.list = r.list; MSE.other = r.other; MSE.plug = 0;
    const last = key || (MSE.list.length === 1 ? MSE.list[0].key : key === null ? '' : ls('lbmk', '')), x = MSE.list.find(y => y.key === last);
    if (x) await mzOpen(x, g, old); else { MSE.m.close().catch(() => {}); MSE.st = MSE.list.length ? 'pick' : 'none'; mzR(); }
  } catch { if (g === MSE.gen) { MSE.st = 'lib'; mzR(); } }
  if (g === MSE.gen) mzTick();
}
async function mzOpen(x, g, keep) {
  MSE.cur = x; MSE.st = 'open'; mzR();
  try {
    const v = await MSE.m.open(x); if (g !== MSE.gen) return; lsSet('lbmk', x.key); mzSet(v, keep && keep.key === x.key ? keep.w : null);
    mzApi().mouseProgs().then(p => { if (g !== MSE.gen || !Array.isArray(p)) return; MSE.progs = p.filter(y => y.brand === '*' || y.brand === v.brand); if (MSE.progs.length) mzR(); }).catch(() => {});
  } catch (e) { if (g !== MSE.gen) return; MSE.err = e; MSE.st = 'err'; mzApi().mouseProgs().then(p => { if (g !== MSE.gen || !Array.isArray(p)) return; MSE.progs = p.filter(y => y.brand === '*' || y.brand === x.brand); if (MSE.progs.length) mzR(); }).catch(() => {}); mzR(); }
}
// guarda como o mouse estava na primeira vez que o programa leu, para dar para voltar
function mzSet(v, edit) {
  MSE.v = v; if (v.ready && !v.known) { const x = ls('lbms', {})[mzKey()]; if (x) MOUSE.put(v, x); } MSE.st = 'ok'; MSE.keep = null; MSE.w = v.ready ? { ...MOUSE.pick(v) } : null; MSE.orig = null;
  if (v.ready && v.known) { const o = ls('lbmo', {}), k = mzKey(); if (!o[k]) { o[k] = { at: Date.now(), w: MOUSE.pick(v) }; lsSet('lbmo', o); } MSE.orig = o[k]; }
  if (edit && v.ready) MSE.w = MOUSE.fit(v, { ...MSE.w, ...edit }); mzR();
}
function mzStop() {
  if (!MSE.on) return; MSE.on = false; MSE.gen++; clearTimeout(MSE.t); const d = mzDirty(); MSE.keep = d.length && MSE.cur ? { key: MSE.cur.key, w: Object.fromEntries(d.map(k => [k, MSE.w[k]])) } : MSE.keep;
  MSE.v = null; MSE.st = ''; if (MSE.m) MSE.m.close().catch(() => {});
}
// de tempos em tempos vê se um mouse foi ligado ou tirado. Só com a aba na tela
function mzTick(ms = 4000) {
  clearTimeout(MSE.t); if (!MSE.on) return; const g = MSE.gen;
  MSE.t = setTimeout(async () => {
    if (g !== MSE.gen || !MSE.on) return; if (MSE.st === 'save' || MSE.st === 'scan' || MSE.st === 'open') return mzTick();
    const s = await mzSig(MSE.st === 'ok' && MSE.cur && !MSE.cur.nat).catch(() => MSE.sig); if (g !== MSE.gen) return;
    if (s !== MSE.sig || MSE.plug) { const d = mzDirty(); if (d.length && MSE.cur) MSE.keep = { key: MSE.cur.key, w: Object.fromEntries(d.map(k => [k, MSE.w[k]])) }; return mzStart(MSE.st === 'ok' && MSE.cur ? MSE.cur.key : MSE.st === 'pick' ? null : undefined); }
    if (MSE.st === 'ok' && MSE.v && MSE.v.asleep) { try { const v = await MSE.m.again(); if (g === MSE.gen && !v.asleep) mzSet(v); } catch {} if (g !== MSE.gen) return; }
    mzTick();
  }, ms);
}
const mzSync = () => { const on = page === 'mouse' && !document.hidden; if (on && !MSE.on) mzStart(); else if (!on && MSE.on) mzStop(); };

// ---------- desenho ----------
const mzWait = (t, d) => `<div class="card bl dtr st"><div class="orb"><i></i><i></i><i></i><span class="oc">${ico('mouse')}</span></div><h3>${t}</h3><p class="sub1">${d}</p></div>`;
const mzProg = () => MSE.progs.length ? `<div class="warn st">${tf('O {0} está aberto. Ele pode atrapalhar a leitura ou trocar os valores de volta. Feche antes de mudar algo aqui.', MSE.progs.map(p => p.name).join(', '))}</div>` : '';
const mzBad = (t, d, b) => `<div class="card bl dtr st"><div class="orb"><i></i><i></i><i></i><span class="oc">${ico('mouse')}</span></div><h3>${t}</h3><p class="sub1">${d}</p>${b ? `<div class="acts mzc">${b}</div>` : ''}</div>`;
const mzAgain = (t = 'Procurar de novo') => `<button class="btn" id="mzre">${t}</button>`, mzMany = () => MSE.list.length > 1 ? '<button class="btn alt" id="mzls">Trocar de mouse</button>' : '';
function mzHero(v) {
  const b = v.bat, back = MSE.orig && v.ready && MOUSE.diff(MOUSE.pick(v), MOUSE.fit(v, MSE.orig.w)).length, c = MSEC[v.conn];
  return `<div class="bhero hx1 st"><div class="bhx"><span class="bkick"><i></i>${esc(v.brand || 'Mouse')}</span><h2 data-nt>${esc(v.name || v.brand || 'Mouse')}</h2><p>${!v.ready ? 'O programa reconheceu o mouse, mas ainda não consegue mudar nada nele.' : !v.known ? 'Este mouse aceita mudanças, mas não informa os valores que usa. Os que aparecem aqui são o padrão de fábrica ou os últimos enviados pelo programa.' : v.keep === 'temp' ? 'Este modelo não guarda estas mudanças. Elas valem até ele desligar ou ser desconectado.' : 'As mudanças ficam gravadas no mouse e valem em qualquer PC.'}</p>
<div class="meta">${c ? tg(c[0], '', c[1]) : ''}${b ? tg(b.ch ? tf('Bateria {0}%, carregando', b.p) : tf('Bateria {0}%', b.p), b.p <= 15 && !b.ch ? 'r' : b.p <= 30 && !b.ch ? 'y' : 'g', 'batt') : ''}${v.ready ? v.tested ? tg('Modelo confirmado', 'g', 'check') : tg('Experimental', 'y', 'info') : ''}</div>
<div class="acts"><button class="btn alt" id="mzrd">Ler de novo</button>${back ? '<button class="btn alt" id="mzor">Voltar ao original</button>' : ''}${mzMany()}</div></div><div class="orb"><i></i><i></i><i></i><span class="oc">${ico('mouse')}</span></div></div>`;
}
const mzRow = (t, d, ctl, cls = '') => `<div class="srw ${cls}"><div><b>${t}</b><small>${d}</small></div><div class="src">${ctl}</div></div>`;
const mzSeg = (l, cur, attr, name) => `<div class="seg mini mzs" role="group" aria-label="${esc(tr(name))}">${l.map(([v, n]) => `<button class="sg ${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" ${attr}="${v}">${n}</button>`).join('')}</div>`;
function mzDpi(v, w) {
  const d = v.dpi; if (!d) return ''; const rng = tf('De {0} a {1}', d.min, d.max);
  if (d.mode === 'one') return `<div class="card st mtop mzd"><div class="mzh"><div><b>DPI</b><small>${rng}</small></div></div><div class="mzl"><label class="mzn on"><span>${d.y ? 'DPI (horizontal e vertical)' : 'DPI em uso'}</span><input class="inp big" inputmode="numeric" maxlength="5" data-mzd="0" value="${w.dpi}"></label></div></div>`;
  const add = d.count > w.st.length, del = d.count && w.st.length > 1;
  return `<div class="card st mtop mzd"><div class="mzh"><div><b>DPI</b><small>${d.pick ? tf('{0}. O botão de DPI do mouse passa por estes níveis.', rng) : tf('{0}. Escolha o nível no botão do próprio mouse.', rng)}</small></div>${add ? '<button class="btn alt sm" id="mzad">Adicionar nível</button>' : ''}</div><div class="mzl">${w.st.map((x, i) => `<div class="mzn ${w.act === i ? 'on' : ''}"><div class="mzt"><span>${tf('Nível {0}', i + 1)}</span>${del ? `<button class="ib" data-mzx="${i}" title="Remover nível" aria-label="${esc(tf('Remover o nível {0}', i + 1))}">${ico('close')}</button>` : ''}</div><input class="inp big" inputmode="numeric" maxlength="5" data-mzd="${i}" aria-label="${esc(tf('DPI do nível {0}', i + 1))}" value="${x}">${d.pick ? w.act === i ? `<em>${ico('check')}<span>Em uso</span></em>` : `<button class="lnk" data-mza="${i}">Usar este</button>` : ''}</div>`).join('')}</div></div>`;
}
function mzPage(v, w) {
  const with0 = (l, c) => l.includes(c) || c == null ? l : [...l, c].sort((a, b) => a - b), A = [], B = [];
  if (v.hz) A.push(mzRow('Polling rate', v.hz.ro ? tf('{0} Hz. Neste mouse ela só muda pelo próprio mouse.', v.hz.cur) : mzHz(w.hz), v.hz.ro ? '' : mzSeg(with0(v.hz.list, v.hz.cur).map(h => [h, h]), w.hz, 'data-mzh', 'Polling rate'), 'mzp'));
  if (v.deb) A.push(mzRow('Filtro do clique', 'Tempo que o mouse espera para confirmar o clique (debounce). Menor responde antes, mas baixo demais pode dar clique duplo.', dd('mzb', w.deb, with0(v.deb.list, w.deb).map(x => [x, x + ' ms']), 'dlong')));
  if (v.slp) A.push(mzRow('Dormir sem uso', 'Quanto mais cedo ele dorme, mais dura a bateria.', dd('mzs', w.slp, with0(v.slp.list, w.slp).map(x => [x, mzSec(x)]), 'dlong')));
  const lt = 'Altura em que o mouse para de ler ao ser levantado. Baixo é o mais usado em jogo de tiro. Se o cursor falhar no seu mousepad, suba um nível.';
  if (v.lod) B.push(mzRow('LOD', v.lod.off ? 'Ligue a superfície de jogo no programa da marca para mudar a altura.' : lt, v.lod.off ? '' : mzSeg(v.lod.list.map(k => [k, MSEL[k]]), w.lod, 'data-mzo', 'LOD'), 'mzw'));
  if (v.lodN) B.push(mzRow('LOD', lt, `<label class="mzg"><input type="range" id="mzo" min="${v.lodN.min}" max="${v.lodN.max}" step="1" value="${w.lodN}" aria-label="LOD"><b>${mzMm(v.lodN.mm[w.lodN - v.lodN.min])}</b></label>`, 'mzw'));
  for (const k of Object.keys(v.tg || {})) B.push(mzRow(MSET[k][0], MSET[k][1], swi(w[k], `data-mzt="${k}" aria-label="${esc(tr(MSET[k][0]))}"`)));
  const col = (t, l) => l.length ? `<div class="card sgr st"><h3 class="gh">${t}</h3>${l.join('')}</div>` : '', c = [col('Resposta', A), col('Sensor', B)].filter(Boolean);
  return mzDpi(v, w) + (c.length ? `<div class="${c.length > 1 ? 'g2 mzk' : ''} mtop">${c.join('').replace(/srw mzp/, c.length > 1 || v.hz.list.length > 4 ? 'srw mzw' : 'srw')}</div>` : '') + (!v.dpi && !c.length ? `<div class="card st mtop"><p class="sub1">Este mouse foi reconhecido, mas não informou nada que dê para mudar por aqui.</p></div>` : '');
}
function mzBar() {
  const v = MSE.v, d = mzDirty(), all = v && v.ready && !v.known && Object.keys(MSE.w).length, sv = MSE.st === 'save'; if (!v || !v.ready || (!d.length && !all && !sv)) return '';
  return `<div class="mzb"><div><b>${sv ? 'Gravando no mouse...' : d.length ? d.length === 1 ? '1 mudança para gravar' : tf('{0} mudanças para gravar', d.length) : 'Enviar o que está na tela'}</b><small>${sv ? 'Não desligue nem desconecte o mouse.' : 'Nada muda no mouse até você confirmar.'}</small></div>${d.length && !sv ? '<button class="btn alt" id="mzno">Descartar</button>' : ''}<button class="btn ${sv ? 'ld' : ''}" id="mzgo" ${sv ? 'disabled' : ''}>${v.known ? 'Aplicar no mouse' : 'Enviar para o mouse'}</button></div>`;
}
const mzName = g => `<b data-nt>${esc(g.name)}</b>`;
function mzBody() {
  const v = MSE.v, st = MSE.st;
  if (st === 'lib') return mzBad('Não deu para abrir a parte do mouse', 'Feche e abra o programa. Se continuar, instale de novo a última versão.', mzAgain('Tentar de novo'));
  if (st === '' || st === 'scan') return mzWait('Procurando o seu mouse...', 'Com fio, com receptor USB ou por Bluetooth. Mexa nele para não dormir.');
  if (st === 'open') return mzWait(tf('Lendo {0}...', `<span data-nt>${esc(MSE.cur.name)}</span>`), 'Só leitura. Nada muda no mouse agora.');
  if (st === 'err') return mzBad(tf('{0} não abriu', `<span data-nt>${esc(MSE.cur.name)}</span>`), esc(MSE.err.message), mzAgain('Tentar de novo') + mzMany()) + mzProg();
  if (st === 'pick') return osec('mouse', 'ESCOLHA O MOUSE', MSE.list.length) + `<div class="cgl">${MSE.list.map((g, i) => `<button class="card cgm st" data-mzp="${i}"><span class="ptile">${ico(g.rec ? 'usb' : 'mouse')}</span><span class="cgt">${mzName(g)}<small>${g.rec ? 'Receptor sem fio' : g.nat ? MSEC[g.conn] ? MSEC[g.conn][0] : 'Mouse' : 'Mouse ou receptor'}</small></span>${ico('chev')}</button>`).join('')}</div>`;
  if (st === 'none') { const o = MSE.other.filter(x => x.name); return mzBad(o.length ? 'Este mouse ainda não dá para ajustar por aqui' : 'Nenhum mouse compatível encontrado', o.length ? tf('Encontrado: {0}. A biblioteca não conhece este modelo, então o programa não tenta mudar nada nele. Use o programa da marca.', `<b data-nt>${o.map(x => esc(x.name)).join(', ')}</b>`) : 'Confira se o cabo ou o receptor está bem encaixado e se o mouse está ligado. Mouse simples, sem programa da marca, não tem o que ajustar.', mzAgain()); }
  if (v.asleep) return mzHero(v) + `<div class="card st mtop"><p class="sub1">O receptor respondeu, mas o mouse não. Mexa nele ou ligue a chave embaixo: a leitura continua sozinha.</p></div>`;
  if (!v.ready) return mzHero(v) + `<div class="card st mtop"><p class="sub1">Os ajustes deste modelo ainda não estão liberados na biblioteca. Use o programa da marca por enquanto.</p></div>`;
  return mzProg() + mzHero(v) + `<div id="mzp" ${st === 'save' ? 'inert' : ''}>${mzPage(v, MSE.w)}</div>`;
}
function mzList() {
  if (typeof OMLib !== 'object') return ''; const q = flat(MSE.q).trim().split(/\s+/).filter(Boolean), by = new Map(), all = OMLib.MODELOS; let n = 0;
  for (const m of all) { const t = flat(m[0] + ' ' + m[1]); if (!q.every(x => t.includes(x))) continue; n++; by.has(m[0]) ? by.get(m[0]).push(m) : by.set(m[0], [m]); }
  return n ? [...by].sort((a, b) => a[0].localeCompare(b[0])).map(([b, l]) => `<div class="mzm"><b data-nt>${esc(b)}</b><p data-nt>${l.map(m => `<span class="${m[2] ? 'ok' : ''}">${m[2] ? ico('check') : ''}${esc(m[1])}</span>`).join('')}</p></div>`).join('') : `<p class="big">${tf('Nenhum modelo com "{0}".', esc(MSE.q))}</p>`;
}
const mzFoot = () => { const L0 = typeof OMLib === 'object' ? OMLib.MODELOS : null; return `<div class="mtop">${mBox()}</div>` + (L0 ? `<div class="mtop">${acc('mz:l', 'search', 'Mouses compatíveis', tf('{0} modelos', L0.length), `<div class="mzq"><input class="inp" id="mzq" placeholder="Buscar marca ou modelo..." value="${esc(MSE.q)}"><small>${ico('check')}${tf('{0} já foram confirmados em um mouse de verdade. Os outros aparecem como experimentais.', L0.filter(m => m[2]).length)}</small></div><div id="mzz">${mzList()}</div>`)}</div>` : '')
  + `<div class="card sgr st mtop"><h3 class="gh">Bom saber</h3>${[['save', 'Feche o programa da marca', 'G HUB, Synapse e outros podem gravar por cima assim que abrem. Use um ou outro, não os dois.'], ['ruler', 'Mudou o DPI? A mira muda junto', 'Para manter a mesma mira, ajuste a sensibilidade de cada jogo.', '<button class="btn alt sm" id="mzsn">Abrir Sensibilidade</button>'], ['heart', 'Feito com o OpenMouse', 'A conversa com o mouse usa a biblioteca livre do projeto OpenMouse, com licença AGPL-3.0. Este programa também é aberto.', '<button class="btn alt sm" id="mzgh">Ver o projeto</button>']].map(([ic, a, b, x]) => `<div class="gtp"><span class="gdt">${ico(ic)}</span><div><b>${a}</b><small>${b}</small></div>${x || ''}</div>`).join('')}</div>`; };
PG.mouse = () => head('mouse', 'Mouse', 'DPI, polling rate e LOD, sem o programa da marca') + `<div id="mzv">${mzBody()}</div><div id="mzf">${mzFoot()}</div><div id="mzbar">${mzBar()}</div>`;
function mzR() {
  if (page !== 'mouse' || !$('#mzv')) return; const a = document.activeElement, k = a && a.dataset ? ['mzd', 'mzh', 'mzo', 'mza', 'mzt', 'mzx'].find(x => a.dataset[x] != null) : null, val = k && a.dataset[k], lib = typeof OMLib === 'object';
  calm(() => { $('#mzv').innerHTML = mzBody(); i18n($('#mzv')); if (lib !== !!MSE.foot) { MSE.foot = lib; $('#mzf').innerHTML = mzFoot(); i18n($('#mzf')); } mzRb(); });
  if (k) { const e = document.querySelector(`#mzv [data-${k}="${val}"]`); if (e) e.focus({ preventScroll: true }); }
}
const mzRb = () => { const b = $('#mzbar'); if (b) { b.innerHTML = mzBar(); i18n(b); } };

// ---------- gravar ----------
const mzOnOff = b => tr(b ? 'Ligado' : 'Desligado');
function mzChanges(a, b, v) { // [o que muda, de, para]
  const l = [], n = (i, x) => l.push([tf('DPI do nível {0}', i + 1), ...x]);
  if (b.dpi !== a.dpi) l.push(['DPI', a.dpi, b.dpi]);
  if (b.st) for (let i = 0; i < Math.max(a.st.length, b.st.length); i++) { const x = a.st[i], y = b.st[i]; if (x === y) continue; n(i, [x == null ? tr('não existia') : x, y == null ? tr('removido') : y]); }
  if (b.act != null && b.act !== a.act) l.push([tr('Nível em uso'), a.act == null ? '—' : a.act + 1, b.act + 1]);
  if (b.hz !== a.hz) l.push(['Polling rate', a.hz + ' Hz', b.hz + ' Hz']);
  if (b.lod !== a.lod) l.push(['LOD', a.lod ? tr(MSEL[a.lod]) : '—', tr(MSEL[b.lod])]); if (b.lodN !== a.lodN) l.push(['LOD', mzMm(v.lodN.mm[a.lodN - v.lodN.min]), mzMm(v.lodN.mm[b.lodN - v.lodN.min])]);
  for (const k in MSET) if (b[k] !== undefined && b[k] !== a[k]) l.push([tr(MSET[k][0]), mzOnOff(a[k]), mzOnOff(b[k])]);
  if (b.deb !== a.deb) l.push([tr('Filtro do clique'), a.deb + ' ms', b.deb + ' ms']); if (b.slp !== a.slp) l.push([tr('Dormir sem uso'), mzSec(a.slp), mzSec(b.slp)]); return l;
}
const mzRisks = (a, b, v) => [!v.tested && 'Ninguém confirmou ainda este modelo com esta biblioteca. A chance de erro é maior. Se algo ficar estranho, use "Voltar ao original" ou restaure pelo programa da marca.',
  MOUSE.diff(a, { st: b.st, act: b.act, dpi: b.dpi }).length > 0 && 'Trocar o DPI muda a sua mira em todos os jogos.', b.hz !== a.hz && b.hz >= 2000 && 'Taxa acima de 1000 Hz pede mais do processador e pode tirar FPS em PC mais simples.', b.hz !== a.hz && b.hz >= 2000 && v.conn === 'wl' && 'Em mouse sem fio, a bateria também acaba mais rápido.', b.hz !== a.hz && 'O mouse pode sumir por um segundo ao trocar a taxa. É normal.',
  b.deb !== a.deb && b.deb < a.deb && b.deb <= 3 && 'Filtro do clique tão baixo pode dar clique duplo sozinho. Se acontecer, suba o valor.', b.angleSnapping === true && !a.angleSnapping && 'A correção de linha reta mexe na sua mira.', b.rippleControl === true && !a.rippleControl && 'A suavização do sensor acrescenta atraso.', v.keep === 'temp' && 'Este modelo não guarda a mudança: ela some quando o mouse desliga.', v.host && 'O mouse passa a usar a própria memória, e não o perfil do G HUB.'].filter(Boolean);
async function mzApply(w, title) {
  const v = MSE.v, a = MOUSE.pick(v), all = !v.known && !MOUSE.diff(a, w).length, l = mzChanges(a, w, v), r = mzRisks(a, w, v); if (!l.length && !all) return;
  const ok = await modal({ title: tr(title || (!v.known ? 'Enviar para o mouse?' : 'Gravar no mouse?')), html: (l.length ? `<div class="mzx">${l.map(([t, x, y]) => `<div><span>${esc(t)}</span><b data-nt>${esc(x)}</b>${ico('arrow')}<b data-nt class="to">${esc(y)}</b></div>`).join('')}</div>` : '') + (all ? '<p class="sub1 mzy">Vai tudo o que está na tela, porque este mouse não informa o que já usa.</p>' : '') + (r.length ? `<ul class="cpo mzy">${r.map(x => `<li>${x}</li>`).join('')}</ul>` : ''), ok: v.known ? 'Gravar' : 'Enviar' });
  if (!ok || MSE.v !== v || MSE.st !== 'ok') return; const g = MSE.gen; MSE.w = w; MSE.st = 'save'; mzR();
  try {
    const q = await MSE.m.apply(w, all); if (g !== MSE.gen) return; const miss = q.miss.length; MSE.v = q.v; if (!v.known && !q.err) { lsSet('lbms', { ...ls('lbms', {}), [mzKey()]: w }); MOUSE.put(q.v, w); } MSE.st = 'ok'; MSE.w = { ...MOUSE.pick(q.v) }; MSE.sig = await mzSig().catch(() => MSE.sig); MSE.plug = 0; if (g !== MSE.gen) return; mzR();
    if (!miss && !q.err) { if (q.done.length) api.actAdd('hw', tf('Mudou o mouse {0}', v.name)).catch(() => {}); return toast(!v.known ? 'Enviado. Este mouse não responde para conferir: teste no uso.' : 'Gravado no mouse e conferido'); }
    const M = { st: 'DPI', dpi: 'DPI', act: 'Nível em uso', hz: 'Polling rate', lod: 'LOD', lodN: 'LOD', deb: 'Filtro do clique', slp: 'Dormir sem uso', ...Object.fromEntries(Object.keys(MSET).map(k => [k, MSET[k][0]])) };
    await modal({ title: tr(q.done.length ? 'Uma parte não ficou gravada' : 'O mouse não aceitou'), html: `<p>${tf('Não ficou: {0}.', esc([...new Set(q.miss)].map(k => tr(M[k])).filter((x, i, z) => z.indexOf(x) === i).join(', ') || '—'))}</p>${q.err ? `<p class="sub1">${q.err}</p>` : '<p class="sub1">O mouse respondeu, mas manteve o valor antigo. O que aparece na tela é o que está nele agora.</p>'}`, ok: 'Entendi', single: true });
  } catch (e) { if (g !== MSE.gen) return; MSE.err = e; MSE.st = 'err'; mzR(); }
}

// ---------- eventos ----------
const mzEdit = p => { if (MSE.st !== 'ok' || !MSE.w) return; Object.assign(MSE.w, p); mzR(); };
FN.mzb = v => mzEdit({ deb: +v }); FN.mzs = v => mzEdit({ slp: +v });
document.addEventListener('click', async e => {
  if (e.target.closest('#cflic')) return api.open('https://github.com/lucasschwerz/luquinhas-boost'); if (page !== 'mouse') return; const c = s => e.target.closest(s); let el; const w = MSE.w;
  if (c('#mzre')) return mzStart(MSE.cur && MSE.st === 'err' ? MSE.cur.key : undefined); if (c('#mzls')) { lsSet('lbmk', ''); MSE.keep = null; if (MSE.m) MSE.m.close().catch(() => {}); return mzStart(null); }
  if (el = c('[data-mzp]')) { const g = ++MSE.gen; clearTimeout(MSE.t); await mzOpen(MSE.list[+el.dataset.mzp], g); if (g === MSE.gen) mzTick(); return; }
  if (c('#mzrd')) { if (MSE.st !== 'ok') return; const g = MSE.gen; await busy(c('#mzrd'), async () => { try { const v = await MSE.m.again(); if (g === MSE.gen) { mzSet(v); toast('Leitura atualizada'); } } catch (x) { if (g === MSE.gen) { MSE.err = x; MSE.st = 'err'; mzR(); } } }); return; }
  if (c('#mzgh')) return api.open('https://github.com/OpenMouse-Project/openmouse'); if (c('#mzsn')) return go('sens');
  if (!w || MSE.st !== 'ok') return;
  if (el = c('[data-mzh]')) return mzEdit({ hz: +el.dataset.mzh }); if (el = c('[data-mzo]')) return mzEdit({ lod: el.dataset.mzo }); if (el = c('[data-mzt]')) return mzEdit({ [el.dataset.mzt]: !w[el.dataset.mzt] }); if (el = c('[data-mza]')) return mzEdit({ act: +el.dataset.mza });
  if (c('#mzad')) { const x = w.st.at(-1); mzEdit({ st: [...w.st, MSE.m.snap(Math.min(MSE.v.dpi.max, x * 2), w.st.length) || x] }); const i = document.querySelectorAll('#mzv [data-mzd]'); if (i.length) { i[i.length - 1].focus(); i[i.length - 1].select(); } return; }
  if (el = c('[data-mzx]')) { const i = +el.dataset.mzx, st = w.st.filter((_, k) => k !== i); return mzEdit({ st, ...(w.act == null ? {} : { act: Math.min(w.act > i ? w.act - 1 : w.act, st.length - 1) }) }); }
  if (c('#mzno')) return mzEdit(MOUSE.pick(MSE.v)); if (c('#mzgo')) return mzApply({ ...w }); if (c('#mzor')) return mzApply(MOUSE.fit(MSE.v, MSE.orig.w), 'Voltar ao original?');
});
const mzNum = (i, n) => { const w = MSE.w; if (w.st) w.st = w.st.map((x, k) => k === i ? n : x); else w.dpi = n; };
document.addEventListener('input', e => {
  if (page !== 'mouse') return; const t = e.target; if (t.id === 'mzq') { MSE.q = t.value; $('#mzz').innerHTML = mzList(); i18n($('#mzz')); return; } if (!MSE.w || MSE.st !== 'ok') return;
  if (t.id === 'mzo') { MSE.w.lodN = +t.value; t.nextElementSibling.textContent = mzMm(MSE.v.lodN.mm[MSE.w.lodN - MSE.v.lodN.min]); return mzRb(); }
  if (t.dataset && t.dataset.mzd != null) { const s = t.value.replace(/\D/g, ''); if (s !== t.value) t.value = s; const n = MSE.m.snap(s ? +s : NaN, +t.dataset.mzd); if (n != null) { mzNum(+t.dataset.mzd, n); mzRb(); } }
});
// ao sair do campo, mostra o valor que o mouse aceita de verdade
document.addEventListener('change', e => { const t = e.target; if (page !== 'mouse' || !MSE.w || !t.dataset || t.dataset.mzd == null) return; const i = +t.dataset.mzd, cur = MSE.w.st ? MSE.w.st[i] : MSE.w.dpi, s = t.value; t.value = cur; if (s && +s !== cur) toast(tf('Este mouse aceita {0} como valor mais próximo', cur)); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.mzd != null) e.target.blur(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(mzSync, 1500); else mzSync(); });
MENU[0][1].push(['mouse', 'Mouse', 'mouse']);
ORD.splice(ORD.indexOf('sens') + 1, 0, 'mouse');
PLACES.push(['mouse', 'mouse', 'Mouse', 'mouse dpi polling rate hz taxa lod motion sync debounce bateria logitech razer openmouse sem fio com fio', () => go('mouse')]);
const _go10 = go; go = function (p) { MSE.foot = typeof OMLib === 'object'; const r = _go10(p); mzSync(); return r; };
