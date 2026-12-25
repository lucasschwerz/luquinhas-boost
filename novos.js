// novos.js - funções da 1.4.0 no processo principal: BIOS, jogos, limpeza avançada, memória, histórico, DNS, utilitários, timer e sensor da GPU.
const { app, ipcMain, dialog, shell, net } = require('electron'), fs = require('fs'), path = require('path'), { execFile, spawn } = require('child_process');
const Bios = require('./bios'), Jogos = require('./jogos'), Limpeza = require('./limpeza');
const { readScript, parseRead, restoreArgs } = require('./undo');

module.exports = function ({ fala, game, gameSend, restartExplorer, run, runx, ps, out, load, save, log, regGet, wipe, dirStat, steamPath, isAdmin, win, act }) {
  const LAD = process.env.LOCALAPPDATA || '', APPD = process.env.APPDATA || '', PD = process.env.ProgramData || 'C:\\ProgramData', WD = process.env.SystemRoot || 'C:\\Windows';
  const enc = c => Buffer.from(c, 'utf16le').toString('base64');
  const psx = (c, ms = 60000) => new Promise(r => execFile('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc("$ProgressPreference='SilentlyContinue';" + c)], { windowsHide: true, timeout: ms, maxBuffer: 1 << 24 }, (e, o) => r({ ok: !e, out: String(o || '').trim() })));
  const regx = a => new Promise(r => execFile('reg', a, { windowsHide: true }, (e, _o, se) => r({ ok: !e, err: e ? String(se || e.message).trim().slice(0, 200) : '' })));
  const upd = f => { const c = load(); f(c); save(c); }, on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { log(ch + ': ' + e.message); return { ok: false, err: 'Algo falhou. Veja o log do programa.' }; } });
  const NEED = { ok: false, err: 'Abra o programa como administrador para usar isto.' };

  // ---------- BIOS e anti-cheat ----------
  on('bios:get', async () => { const r = await psx(Bios.SCRIPT); let j = {}; try { j = JSON.parse(r.out); } catch {} j.build = parseInt(require('os').release().split('.')[2]) || 0; return { raw: j, ...Bios.check(j), admin: isAdmin() }; });
  on('bios:reboot', async () => { if (!isAdmin()) return NEED; const r = await runx('shutdown /r /fw /t 5'); return r.ok ? r : { ok: false, err: 'Este PC não aceita reiniciar direto na BIOS. Reinicie e aperte Del ou F2.' }; });

  // ---------- Jogos ----------
  let games = [];
  const readReg = async l => { const r = await ps(readScript(l)); return r.ok ? parseRead(l, r.out) : null; };
  async function twState(exes) { if (!exes.length) return {}; const l = exes.flatMap(e => [{ k: Jogos.LAY, v: e }, { k: Jogos.GPU, v: e }]), v = await readReg(l), o = {}; if (v) exes.forEach((e, i) => { o[e] = Jogos.state(v[i * 2].d, v[i * 2 + 1].d); }); return o; }
  const COV = path.join(app.getPath('userData'), 'capas'), riotExe = d => [path.join(d, 'ShooterGame', 'Binaries', 'Win64', 'VALORANT-Win64-Shipping.exe'), path.join(d, 'Game', 'League of Legends.exe')].find(fs.existsSync) || null;
  const NOEXE = /launch|unins|setup|start_protected|gamelaunchhelper|^steam|^epic|javaw|^game\.exe$|^client\.exe$/i; // nomes que não identificam um jogo só
  on('lib:list', async () => {
    const root = await steamPath(), c = load(), ex = c.gameExe || {}, au = c.libExe || {}; let reg = {}; try { reg = JSON.parse((await psx(Jogos.SREG)).out) || {}; } catch {}
    let l = (root ? Jogos.steamGames(root) : []).concat(Jogos.epicNew(LAD), Jogos.epicGames(PD));
    for (const d of ['C:\\Riot Games\\VALORANT\\live', 'C:\\Riot Games\\League of Legends']) if (fs.existsSync(d)) { const val = /VALORANT/.test(d); l.push({ key: 'riot:' + (val ? 'valorant.live' : 'league_of_legends.live'), store: 'Riot', n: val ? 'VALORANT' : 'League of Legends', dir: d, size: 0, last: 0, exe: riotExe(d) }); }
    const drv = []; for (let i = 67; i <= 90; i++) { const r = String.fromCharCode(i) + ':\\XboxGames'; if (fs.existsSync(r)) drv.push(r); }
    l = l.concat(Jogos.xboxGames(drv), Jogos.regGames(reg), Jogos.robloxGame(LAD)); for (const g of l) if (g.store === 'Riot' && !g.exe) g.exe = riotExe(g.dir);
    const k = new Set(); l = Jogos.dedupe(l.filter(g => !k.has(g.key) && k.add(g.key)));
    for (const m of c.myGames || []) if (fs.existsSync(m.exe) && !l.some(g => g.exe && g.exe.toLowerCase() === m.exe.toLowerCase())) l.push({ key: 'my:' + m.exe, store: 'Adicionado', n: m.n, dir: path.dirname(m.exe), size: 0, last: 0, exe: m.exe });
    for (const g of l) { g.exe = ex[g.key] || g.exe || au[g.key] || null; if (g.exe && !fs.existsSync(g.exe)) g.exe = null; }
    const pl = c.plays || {}; for (const g of l) { const p = pl[g.n]; if (p && p.last > g.last) g.last = p.last; g.play = p ? p.ms : 0; }
    games = l.sort((a, b) => b.last - a.last || a.n.localeCompare(b.n)); setTimeout(findExes, 300);
    const st = await twState(games.filter(g => g.exe).map(g => g.exe));
    return games.map(({ dir, img, uri, ...g }) => ({ ...g, know: !!(g.exe && !NOEXE.test(path.basename(g.exe)) && !game.isOff(path.basename(g.exe))), drive: /^[a-z]:/i.test(dir) ? dir[0].toUpperCase() : '', st: g.exe ? st[g.exe] || null : null }));
  });
  // acha o .exe dos jogos que a loja não informa, um por vez, e ensina todos ao Modo Jogo
  async function findExes() {
    const l = games, add = {}; for (const g of l) if (!g.exe) { await new Promise(r => setTimeout(r, 60)); const e = Jogos.mainExe(g.dir); if (e) { g.exe = e; if (!g.vol) add[g.key] = e; } }
    const lib = {}; for (const g of l) if (g.exe) { const b = path.basename(g.exe).toLowerCase(); if (!NOEXE.test(b)) lib[b] = g.n; }
    const c = load(); if (Object.keys(add).length || JSON.stringify(c.gameLib) !== JSON.stringify(lib)) upd(n => { n.libExe = { ...n.libExe, ...add }; n.gameLib = lib; });
  }
  async function epicWeb(img, key) { // capa do site da Epic, guardada no PC
    if (!img) return null; const f = path.join(COV, key.replace(/\W/g, '_').slice(0, 80)); if (fs.existsSync(f)) return Jogos.imgUri(f);
    let u; try { u = new URL(img.url); } catch { return null; } if (u.protocol !== 'https:' || !/(^|\.)(epicgames\.com|unrealengine\.com|epicgames\.net)$/i.test(u.hostname)) return null; u.searchParams.set('w', '360'); u.searchParams.set('h', '480'); u.searchParams.set('resize', '1');
    try { const r = await net.fetch(u.href, { signal: AbortSignal.timeout(8000) }); if (!r.ok) return null; const b = Buffer.from(await r.arrayBuffer()); if (b.length > 3e6) return null; fs.mkdirSync(COV, { recursive: true }); fs.writeFileSync(f, b); const o = Jogos.imgUri(f); if (!o) fs.rmSync(f, { force: true }); return o; } catch { return null; }
  }
  on('lib:covers', async keys => { const root = await steamPath(), o = {}; for (const k of keys || []) { const g = games.find(x => x.key === k); if (!g) continue; let u = g.app && root ? Jogos.steamCover(root, g.app) : g.img ? Jogos.epicCover(LAD, g.img) || await epicWeb(g.img, g.key) : null, kind = 'cover'; if (!u && g.exe) { kind = 'icon'; try { const i = await app.getFileIcon(g.exe, { size: 'large' }); if (!i.isEmpty()) u = i.toDataURL(); } catch {} } if (u) o[k] = { u, kind }; } return o; });
  on('lib:info', async key => { const g = gameOf(key); if (!g) return { ok: false }; const p = (load().plays || {})[g.n] || {}, o = { ok: true, dir: g.dir, exe: g.exe, size: g.size, ms: p.ms || 0, n: p.n || 0, last: Math.max(p.last || 0, g.last || 0), know: !!(g.exe && game.known(path.basename(g.exe))), off: !!(g.exe && game.isOff(path.basename(g.exe))) }; try { const s = await fs.promises.statfs(g.dir); o.free = s.bavail * s.bsize; o.total = s.blocks * s.bsize; } catch {} return o; });
  on('lib:size', async key => { const g = gameOf(key); if (!g) return 0; if (!g.size) g.size = (await dirStat([g.dir])).size; return g.size; });
  on('lib:folder', async key => { const g = gameOf(key); return g ? { ok: !(await shell.openPath(g.dir)) } : { ok: false }; });
  on('lib:mode', (key, want) => { const g = gameOf(key); if (!g || !g.exe) return { ok: false, err: 'Escolha o .exe do jogo primeiro.' }; const b = path.basename(g.exe).toLowerCase(); game.setOff(b, g.n, !want); return { ok: true }; });
  const gameOf = k => games.find(g => g.key === k);
  on('lib:exe', async (key, pick) => { const g = gameOf(key); if (!g) return { ok: false }; let e = g.exe; if (pick || !e) { if (!pick) e = Jogos.mainExe(g.dir); if (pick) { const r = await dialog.showOpenDialog(win(), { title: fala('Escolha o .exe do jogo'), defaultPath: g.dir, properties: ['openFile'], filters: [{ name: fala('Jogo'), extensions: ['exe'] }] }); if (r.canceled) return { ok: false, cancel: true }; e = r.filePaths[0]; } } if (!e) return { ok: true, exe: null }; g.exe = e; if (pick) upd(c => { c.gameExe = { ...c.gameExe, [key]: e }; }); return { ok: true, exe: e, st: (await twState([e]))[e] || null }; });
  on('lib:tweak', async (key, id, want) => {
    const g = gameOf(key), t = Jogos.TW[id]; if (!g || !g.exe || !t) return { ok: false, err: 'Escolha o .exe do jogo primeiro.' };
    const k = t[0] === 'G' ? Jogos.GPU : Jogos.LAY, l = [{ k, v: g.exe }], cur = await readReg(l); if (!cur) return { ok: false, err: 'Não consegui ler o valor atual, então nada foi alterado.' };
    const nv = t[0] === 'G' ? Jogos.setGpu(cur[0].d, want) : Jogos.setFlag(cur[0].d, t[1], want), r = await regx(restoreArgs({ k, v: g.exe, t: nv ? 'REG_SZ' : null, d: nv }));
    const st = (await twState([g.exe]))[g.exe]; if (!st || st[id] !== want) return { ok: false, err: r.err || 'O Windows não aceitou a mudança.', st };
    upd(c => { const m = c.gameTw || (c.gameTw = {}), s = new Set((m[g.exe] || { on: [] }).on); want ? s.add(id) : s.delete(id); if (s.size) m[g.exe] = { n: g.n, on: [...s] }; else delete m[g.exe]; }); act('games', `${want ? 'Ligou' : 'Desligou'} um ajuste em "${g.n}"`); return { ok: true, st };
  });
  on('lib:mine', () => load().gameTw || {});
  on('lib:undo', async exe => { const m = (load().gameTw || {})[exe]; if (!m) return { ok: true }; for (const id of m.on) { const t = Jogos.TW[id], k = t[0] === 'G' ? Jogos.GPU : Jogos.LAY, cur = await readReg([{ k, v: exe }]); if (!cur) return { ok: false, err: 'Não consegui ler o valor atual.' }; const nv = t[0] === 'G' ? Jogos.setGpu(cur[0].d, false) : Jogos.setFlag(cur[0].d, t[1], false); await regx(restoreArgs({ k, v: exe, t: nv ? 'REG_SZ' : null, d: nv })); } const st = (await twState([exe]))[exe] || {}; if (m.on.some(i => st[i])) return { ok: false, err: 'O Windows não aceitou a mudança.' }; upd(c => { delete c.gameTw[exe]; }); return { ok: true }; });
  on('lib:add', async () => { const r = await dialog.showOpenDialog(win(), { title: fala('Escolha o .exe do jogo'), properties: ['openFile'], filters: [{ name: fala('Jogo'), extensions: ['exe'] }] }); if (r.canceled) return { ok: false, cancel: true }; const e = r.filePaths[0]; upd(c => { c.myGames = (c.myGames || []).filter(x => x.exe !== e).concat({ exe: e, n: path.basename(e, path.extname(e)) }).slice(-40); }); return { ok: true, exe: path.basename(e), n: path.basename(e, path.extname(e)) }; });
const riotClient = () => { try { const j = JSON.parse(fs.readFileSync(path.join(PD, 'Riot Games', 'RiotClientInstalls.json'), 'utf8')); return [j.rc_default, j.rc_live].find(p => p && fs.existsSync(p)); } catch { return null; } };
  const openGame = async g => {
    const [s, id] = [g.key.slice(0, g.key.indexOf(':')), g.key.slice(g.key.indexOf(':') + 1)];
    if (g.app) { await shell.openExternal('steam://rungameid/' + g.app); return { ok: true }; }
    if (s === 'epic') { await shell.openExternal(`com.epicgames.launcher://apps/${encodeURIComponent(g.uri || id)}?action=launch&silent=true`); return { ok: true }; }
    if (s === 'ubisoft') { await shell.openExternal(`uplay://launch/${encodeURIComponent(id)}/0`); return { ok: true }; }
    if (s === 'riot') { const r = riotClient(), m = id.match(/^([a-z_]+)\.([a-z]+)$/i); if (!r || !m) return { ok: false, err: 'Abra este jogo pelo Riot Client.' }; spawn(r, ['--launch-product=' + m[1], '--launch-patchline=' + m[2]], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return { ok: true }; }
    const h = path.join(g.dir, 'gamelaunchhelper.exe'), e = s === 'xbox' && fs.existsSync(h) ? h : g.exe; if (!e) return { ok: false, err: 'Escolha o .exe do jogo primeiro.' };
    const r = await shell.openPath(e); return r ? { ok: false, err: 'O Windows não conseguiu abrir o jogo.' } : { ok: true };
  };
  on('lib:play', async (key, boost) => { const g = gameOf(key); if (!g) return { ok: false }; if (boost) { await game.start({ name: g.n, wait: true }); gameSend(); } const r = await openGame(g); if (!r.ok && boost) { await game.end(); gameSend(); } if (r.ok) act('games', `Abriu "${g.n}"${boost ? ' com o Modo Jogo' : ''}`); return r; });

  // ---------- Limpeza avançada, memória e histórico ----------
  const items = () => Limpeza({ local: LAD, roaming: APPD, win: WD, data: PD });
  on('adv:scan', async () => { const o = []; for (const i of items()) { const s = await dirStat(i.dirs); for (const f of i.files) try { s.size += fs.statSync(f).size; s.count++; } catch {} o.push({ id: i.id, g: i.g, n: i.n, d: i.d || '', y: !!i.y, admin: !!i.admin, ...s }); } return o; });
  on('adv:clean', async ids => { let freed = 0; for (const i of items()) if (ids.includes(i.id)) { const all = async () => (await dirStat(i.dirs)).size + i.files.reduce((s, f) => { try { return s + fs.statSync(f).size; } catch { return s; } }, 0), b = await all(); for (const d of i.dirs) wipe(d); for (const f of i.files) try { fs.rmSync(f, { force: true }); } catch {} freed += Math.max(0, b - await all()); } upd(c => { c.lastClean = Date.now(); c.lastC = { ...c.lastC, adv: Date.now() }; c.freed = (c.freed || []).concat({ t: Date.now(), n: freed }).slice(-200); }); act('clean', `Limpeza avançada: ${(freed / 2 ** 20).toFixed(0)} MB`); return { ok: true, freed }; });
  const EX = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\', HIST = { run: [EX + 'RunMRU'], typed: [EX + 'TypedPaths'], search: [EX + 'WordWheelQuery'], dialogs: [EX + 'ComDlg32\\OpenSavePidlMRU', EX + 'ComDlg32\\LastVisitedPidlMRU'], recent: [EX + 'RecentDocs'] };
  on('hist:clean', async ids => {
    const dir = path.join(app.getPath('userData'), 'backup-registro', new Date().toISOString().replace(/\D/g, '').slice(0, 14)); fs.mkdirSync(dir, { recursive: true }); let n = 0, bad = 0, i = 0;
    for (const id of ids) { for (const k of HIST[id] || []) { if (!(await regx(['query', k])).ok) continue; if (!(await regx(['export', k, path.join(dir, `${id}_${++i}.reg`), '/y'])).ok) { bad++; continue; } (await regx(['delete', k, '/f'])).ok ? n++ : bad++; } if (id === 'recent') wipe(path.join(APPD, 'Microsoft', 'Windows', 'Recent'), f => /\.lnk$/i.test(f)); }
    if (n) act('clean', 'Apagou listas de uso do Windows'); return bad ? { ok: false, err: 'Parte do histórico não foi apagada.' } : { ok: true, n };
  });
  on('hist:folder', () => { const d = path.join(app.getPath('userData'), 'backup-registro'); fs.mkdirSync(d, { recursive: true }); shell.openPath(d); return { ok: true }; });

  // ---------- DNS ----------
  const DNS = { cloudflare: ['1.1.1.1', '1.0.0.1'], google: ['8.8.8.8', '8.8.4.4'], quad9: ['9.9.9.9', '149.112.112.112'], adguard: ['94.140.14.14', '94.140.15.15'] };
  const dnsRead = async () => { const r = await ps("$c=Get-NetIPConfiguration|Where-Object{$_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up'}|Select-Object -First 1;if($c){$g=$c.NetAdapter.InterfaceGuid;$n=[string](Get-ItemProperty ('HKLM:\\SYSTEM\\CurrentControlSet\\Services\\Tcpip\\Parameters\\Interfaces\\'+$g)).NameServer;$s=@((Get-DnsClientServerAddress -InterfaceIndex $c.InterfaceIndex -AddressFamily IPv4).ServerAddresses);@{i=$c.InterfaceIndex;name=$c.InterfaceAlias;manual=$n;now=$s}|ConvertTo-Json -Compress}"); try { return JSON.parse(r.out); } catch { return null; } };
  const dnsOut = d => { if (!d) return { ok: false, err: 'Não encontrei uma conexão ativa.' }; const now = [].concat(d.now || []), cur = !d.manual ? 'auto' : Object.keys(DNS).find(k => DNS[k][0] === now[0]) || 'custom'; return { ok: true, name: d.name, now, cur }; };
  on('dns:get', async () => dnsOut(await dnsRead()));
  on('dns:set', async k => { if (!isAdmin()) return NEED; const d = await dnsRead(); if (!d) return dnsOut(d); if (k !== 'auto' && !DNS[k]) return { ok: false }; const i = parseInt(d.i); const r = await ps(k === 'auto' ? `Set-DnsClientServerAddress -InterfaceIndex ${i} -ResetServerAddresses -ErrorAction Stop` : `Set-DnsClientServerAddress -InterfaceIndex ${i} -ServerAddresses ${DNS[k].map(x => `'${x}'`).join(',')} -ErrorAction Stop`); await runx('ipconfig /flushdns'); const n = dnsOut(await dnsRead()); if (r.ok) act('utils', k === 'auto' ? 'Voltou o DNS para automático' : 'Trocou o DNS'); return r.ok && n.cur === k ? n : { ...n, ok: false, err: 'O Windows não aceitou o DNS.' }; });

  // ---------- Utilitários ----------
  const con = c => run(`start "Luquinhas Boost" cmd /k "${c}"`).then(ok => ({ ok }));
  const U = {
    sfc: [1, () => con('sfc /scannow')], dism: [1, () => con('dism /online /cleanup-image /restorehealth')], chkdsk: [1, () => con('chkdsk C: /scan')],
    audio: [1, async () => { await runx('net stop Audiosrv /y'); await runx('net stop AudioEndpointBuilder /y'); await runx('net start AudioEndpointBuilder'); return runx('net start Audiosrv'); }],
    bt: [1, async () => { await runx('net stop bthserv /y'); return runx('net start bthserv'); }],
    explorer: [0, () => restartExplorer()],
    gpu: [0, async () => { const r = await psx(`Add-Type -Namespace LB -Name K -MemberDefinition '[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,System.UIntPtr e);';$z=[UIntPtr]::Zero;foreach($k in 0x5B,0x11,0x10,0x42){[LB.K]::keybd_event($k,0,0,$z)};foreach($k in 0x42,0x10,0x11,0x5B){[LB.K]::keybd_event($k,0,2,$z)}`); return { ok: r.ok }; }],
    flush: [0, () => runx('ipconfig /flushdns')], renew: [1, async () => { await runx('ipconfig /release'); return runx('ipconfig /renew'); }],
    netreset: [1, async () => { const a = await runx('netsh winsock reset'), b = await runx('netsh int ip reset & exit 0'); return a.ok ? b : a; }],
    trim: [1, async () => { const r = await psx("$ErrorActionPreference='Stop';Get-Volume|Where-Object{$_.DriveType -eq 'Fixed' -and $_.DriveLetter -and $_.FileSystemType -eq 'NTFS'}|ForEach-Object{Optimize-Volume -DriveLetter $_.DriveLetter}", 1800000); return { ok: r.ok, err: r.ok ? '' : 'O Windows não conseguiu otimizar os discos.' }; }],
    cleanmgr: [0, () => run('start cleanmgr').then(ok => ({ ok }))], msinfo: [0, () => run('start msinfo32').then(ok => ({ ok }))], memtest: [0, () => run('start mdsched').then(ok => ({ ok }))], startup: [0, () => shell.openExternal('ms-settings:startupapps').then(() => ({ ok: true }))], storage: [0, () => shell.openExternal('ms-settings:storagesense').then(() => ({ ok: true }))], display: [0, () => shell.openExternal('ms-settings:display-advanced').then(() => ({ ok: true }))],
  };
  const UN = { sfc: 'Verificou os arquivos do sistema', dism: 'Reparou a imagem do Windows', chkdsk: 'Verificou o disco', audio: 'Reiniciou o som', bt: 'Reiniciou o Bluetooth', gpu: 'Reiniciou o driver de vídeo', flush: 'Limpou o cache de DNS', netreset: 'Redefiniu a rede', cleanmgr: 'Abriu a Limpeza de Disco', msinfo: 'Abriu as informações do sistema' };
  on('util:run', async id => { const u = U[id]; if (!u) return { ok: false }; if (u[0] && !isAdmin()) return NEED; const r = await u[1](); if (r.ok) act('utils', UN[id] || 'Usou um utilitário'); return r.ok ? { ok: true } : { ok: false, err: r.err || 'O Windows não concluiu a ação.' }; });

  // ---------- Timer de 0,5 ms (enquanto o programa estiver aberto) ----------
  const TDEF = `Add-Type -Namespace LB -Name T -MemberDefinition '[DllImport("ntdll.dll")]public static extern int NtSetTimerResolution(uint d,bool s,out uint c);[DllImport("ntdll.dll")]public static extern int NtQueryTimerResolution(out uint a,out uint b,out uint c);';$a=[uint32]0;$b=[uint32]0;$c=[uint32]0;`;
  let tp = null;
  const timerOn = () => { if (tp) return; tp = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc(TDEF + `[void][LB.T]::NtQueryTimerResolution([ref]$a,[ref]$b,[ref]$c);[void][LB.T]::NtSetTimerResolution($b,$true,[ref]$c);$p=Get-Process -Id ${process.pid};$p.WaitForExit()`)], { windowsHide: true, stdio: 'ignore' }); tp.on('exit', () => { tp = null; }); tp.on('error', () => { tp = null; }); };
  const timerOff = () => { if (tp) { try { tp.kill(); } catch {} tp = null; } };
  const timerGet = async () => { const r = await psx(TDEF + `[void][LB.T]::NtQueryTimerResolution([ref]$a,[ref]$b,[ref]$c);"$a|$b|$c"`), v = r.out.split('|').map(x => +x / 10000); return { on: !!tp, worst: v[0] || null, best: v[1] || null, cur: v[2] || null, global: await regGet('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\kernel', 'GlobalTimerResolutionRequests') === 1 }; };
  on('timer:get', timerGet);
  on('timer:set', async w => { w ? timerOn() : timerOff(); upd(c => { c.timer = !!w; }); await new Promise(r => setTimeout(r, 1500)); return timerGet(); });

  // ---------- sensor da placa NVIDIA ----------
  const SMI = ['nvidia-smi', 'C:\\Windows\\System32\\nvidia-smi.exe', 'C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe'];
  on('gpu:info', async () => { for (const s of SMI) { const v = (await out(s, ['--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total,driver_version,clocks.gr,power.draw', '--format=csv,noheader,nounits'])).split(/\r?\n/)[0].split(',').map(x => x.trim()); if (v.length >= 6) return { ok: true, name: v[0], temp: +v[1], use: +v[2], mem: +v[3], memT: +v[4], drv: v[5], clk: +v[6] || 0, w: Math.round(+v[7]) || 0 }; } return { ok: false }; });

  return { start: () => { if (load().timer) timerOn(); }, stop: timerOff };
};
