// modules.js - limpeza automática + bandeja, central de apps, drivers, análise de hardware e atualizador
const { app, ipcMain, shell, Tray, Menu, nativeImage, Notification, dialog } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), https = require('https'), crypto = require('crypto');
const { spawn, execFile } = require('child_process');

module.exports = function (X) {
  const fala = X.fala;
  const { runx, ps, out, load, save, log, clean, regGet, showWindow, getJSON, newer, GITHUB_REPO, act, restorePoint } = X;
  const psT = (c, ms) => new Promise(r => execFile('powershell', ['-NoProfile', '-Command', c], { windowsHide: true, maxBuffer: 1 << 26, timeout: ms }, (e, o) => r({ ok: !e, out: (o || '').trim() })));

  // ---------- Limpeza automática + bandeja ----------
  // Sozinha, a limpeza só apaga o que não faz falta nem deixa nada mais lento: temporários com mais de 1 dia, relatórios de erro e cache de entrega.
  // Prefetch, miniaturas e instaladores do Windows Update ficam para quando a pessoa manda, porque o Windows precisa refazer ou baixar tudo de novo.
  const ITEMS = ['temp', 'wer', 'dopt', 'bin'], SAFE = ITEMS.slice(0, 3), DAYS = { daily: 1, d3: 3, weekly: 7, d15: 15, monthly: 30 };
  const autoGet = () => { const a = { freq: 'never', items: SAFE, binAuth: false, startup: false, background: true, last: 0, ...(load().auto || {}) }, l = (Array.isArray(a.items) ? a.items : SAFE).filter(i => ITEMS.includes(i) && i !== 'bin'); return { ...a, items: (l.length ? l : [...SAFE]).concat(a.binAuth ? ['bin'] : []) }; };
  let tray = null, timer = null;
  const monitorOn = () => autoGet().freq !== 'never';
  async function runAuto() {
    const a = autoGet(), items = a.items.filter(i => ITEMS.includes(i) && (i !== 'bin' || a.binAuth)), res = {};
    for (const i of items) { try { res[i] = await clean[i](i === 'temp'); } catch { res[i] = false; } }
    const ok = Object.values(res).filter(Boolean).length, c = load(); c.auto = { ...autoGet(), last: Date.now() }; save(c);
    c.lastClean = Date.now(); save(c); act('clean', `Limpeza rápida: ${ok} ${ok === 1 ? 'item' : 'itens'}`, true);
    log(`limpeza automática: ${ok}/${items.length} ${JSON.stringify(res)}`);
    try { new Notification({ title: 'Luquinhas Boost', body: fala('Limpeza automática: {0} de {1} itens concluídos.', ok, items.length) }).show(); } catch {}
    return { ok, total: items.length };
  }
  // A limpeza automática usa o disco: se um jogo estiver aberto, ela espera (tenta de novo a cada 30 min) para não causar travadas.
  const gameRunning = () => new Promise(res => execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, timeout: 8000, maxBuffer: 1 << 24 }, (e, o) => res(!e && /"(cs2|csgo|valorant-win64-shipping)\.exe"/i.test(String(o)))));
  async function checkDue() {
    const a = autoGet(), d = DAYS[a.freq];
    if (!(d && a.items.length && Date.now() - (a.last || 0) >= d * 86400000)) return;
    if (await gameRunning()) { try { log('limpeza automática adiada: jogo em execução'); } catch {} return; }
    runAuto();
  }
  const trayOn = () => load().tray !== false; // escolha em Configurações; vale ao abrir de novo
  const trayAtStart = trayOn();
  function ensureTray() {
    if (!trayAtStart) return;
    if (tray && !tray.isDestroyed()) return;
    let img = nativeImage.createFromPath(path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png'));
    if (img.isEmpty()) img = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 32, height: 32 });
    tray = new Tray(img);
    tray.setToolTip('Luquinhas Boost');
    trayMenu();
    tray.on('click', showWindow); tray.on('double-click', showWindow);
  }
  const trayMenu = () => { if (tray && !tray.isDestroyed()) tray.setContextMenu(Menu.buildFromTemplate([{ label: fala('Abrir Luquinhas Boost'), click: showWindow }, { type: 'separator' }, { label: fala('Encerrar'), click: () => app.quit() }])); };
  const trayTip = on => { if (tray && !tray.isDestroyed()) tray.setToolTip(on ? fala('Luquinhas Boost: Modo Jogo ligado') : 'Luquinhas Boost'); };
  function setupMonitor() {
    const a = autoGet(), on = a.freq !== 'never';
    ensureTray(); // a bandeja existe sempre; so o agendamento da limpeza depende da frequencia
    if (!on) { if (timer) { clearInterval(timer); timer = null; } return; }
    if (!timer) timer = setInterval(checkDue, 30 * 60 * 1000);
  }
  // chamado quando a janela fecha e o programa segue na bandeja (aviso so na primeira vez)
  function onHidden() {
    const c = load(); if (c.trayHint) return; c.trayHint = true; save(c);
    try { new Notification({ title: 'Luquinhas Boost', body: fala('O programa continua em segundo plano na bandeja (perto do relógio). Para fechar de vez: botão direito no ícone → Encerrar.') }).show(); } catch {}
  }
  // ---------- Iniciar com o Windows ----------
  // Abre sempre SEM administrador. Até a 1.3.3 usava uma tarefa agendada com privilégio máximo; como o .exe fica numa pasta
  // que qualquer programa do usuário pode alterar, um vírus poderia trocar o arquivo e virar administrador. A tarefa antiga é removida aqui.
  const TASK = 'LuquinhasBoost';
  const hasTask = async () => (await ps(`if(Get-ScheduledTask -TaskName '${TASK}' -ErrorAction SilentlyContinue){'1'}`)).out.trim() === '1';
  async function applyStartup() {
    const want = !!autoGet().startup; let task = app.isPackaged && process.platform === 'win32' ? await hasTask() : false;
    if (task && X.isAdmin && X.isAdmin()) { await ps(`Unregister-ScheduledTask -TaskName '${TASK}' -Confirm:$false -ErrorAction SilentlyContinue`); task = await hasTask(); }
    try { app.setLoginItemSettings({ openAtLogin: want && !task, args: ['--hidden'] }); } catch {}
    return { note: task ? 'Abra o programa como administrador uma vez para remover a inicialização da versão antiga.' : '' };
  }
  ipcMain.handle('auto:get', () => autoGet());
  ipcMain.handle('auto:set', async (_e, p) => {
    const prev = autoGet(), n = { ...prev };
    if (p && (p.freq === 'never' || DAYS[p.freq])) n.freq = p.freq;
    if (p && Array.isArray(p.items)) n.items = p.items.filter(i => ITEMS.includes(i) && i !== 'bin');
    if (p && typeof p.binAuth === 'boolean') n.binAuth = p.binAuth;
    if (p && typeof p.startup === 'boolean') n.startup = p.startup;
    if (p && typeof p.background === 'boolean') n.background = p.background;
    n.items = n.items.filter(i => i !== 'bin'); if (n.binAuth) n.items.push('bin');
    if (prev.freq === 'never' && n.freq !== 'never') n.last = Date.now();
    const c = load(); c.auto = n; save(c); setupMonitor();
    const note = p && typeof p.startup === 'boolean' ? (await applyStartup()).note : '';
    return { ...autoGet(), startupNote: note };
  });
  ipcMain.handle('auto:run', () => runAuto());

  // ---------- Central de aplicativos ----------
  const HUB = require('./apps');
  ipcMain.handle('hub:list', () => HUB.map(({ id, cat, ess, n, pub, d, w, m }) => ({ id, cat, ess, n, pub, d, w: w.length > 0, m })));
  ipcMain.handle('hub:open', (_e, id) => { const h = HUB.find(x => x.id === id); if (h) shell.openExternal(h.url); return !!h; });
  ipcMain.handle('hub:install', async (_e, id) => {
    const r = await hubInstall(id); if (r.ok && !r.opened) act('apps', `Instalou "${(HUB.find(h => h.id === id) || {}).n}"`); return r;
  });
  ipcMain.handle('hub:winget', async () => (await runx('winget --version')).ok);
  const hubInstall = async id => {
    const h = HUB.find(x => x.id === id); if (!h) return { ok: false, err: 'Aplicativo desconhecido.' };
    const site = note => { shell.openExternal(h.url); return { ok: true, opened: true, note }; };
    if (!h.w.length) return site('');
    if (!(await runx('winget --version')).ok) return site('O winget não está disponível; abri o site oficial.');
    for (const w of h.w) if (!(await runx(`winget show --id ${w} -e --accept-source-agreements`)).ok) return site('Pacote não encontrado no winget; abri o site oficial.');
    for (const w of h.w) {
      const r = await runx(`winget install --id ${w} -e --silent --accept-package-agreements --accept-source-agreements`);
      if (!r.ok && !/already|instalad/i.test(r.err)) { log(`hub ${id}: ${r.err}`); return { ok: false, err: r.err || 'A instalação falhou.' }; }
    }
    return { ok: true };
  };


  // ---------- Ícones (pacote local > executável instalado > site oficial) ----------
  // Tudo vai para um cache em disco e é pré-carregado quando o programa abre, então a
  // Central de aplicativos mostra os ícones na hora (a busca na internet só acontece 1 vez).
  const ICON_WEB = { game_cs2: 'https://www.counter-strike.net', game_valorant: 'https://playvalorant.com', vcredist: 'https://www.microsoft.com', directx: 'https://www.microsoft.com', riot: 'https://www.riotgames.com'};
  const ICON_OWN = { logo_faceit: 'logo_faceit', logo_gclub: 'logo_gclub', logo_vanguard: 'logo_vanguard', faceit: 'logo_faceit', gclub: 'logo_gclub' }; // logos que vêm com o programa
  const iconDir = () => path.join(app.getPath('userData'), 'icons');
  const sniff = b => b.length > 8 && (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0 ? 'image/x-icon' : b.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png' : b[0] === 0xFF && b[1] === 0xD8 ? 'image/jpeg' : b.slice(0, 4).toString() === 'RIFF' ? 'image/webp' : /^\s*(<\?xml|<svg)/.test(b.slice(0, 64).toString()) ? 'image/svg+xml' : null);
  const site = h => h.split('.').slice(-2).join('.');
  const FAV_SITES = new Set(['google.com', 'gstatic.com', 'duckduckgo.com']); // só para serviços de favicon (extra = true)
  // partial: se a página passar do limite, usa o começo dela (o <head> fica no início) em vez de desistir
  function getBuf(url, origin, d = 0, max = 300000, partial = false, extra = false) {
    return new Promise(res => {
      let u; try { u = new URL(url); } catch { return res(null); }
      const sOk = site(u.hostname) === site(new URL(origin).hostname) || (extra && FAV_SITES.has(site(u.hostname)));
      if (u.protocol !== 'https:' || !sOk) return res(null);
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      const rq = https.get(u, { headers: { 'User-Agent': 'Mozilla/5.0 luquinhas-boost' }, timeout: 8000 }, r => {
        if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && d < 3) { r.resume(); return fin(getBuf(new URL(r.headers.location, u).href, origin, d + 1, max, partial, extra)); }
        if (r.statusCode !== 200) { r.resume(); return fin(null); }
        const ch = []; let n = 0;
        r.on('data', c => { n += c.length; ch.push(c); if (n > max) { r.destroy(); fin(partial ? Buffer.concat(ch) : null); } });
        r.on('end', () => fin(Buffer.concat(ch))); r.on('error', () => fin(partial && n ? Buffer.concat(ch) : null)); r.on('close', () => fin(partial && n ? Buffer.concat(ch) : null));
      });
      rq.on('error', () => fin(null)); rq.on('timeout', () => { rq.destroy(); fin(null); });
    });
  }
  const iconRank = u => (/apple-touch/i.test(u) ? 0 : /\.(png|svg|webp)(\?|$)/i.test(u) ? 1 : 2);
  async function webIcon(origin) {
    const host = new URL(origin).hostname, links = [], home = await getBuf(origin + '/', origin, 0, 600000, true);
    if (home) for (const t of home.toString('utf8').match(/<link\b[^>]*>/gi) || []) if (/rel=["'][^"']*icon[^"']*["']/i.test(t)) { const m = t.match(/href=["']([^"']+)["']/i); if (m) { try { links.push(new URL(m[1], origin + '/').href); } catch {} } }
    links.sort((x, y) => iconRank(x) - iconRank(y));
    const cand = [...links.map(u => [u, false]), [origin + '/favicon.ico', false], [`https://www.google.com/s2/favicons?domain=${host}&sz=128`, true], [`https://icons.duckduckgo.com/ip3/${host}.ico`, true]];
    for (const [url, extra] of cand) {
      const b = await getBuf(url, origin, 0, 200000, false, extra), mime = b && sniff(b);
      if (mime) return `data:${mime};base64,${b.toString('base64')}`;
    }
    return null;
  }
  async function fileIcon(p) { try { if (!p || !fs.existsSync(p)) return null; const img = await app.getFileIcon(p, { size: 'large' }); return img.isEmpty() ? null : img.toDataURL(); } catch { return null; } }
  let regIcons = null;
  const regIconMap = () => regIcons || (regIcons = (async () => {
    const r = await ps("[Console]::OutputEncoding=[Text.Encoding]::UTF8;$k='HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*';@(Get-ItemProperty $k -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -and $_.DisplayIcon}|Select-Object DisplayName,DisplayIcon)|ConvertTo-Json -Compress");
    try { const j = JSON.parse(r.out); return Array.isArray(j) ? j : [j]; } catch { return []; }
  })());
  async function installedIcon(m) {
    const rx = new RegExp(m, 'i'), hit = (await regIconMap()).find(x => rx.test(x.DisplayName)); if (!hit) return null;
    return fileIcon(String(hit.DisplayIcon).split(',')[0].replace(/"/g, '').trim().replace(/%([^%]+)%/g, (_, k) => process.env[k] || ''));
  }
  async function cs2Icon() { const d = await X.cs2CfgDir(); return d ? fileIcon(path.join(d, '..', '..', 'bin', 'win64', 'cs2.exe')) : null; }
  const pdata = () => process.env.ProgramData || 'C:\\ProgramData';
  async function valIcon() { // só o ícone do VALORANT instalado
    const dirs = [];
    try { const y = fs.readFileSync(path.join(pdata(), 'Riot Games', 'Metadata', 'valorant.live', 'valorant.live.product_settings.yaml'), 'utf8'), m = y.match(/product_install_full_path:\s*"?([^"\r\n]+)"?/); if (m) dirs.push(m[1].trim().replace(/\\\\/g, '\\')); } catch {}
    dirs.push('C:\\Riot Games\\VALORANT', path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Riot Games', 'VALORANT'));
    for (const d of dirs) for (const e of [path.join(d, 'live', 'VALORANT.exe'), path.join(d, 'VALORANT.exe'), path.join(d, 'live', 'ShooterGame', 'Binaries', 'Win64', 'VALORANT-Win64-Shipping.exe')]) { const i = await fileIcon(e); if (i) return i; }
    return installedIcon('^VALORANT$');
  }
  async function riotClientIcon() {
    try { const j = JSON.parse(fs.readFileSync(path.join(pdata(), 'Riot Games', 'RiotClientInstalls.json'), 'utf8')); for (const k of ['rc_live', 'rc_default']) if (j[k]) { const i = await fileIcon(j[k]); if (i) return i; } } catch {}
    return null;
  }
  // Opcional: coloque icons/<id>.png (ou .svg/.ico/.webp) ao lado do main.js para forçar um ícone fixo e offline.
  function bundledIcon(id) {
    for (const [ext, mime] of [['png', 'image/png'], ['svg', 'image/svg+xml'], ['ico', 'image/x-icon'], ['webp', 'image/webp']]) {
      try { const f = path.join(__dirname, 'icons', id + '.' + ext); if (fs.existsSync(f)) return `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`; } catch {}
    }
    return null;
  }
  const knownIcon = id => id in ICON_OWN || id === 'game_cs2' || id === 'game_valorant' || HUB.some(x => x.id === id);
  async function resolveIcon(id) {
    const b = bundledIcon(ICON_OWN[id] || id); if (b) return { u: b, src: 'local' };
    let u = null;
    if (id === 'game_cs2') u = await cs2Icon();
    else if (id === 'game_valorant') u = await valIcon();
    else { const h = HUB.find(x => x.id === id); if (h && h.m) u = await installedIcon(h.m); }
    if (u) return { u, src: 'local' };
    const origin = ICON_WEB[id] || (HUB.find(x => x.id === id) ? new URL(HUB.find(x => x.id === id).url).origin : null);
    u = origin ? await webIcon(origin) : null;
    if (!u && id === 'game_valorant') u = await riotClientIcon();
    return u ? { u, src: 'web' } : { u: null };
  }
  // cache: memória + disco (userData/icons/<id>.json); falhas são tentadas de novo depois de 2 min
  const iconMem = new Map(), iconJobs = new Map(), WEB_TTL = 7 * 86400000;
  const iconFile = id => path.join(iconDir(), id.replace(/[^\w-]/g, '') + '.json');
  function loadIconCache() {
    try { for (const f of fs.readdirSync(iconDir())) { if (!f.endsWith('.json')) continue; try { const c = JSON.parse(fs.readFileSync(path.join(iconDir(), f), 'utf8')); if (c && c.u && !(f.slice(0, -5) in ICON_OWN)) iconMem.set(f.slice(0, -5), { u: c.u, t: c.t || 0, src: c.src || 'web' }); } catch {} } } catch {}
  }
  function refreshIcon(id) {
    if (iconJobs.has(id)) return iconJobs.get(id);
    const job = (async () => {
      let r = { u: null }; try { r = await resolveIcon(id); } catch {}
      const old = iconMem.get(id);
      if (r.u) { iconMem.set(id, { u: r.u, t: Date.now(), src: r.src }); try { fs.mkdirSync(iconDir(), { recursive: true }); fs.writeFileSync(iconFile(id), JSON.stringify({ u: r.u, t: Date.now(), src: r.src })); } catch {} }
      else if (!old || !old.u) iconMem.set(id, { u: null, t: Date.now() }); // mantém o ícone antigo se a atualização falhar
      return (iconMem.get(id) || {}).u || null;
    })().finally(() => iconJobs.delete(id));
    iconJobs.set(id, job); return job;
  }
  function iconFor(id) {
    if (!knownIcon(id)) return Promise.resolve(null);
    const m = iconMem.get(id);
    if (m && m.u) { if (m.src !== 'local' && Date.now() - m.t > WEB_TTL) refreshIcon(id); return Promise.resolve(m.u); } // ícone web antigo: mostra já e atualiza em segundo plano
    if (m && Date.now() - m.t < 120000) return Promise.resolve(null);
    return refreshIcon(id);
  }
  ipcMain.handle('icons:get', async (_e, ids) => {
    const o = {};
    await Promise.all((Array.isArray(ids) ? ids : []).map(async id => { o[id] = await iconFor(id); }));
    return o;
  });
  async function warmIcons() { const l = ['logo_faceit', 'logo_gclub', 'logo_vanguard', 'game_cs2', 'game_valorant', ...HUB.map(h => h.id)]; for (let i = 0; i < l.length; i += 4) await Promise.all(l.slice(i, i + 4).map(iconFor)).catch(() => {}); } // pré-carrega tudo em segundo plano

  ipcMain.handle('hub:export', async (_e, ids) => { const l = HUB.filter(h => (ids || []).includes(h.id)).map(h => h.id); if (!l.length) return { ok: false }; const { filePath } = await dialog.showSaveDialog({ defaultPath: 'meus-aplicativos.json', filters: [{ name: 'Lista', extensions: ['json'] }] }); if (!filePath) return { ok: false, cancel: true }; fs.writeFileSync(filePath, JSON.stringify({ luquinhasBoost: 1, apps: l }, null, 1)); return { ok: true }; });
  ipcMain.handle('hub:import', async () => { const r = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Lista', extensions: ['json'] }] }); if (r.canceled) return { ok: false, cancel: true }; try { const j = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); return { ok: true, ids: HUB.filter(h => (j.apps || []).includes(h.id)).map(h => h.id) }; } catch { return { ok: false, err: 'Esse arquivo não é uma lista de aplicativos.' }; } });

  // ---------- Drivers ----------
  const LINKS = { nvidia: 'https://www.nvidia.com/Download/index.aspx', amd: 'https://www.amd.com/en/support/download/drivers.html', intel: 'https://www.intel.com/content/www/us/en/download-center/home.html', intelDSA: 'https://www.intel.com/content/www/us/en/support/detect.html', wu: 'ms-settings:windowsupdate' };
  ipcMain.handle('drivers:open', (_e, k) => { if (LINKS[k]) shell.openExternal(LINKS[k]); return !!LINKS[k]; });
  const Drv = require('./drivers');
  const nvText = (url, d = 0) => new Promise((res, rej) => { // só os dois endereços oficiais da NVIDIA
    const u = new URL(url); if (u.protocol !== 'https:' || !/(^|\.)(nvidia|geforce)\.com$/.test(u.hostname)) return rej(new Error('origem não permitida'));
    const rq = https.get(u, { headers: { 'User-Agent': 'luquinhas-boost' }, timeout: 15000 }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && d < 3) { r.resume(); return res(nvText(new URL(r.headers.location, u).href, d + 1)); }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      const ch = []; let n = 0; r.on('data', c => { n += c.length; if (n > 4e6) return r.destroy(new Error('resposta grande demais')); ch.push(c); }); r.on('end', () => res(Buffer.concat(ch).toString('utf8'))); r.on('error', rej);
    }); rq.on('timeout', () => rq.destroy(new Error('tempo esgotado'))); rq.on('error', rej);
  });
  ipcMain.handle('drivers:scan', async () => { const r = await psT(Drv.SCAN, 180000), l = Drv.parseScan(r.out); return l ? { ok: true, list: l, last: load().drv || null, freq: load().drvFreq || 'never' } : { ok: false }; });
  async function drvCheck(list) { // Windows Update e site da NVIDIA. Uma fonte que falha vira aviso, não "em dia"
    const r = await psT(Drv.SEARCH, 600000), wu = Drv.parseSearch(r.out), nv = list.find(d => d.cls === 'video' && /nvidia|geforce/i.test(d.n)); let n = null;
    if (nv) { try { const pid = Drv.nvProduct(await nvText('https://www.nvidia.com/Download/API/lookupValueSearch.aspx?TypeID=3'), nv.n); if (pid) n = Drv.nvLatest(JSON.parse(await nvText(`https://gfwsl.geforce.com/services_toolkit/services/com/nvidia/services/AjaxDriverService.php?func=DriverManualLookup&psfid=${pid[0]}&pfid=${pid[1]}&osID=${parseInt(os.release().split('.')[2]) >= 22000 ? 135 : 57}&languageCode=1033&isWHQL=1&dch=1&sort1=0&numberOfResults=1`))); } catch (e) { log('driver NVIDIA: ' + e.message); } }
    const upd = Drv.match(list, wu || [], n), c = load(); c.drv = { t: Date.now(), upd, wu: !!wu, nv: nv ? !!n : null }; save(c); return c.drv;
  }
  ipcMain.handle('drivers:check', async () => { const l = Drv.parseScan((await psT(Drv.SCAN, 180000)).out); if (!l) return { ok: false, err: 'Não consegui ler os drivers instalados.' }; const d = await drvCheck(l); act('drivers', `Verificou os drivers: ${Object.keys(d.upd).length} com versão nova`); return { ok: true, list: l, last: d, freq: load().drvFreq || 'never' }; });
  ipcMain.handle('drivers:freq', (_e, f) => { const c = load(); c.drvFreq = ['weekly', 'd15'].includes(f) ? f : 'never'; save(c); return c.drvFreq; });
  ipcMain.handle('drivers:install', async (_e, key) => {
    const c = load(), u = c.drv && c.drv.upd[key]; if (!u) return { ok: false };
    if (u.url) { if (!/^https:\/\/([a-z-]+\.)*nvidia\.com\//i.test(u.url)) return { ok: false }; shell.openExternal(u.url); return { ok: true, opened: true }; }
    if (!X.isAdmin()) return { ok: false, err: 'Abra o programa como administrador para usar isto.' }; if (!/^[0-9a-f-]{36}$/i.test(u.id)) return { ok: false };
    const rp = await restorePoint('Antes de atualizar drivers'), r = await psT(Drv.install(u.id), 1800000), m = r.out.match(/^(\d+)\|(True|False)$/m);
    if (!m || m[1] !== '2') { log('driver: ' + r.out.slice(0, 300)); const n = load(); if (n.drv && n.drv.upd[key]) { n.drv.upd[key].bad = 1; save(n); } return { ok: false, bad: true, err: 'O Windows Update recusou esse driver e nada mudou. Tente pelo próprio Windows Update.' }; }
    const n = load(); if (n.drv) { delete n.drv.upd[key]; save(n); } act('drivers', `Atualizou o driver "${u.n}"`); return { ok: true, reboot: m[2] === 'True', rp };
  });
  async function drvDue() { const c = load(), d = DAYS[c.drvFreq]; if (!d || Date.now() - ((c.drv || {}).t || 0) < d * 864e5 || await gameRunning()) return; const l = Drv.parseScan((await psT(Drv.SCAN, 180000)).out); if (!l) return; const r = await drvCheck(l), k = Object.keys(r.upd).filter(i => Drv.main((l.find(d => d.key === i) || {}).cls)).length; /* som, bluetooth e o resto não viram aviso */ if (k) try { new Notification({ title: 'Luquinhas Boost', body: k === 1 ? fala('1 driver de vídeo, chipset ou rede tem versão nova. Nada foi instalado.') : fala('{0} drivers de vídeo, chipset ou rede têm versão nova. Nada foi instalado.', k) }).show(); } catch {} }
  setInterval(() => drvDue().catch(() => {}), 60 * 60 * 1000); setTimeout(() => drvDue().catch(() => {}), 3 * 60 * 1000);

  // ---------- Análise de BIOS / hardware ----------
  ipcMain.handle('health:full', async e => {
    const send = (n, l) => { try { e.sender.send('health:progress', { n, total: 5, l }); } catch {} }, it = [];
    const add = (id, title, state, src, ev, adv) => it.push({ id, title, state, src, ev, adv: adv || '' }), J = (o) => { try { const j = JSON.parse(o); return Array.isArray(j) ? j : [j]; } catch { return []; } };
    send(1, 'Processador e memória');
    const cpu = J((await ps('(Get-CimInstance Win32_Processor|Select-Object -First 1 Name,Manufacturer,MaxClockSpeed)|ConvertTo-Json -Compress')).out)[0] || {};
    const amd = /amd/i.test(cpu.Manufacturer || cpu.Name || ''), intel = /intel/i.test(cpu.Manufacturer || cpu.Name || ''), prof = amd ? 'EXPO/DOCP' : intel ? 'XMP' : 'XMP/EXPO';
    const mods = J((await ps('@(Get-CimInstance Win32_PhysicalMemory|Select-Object Capacity,Speed,ConfiguredClockSpeed,ConfiguredVoltage,SMBIOSMemoryType)|ConvertTo-Json -Compress')).out);
    const rated = Math.max(0, ...mods.map(x => x.Speed || 0)), run = Math.max(0, ...mods.map(x => x.ConfiguredClockSpeed || 0));
    const type = { 24: 'DDR3', 26: 'DDR4', 34: 'DDR5' }[(mods[0] || {}).SMBIOSMemoryType] || '', jedec = { DDR3: 1600, DDR4: 2666, DDR5: 4800 }[type] || 0, gb = Math.round(mods.reduce((s, x) => s + (x.Capacity || 0), 0) / 2 ** 30), volt = (mods[0] || {}).ConfiguredVoltage;
    const vtxt = volt ? ` Tensão configurada: ${(volt / 1000).toFixed(2)} V.` : '';
    if (!mods.length || !rated || !run) add('xmp', `Perfil de memória (${prof})`, 'unknown', 'windows', 'O Windows não retornou a velocidade da memória.');
    else if (run < rated * 0.97) add('xmp', `Perfil de memória (${prof})`, 'off', 'estimate', `Memória ${type} rodando a ${run} MHz, mas o pente informa ${rated} MHz.${vtxt}`, `Ative ${prof} na BIOS para usar a velocidade nominal e depois teste a estabilidade.`);
    else if (jedec && rated <= jedec) add('xmp', `Perfil de memória (${prof})`, 'unknown', 'estimate', `Memória ${type} a ${run} MHz, que é a velocidade padrão do tipo.${vtxt}`, `Se o seu kit é anunciado com velocidade maior, ative ${prof} na BIOS.`);
    else add('xmp', `Perfil de memória (${prof})`, 'on', 'estimate', `Memória ${type} rodando a ${run} MHz (nominal do pente: ${rated} MHz).${vtxt}`, 'Parece usar a velocidade nominal. Só a BIOS confirma com certeza.');
    if (mods.length === 1) add('channels', 'Canais da memória', 'off', 'estimate', `Só 1 pente detectado (${gb} GB).`, 'Com 2 pentes iguais o PC usa canal duplo, que costuma render mais FPS.');
    else if (mods.length > 1) add('channels', 'Canais da memória', 'on', 'estimate', `${mods.length} pentes detectados (${gb} GB no total).`, 'Para valer o canal duplo, os pentes precisam estar nos slots certos (normalmente A2 e B2). O Windows não informa isso.');
    if (amd && /ryzen/i.test(cpu.Name || '')) add('pbo', 'AMD PBO / Curve Optimizer', 'unknown', 'bios', `CPU: ${cpu.Name}. O Windows não informa se o PBO está ligado.`, 'Fica na BIOS ou no Ryzen Master. Aumenta clocks com mais calor e consumo; só use com boa refrigeração e teste a estabilidade.');
    else if (intel) add('turbo', 'Intel Turbo Boost', 'unknown', 'bios', `CPU: ${cpu.Name || 'Intel'}. O estado do Turbo na BIOS não é informado pelo Windows.`, 'Veja o clock real sob carga no Gerenciador de Tarefas. Se estiver preso no clock base, confira a BIOS e o plano de energia.');
    add('memtrain', 'Treinamento de memória / Memory Context Restore', 'unknown', 'bios', 'Isso é uma opção da BIOS; o Windows não consegue ler.', amd ? 'Em placas AM5, "Memory Context Restore" acelera o boot, mas pode esconder instabilidade ao testar overclock de memória.' : 'Varia por placa-mãe (ex.: "Memory Fast Boot"). Pode acelerar o boot e atrapalhar testes de memória.');

    send(2, 'Placa de vídeo');
    const gpus = J((await ps('@(Get-CimInstance Win32_VideoController|Select-Object Name,CurrentRefreshRate)|ConvertTo-Json -Compress')).out);
    const dg = gpus.find(g => /rtx|gtx|geforce|radeon rx|radeon pro|\barc\b|quadro|titan/i.test(g.Name || ''));
    let bar = 'unknown', barMsg = 'Nenhuma GPU dedicada identificada; não se aplica.', src = 'windows';
    if (dg && /rtx|gtx|geforce|quadro|titan/i.test(dg.Name)) {
      let t = await out('nvidia-smi', ['-q', '-d', 'MEMORY']); if (!t) t = await out('C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe', ['-q', '-d', 'MEMORY']);
      const b = t.match(/BAR1 Memory Usage[\s\S]*?Total\s*:\s*(\d+)\s*MiB/i);
      if (b) { bar = +b[1] > 256 ? 'on' : 'off'; barMsg = `${dg.Name}: BAR1 = ${b[1]} MiB (256 MiB indica Resizable BAR desligado).`; } else barMsg = `${dg.Name}: não consegui ler o nvidia-smi.`;
    } else if (dg) { src = 'bios'; barMsg = `${dg.Name}: o Windows não informa o Smart Access Memory / Resizable BAR.`; }
    add('rebar', 'Resizable BAR', bar, src, barMsg, bar === 'off' ? 'Ative "Above 4G Decoding" e "Resizable BAR" na BIOS (GPU, placa-mãe e BIOS precisam suportar). Em muitos jogos o ganho é pequeno.' : dg && bar === 'unknown' ? 'Confira no software do fabricante da GPU ou na BIOS.' : '');
    if (dg) add('above4g', 'Above 4G Decoding', bar === 'on' ? 'on' : 'unknown', bar === 'on' ? 'estimate' : 'bios', bar === 'on' ? 'Inferido: o Resizable BAR só funciona com Above 4G Decoding ligado.' : 'O Windows não informa essa opção da BIOS.', 'Fica na BIOS (PCI / Advanced). É pré-requisito do Resizable BAR.');
    const rate = Math.max(0, ...gpus.map(g => g.CurrentRefreshRate || 0));
    const mons = X.monitors ? await X.monitors().catch(() => null) : null, slow = (mons || []).find(m => m.low);
    if (mons && mons.length) add('refresh', 'Taxa de atualização do monitor', slow ? 'off' : 'on', 'windows', (m => `Monitor ${m.n || m.i}: ${m.cur} Hz agora, ${m.max} Hz no máximo.`)(slow || mons.find(m => m.main) || mons[0]), '');
    else if (rate) add('refresh', 'Taxa de atualização do monitor', 'unknown', 'windows', `Taxa atual informada pelo Windows: ${rate} Hz.`, 'Se o seu monitor suporta mais, ajuste em Configurações → Sistema → Tela → Tela avançada.');

    send(3, 'Recursos do Windows');
    const onoff = (v, a, b) => v === null ? 'unknown' : v === a ? 'on' : v === b ? 'off' : 'unknown';
    const fs1 = await regGet('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power', 'HiberbootEnabled');
    add('faststart', 'Inicialização rápida do Windows', onoff(fs1, 1, 0), 'windows', fs1 === null ? 'Valor não encontrado no registro.' : `HiberbootEnabled = ${fs1}`, 'Não dá FPS. Desligar evita alguns problemas de driver e de dual boot.');
    add('fastboot', 'Fast Boot da BIOS', 'unknown', 'bios', 'Isso é uma opção da BIOS; o Windows não consegue ler.', 'Pula etapas na inicialização. Pode dificultar entrar na BIOS e testar memória.');
    const hg = await X.hags(); add('hags', 'Agendamento de GPU por Hardware (HAGS)', !hg.sup || hg.on === null ? 'unknown' : hg.on ? 'on' : 'off', 'windows', hg.text, '');
    const hv = await regGet('HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity', 'Enabled');
    add('memint', 'Integridade da Memória (Isolamento de Núcleo)', onoff(hv, 1, 0), 'windows', hv === null ? 'Valor não encontrado; o estado real é desconhecido.' : `Enabled = ${hv}`, 'É uma proteção de segurança. Desativá-la dá ganho pequeno e fica nas Otimizações, com aviso.');
    const gm = await regGet('HKCU\\Software\\Microsoft\\GameBar', 'AutoGameModeEnabled');
    add('gamemode', 'Modo de Jogo do Windows', onoff(gm, 1, 0), 'windows', gm === null ? 'Não definido: o Windows usa o padrão.' : `AutoGameModeEnabled = ${gm}`, '');
    const pw = (await out('powercfg', ['/getactivescheme'])).trim(), pn = /7c1b5e30/i.test(pw) ? 'Luquinhas Boost' : (pw.match(/\(([^()]*)\)[^()]*$/) || [0, 'sem nome'])[1];
    const en = X.energy ? await X.energy(pw) : null; // em notebook, Intel com dois tipos de núcleo e Ryzen de dois chips, o plano certo é outro
    if (en) add('power', 'Plano de energia', en.ok ? 'on' : pw ? 'off' : 'unknown', 'windows', pw ? `Plano ativo: ${pn}.` : 'Não consegui ler o plano ativo.', 'Para o seu processador, o indicado é o "Modo de Energia para Jogos", na aba Hardware, em CPU.');
    else add('power', 'Plano de energia', /8c5e7fda|7c1b5e30|e9a42b02/i.test(pw) ? 'on' : pw ? 'off' : 'unknown', 'windows', pw ? `Plano ativo: ${pn}.` : 'Não consegui ler o plano ativo.', 'Os planos Luquinhas Boost e Alto Desempenho evitam que a CPU reduza o clock durante o jogo.');
    const sb = (await ps('try{Confirm-SecureBootUEFI}catch{"ERR"}')).out;
    add('secureboot', 'Inicialização Segura (Secure Boot)', sb === 'True' ? 'on' : sb === 'False' ? 'off' : 'unknown', 'windows', sb === 'True' || sb === 'False' ? `Confirm-SecureBootUEFI = ${sb}` : 'Não foi possível consultar (BIOS legada ou falta de administrador).', 'Alguns anti-cheats (como o Vanguard do VALORANT no Windows 11) exigem Secure Boot e TPM 2.0.');

    send(4, 'Registros de erros (pode demorar)');
    const ev = (await ps("$ErrorActionPreference='SilentlyContinue';$t=(Get-Date).AddDays(-30);$w=@(Get-WinEvent -FilterHashtable @{LogName='System';ProviderName='Microsoft-Windows-WHEA-Logger';StartTime=$t}).Count;$m=Get-WinEvent -FilterHashtable @{LogName='System';ProviderName='Microsoft-Windows-MemoryDiagnostics-Results'}|Select-Object -First 1;$d='';if($m){$d=$m.TimeCreated.ToString('yyyy-MM-dd')+': '+($m.Message -replace '\\s+',' ')};\"$w|$d\"")).out.split('|');
    const wh = parseInt(ev[0]) || 0, md = (ev[1] || '').trim().slice(0, 160);
    add('stability', 'Estabilidade da memória e do hardware', wh > 0 ? 'off' : 'unknown', 'windows', (wh > 0 ? `${wh} evento(s) de erro de hardware (WHEA) nos últimos 30 dias.` : 'Nenhum erro WHEA nos últimos 30 dias (isso não prova estabilidade).') + (md ? ` Último Diagnóstico de Memória do Windows: ${md}` : ' O Diagnóstico de Memória do Windows nunca foi executado.'), wh > 0 ? 'Erros WHEA podem indicar memória, CPU ou overclock instável. Teste a memória (ex.: MemTest86) e volte ao padrão da BIOS se necessário.' : 'Para testar de verdade, rode o Diagnóstico de Memória do Windows ou o MemTest86. O programa não executa testes que exigem reiniciar.');
    send(5, 'Concluído');
    return { items: it, when: Date.now() };
  });

  // ---------- Atualizador integrado ----------
  const okHost = h => h === 'github.com' || h.endsWith('.githubusercontent.com');
  function fetchText(url, d = 0) {
    return new Promise((res, rej) => {
      let u; try { u = new URL(url); } catch { return rej(new Error('URL inválida')); }
      if (u.protocol !== 'https:' || !okHost(u.hostname)) return rej(new Error('Origem não permitida'));
      https.get(u, { headers: { 'User-Agent': 'luquinhas-boost' }, timeout: 15000 }, r => {
        if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && d < 4) { r.resume(); return res(fetchText(new URL(r.headers.location, u).href, d + 1)); }
        if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
        let b = ''; r.setEncoding('utf8'); r.on('data', c => { b += c; if (b.length > 200000) r.destroy(); }); r.on('end', () => res(b)); r.on('error', rej);
      }).on('error', rej).on('timeout', function () { this.destroy(new Error('Tempo esgotado')); });
    });
  }
  function download(url, dest, prog, d = 0) {
    return new Promise((res, rej) => {
      let u; try { u = new URL(url); } catch { return rej(new Error('URL inválida')); }
      if (u.protocol !== 'https:' || !okHost(u.hostname)) return rej(new Error('Origem não permitida: ' + u.hostname));
      const rq = https.get(u, { headers: { 'User-Agent': 'luquinhas-boost' }, timeout: 20000 }, r => {
        if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) { r.resume(); if (d > 5) return rej(new Error('Redirecionamentos demais')); return res(download(new URL(r.headers.location, u).href, dest, prog, d + 1)); }
        if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
        const total = +r.headers['content-length'] || 0, h = crypto.createHash('sha256'), f = fs.createWriteStream(dest); let got = 0;
        r.on('data', c => { got += c.length; h.update(c); prog(got, total); });
        r.pipe(f); f.on('finish', () => f.close(() => res({ sha: h.digest('hex'), size: got }))); f.on('error', rej); r.on('error', rej);
      });
      rq.on('error', rej); rq.on('timeout', () => rq.destroy(new Error('Tempo esgotado')));
    });
  }
  // só o endereço para onde a página manda, sem baixar nada
  const location = url => new Promise((res, rej) => { const rq = https.get(url, { headers: { 'User-Agent': 'luquinhas-boost' }, timeout: 10000 }, r => { r.resume(); res(r.headers.location || null); }); rq.on('error', rej); rq.on('timeout', () => rq.destroy(new Error('Tempo esgotado'))); });
  const Ver = require('./versao')({ repo: GITHUB_REPO, location, json: getJSON, text: fetchText });
  let pending = null, found = null;
  ipcMain.handle('update', () => Ver.quick(app.getVersion()).catch(() => null));
  ipcMain.handle('update:info', async () => {
    const cur = app.getVersion();
    if (!GITHUB_REPO || GITHUB_REPO.includes('SEU_USUARIO')) return { ok: false, err: 'Repositório do GitHub não configurado.', cur };
    const i = await Ver.info(cur); if (!i) return { ok: false, err: 'Não consegui falar com o GitHub. Confira a internet e tente de novo.', cur }; found = { t: Date.now(), i };
    return { ok: true, cur, latest: i.v, newer: newer(i.v, cur), notes: i.notes, url: i.url, canAuto: !!(i.asset && i.asset.sha256), asset: i.asset ? { name: i.asset.name, size: i.asset.size } : null };
  });
  ipcMain.handle('update:install', async e => {
    try {
      const i = found && Date.now() - found.t < 36e5 ? found.i : await Ver.info(app.getVersion()); if (!i || !i.asset) return { ok: false, err: 'A Release não tem um instalador (arquivo "Setup ... .exe").' };
      if (!i.asset.sha256) return { ok: false, err: 'A Release não traz o checksum SHA-256. Por segurança, a instalação automática foi bloqueada; baixe pela página da Release.' };
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lb-upd-')), dest = path.join(dir, 'LuquinhasBoost-Setup-' + i.v.replace(/[^\w.-]/g, '') + '.exe');
      const r = await download(i.asset.url, dest, (g, t) => { try { e.sender.send('upd:progress', { g, t: t || i.asset.size }); } catch {} });
      if (r.sha.toLowerCase() !== i.asset.sha256.toLowerCase() || (i.asset.size && r.size !== i.asset.size)) { fs.rmSync(dir, { recursive: true, force: true }); return { ok: false, err: 'O arquivo baixado não confere com o checksum publicado. Download descartado.' }; }
      const sig = (await ps(`(Get-AuthenticodeSignature -LiteralPath '${dest.replace(/'/g, "''")}').Status`)).out || 'Unknown';
      if (!['Valid', 'NotSigned'].includes(sig)) { fs.rmSync(dir, { recursive: true, force: true }); return { ok: false, err: 'A assinatura digital do instalador é inválida (' + sig + '). Download descartado.' }; }
      pending = { dest, dir, sha: r.sha }; return { ok: true, sig, sha: r.sha, v: i.v };
    } catch (er) { log('update: ' + er.message); return { ok: false, err: 'Falha no download: ' + er.message }; }
  });
  ipcMain.handle('update:apply', () => {
    // confere de novo: entre o download e o clique, outro programa poderia trocar o arquivo
    let sha = ''; try { sha = crypto.createHash('sha256').update(fs.readFileSync(pending.dest)).digest('hex'); } catch {}
    if (!pending || sha !== pending.sha) return false; spawn(pending.dest, [], { detached: true, stdio: 'ignore' }).unref(); setTimeout(() => app.quit(), 600); return true; });
  ipcMain.handle('update:cancel', () => { if (pending) { try { fs.rmSync(pending.dir, { recursive: true, force: true }); } catch {} pending = null; } return true; });

  return { fetchText, trayMenu, trayTip, monitorOn, trayUp: () => !!(tray && !tray.isDestroyed()), bgOn: () => trayAtStart && autoGet().background !== false, onHidden, start: () => { setupMonitor(); applyStartup().catch(() => {}); setTimeout(checkDue, 60000); loadIconCache(); setTimeout(warmIcons, 1500); } };
};
