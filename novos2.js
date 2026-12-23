// novos2.js - funções da 1.4.0 no processo principal: histórico, pontos de restauração, registro, limpeza de um clique,
// interrupções (MSI), discos, plano de energia, DNS manual e a parte "Outros" das Configurações.
const { app, ipcMain, dialog, shell } = require('electron'), fs = require('fs'), path = require('path'), os = require('os'), { execFile } = require('child_process');
const Reg = require('./registro');

module.exports = function ({ onLang, restartExplorer, run, runx, ps, psx, out, load, save, log, act, regGet, wipe, dirStat, isAdmin, clearSys, ver, logPath, T }) {
  const NEED = { ok: false, err: 'Abra o programa como administrador para usar isto.' }, UD = app.getPath('userData'), BK = path.join(UD, 'backup-registro');
  const on = (ch, f) => ipcMain.handle(ch, async (_e, ...a) => { try { return await f(...a); } catch (e) { log(ch + ': ' + e.message); return { ok: false, err: 'Algo falhou. Veja o log do programa.' }; } });
  const upd = f => { const c = load(); f(c); save(c); }, regx = a => new Promise(r => execFile('reg', a, { windowsHide: true }, (e, _o, se) => r({ ok: !e, err: e ? String(se || e.message).trim().slice(0, 200) : '' })));
  const J = s => { try { const j = JSON.parse(s); return Array.isArray(j) ? j : j ? [j] : []; } catch { return null; } }, stamp = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14);

  // ---------- histórico ----------
  const lim = () => Date.now() - 30 * 864e5;
  on('act:list', () => { const c = load(); return { acts: (c.acts || []).filter(x => x.t > lim()), freed: (c.freed || []).filter(x => x.t > lim()).reduce((s, x) => s + x.n, 0), last: { ...(c.lastC || {}), any: c.lastClean || null } }; });
  on('act:clear', () => { upd(c => { c.acts = []; c.freed = []; }); return { ok: true }; });
  on('act:add', (k, m) => { if (['bios', 'drivers', 'apps', 'utils'].includes(k)) act(k, m); return { ok: true }; });

  // ---------- pontos de restauração ----------
  on('rp:list', async () => { if (!isAdmin()) return { ...NEED, list: [] }; const r = await ps("[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress -InputObject @(Get-ComputerRestorePoint|ForEach-Object{@{n=[int]$_.SequenceNumber;d=$_.Description;t=[Management.ManagementDateTimeConverter]::ToDateTime($_.CreationTime).ToString('yyyy-MM-ddTHH:mm:ss')}})"), l = J(r.out); return l ? { ok: true, list: l.sort((a, b) => b.n - a.n) } : { ok: false, err: 'Não consegui ler os pontos. A Proteção do Sistema pode estar desligada.', list: [] }; });
  on('rp:go', async n => { if (!isAdmin()) return NEED; if (!Number.isInteger(n)) return { ok: false }; const r = await ps(`$ErrorActionPreference='Stop';Restore-Computer -RestorePoint ${n} -Confirm:$false`); return r.ok ? { ok: true } : { ok: false, err: r.err || 'O Windows não aceitou voltar a esse ponto.' }; });

  // ---------- registro ----------
  let found = [];
  const backup = async (keys, meta) => { // exporta cada chave uma vez; devolve as que ficaram guardadas
    const dir = path.join(BK, stamp()); fs.mkdirSync(dir, { recursive: true }); const ok = new Set(); let i = 0;
    for (const k of keys) if ((await regx(['export', k, path.join(dir, `r${++i}.reg`), '/y'])).ok) ok.add(k);
    fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify({ t: Date.now(), keys: ok.size, ...meta })); return { dir, ok };
  };
  on('reg:scan', async () => { const r = await psx(Reg.SCRIPT), l = Reg.parse(r.out); if (!l) return { ok: false, err: 'Não consegui ler o registro.' }; found = l; return { ok: true, groups: Object.entries(Reg.GROUPS).map(([g, [n, d]]) => ({ g, n, d, items: l.filter(x => x.g === g).map(x => ({ id: x.id, t: x.t, adm: x.k.startsWith('HKLM') })) })) }; });
  on('reg:clean', async ids => {
    const l = found.filter(x => ids.includes(x.id) && (isAdmin() || x.k.startsWith('HKCU'))); if (!l.length) return { ok: true, n: 0 };
    const b = await backup(new Set(l.map(x => x.k)), { n: l.length }); let n = 0;
    for (const x of l) if (b.ok.has(x.k) && (await regx(x.v ? ['delete', x.k, '/v', x.v, '/f'] : ['delete', x.k, '/f'])).ok) n++; // sem cópia guardada, não apaga
    upd(c => { c.lastC = { ...c.lastC, reg: Date.now() }; }); if (n) act('clean', `Limpou ${n} ${n === 1 ? 'entrada' : 'entradas'} do registro`); found = found.filter(x => !ids.includes(x.id));
    return n === l.length ? { ok: true, n } : { ok: false, n, err: `${n} de ${l.length} entradas foram limpas. O resto o Windows não deixou.` };
  });
  const baks = () => { try { return fs.readdirSync(BK).filter(d => /^\d{14}$/.test(d)).sort().reverse().map(d => { let m = {}; try { m = JSON.parse(fs.readFileSync(path.join(BK, d, 'info.json'), 'utf8')); } catch {} const f = fs.readdirSync(path.join(BK, d)).filter(x => x.endsWith('.reg')).length; return { d, t: m.t || Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8), +d.slice(8, 10), +d.slice(10, 12)), n: m.n || null, keys: f }; }).filter(x => x.keys); } catch { return []; } };
  on('reg:baks', baks);
  on('reg:back', async d => { if (!baks().some(b => b.d === d)) return { ok: false }; let bad = 0; for (const f of fs.readdirSync(path.join(BK, d)).filter(x => x.endsWith('.reg'))) if (!(await regx(['import', path.join(BK, d, f)])).ok) bad++; if (!bad) act('clean', 'Devolveu uma cópia do registro'); return bad ? { ok: false, err: isAdmin() ? 'Parte da cópia não voltou.' : 'Parte da cópia pede administrador.' } : { ok: true }; });

  // ---------- memória ----------
  on('ram:clean2', async o => {
    if (!isAdmin()) return NEED; const b = os.freemem(), cmds = [o.work && 2, o.modified && 3, o.standby && 4, o.low && 5].filter(Boolean); if (!cmds.length) return { ok: false, err: 'Marque ao menos uma área.' };
    const r = await psx(`$ErrorActionPreference='Stop';Add-Type -Namespace LB -Name M -MemberDefinition '[DllImport("ntdll.dll")]public static extern int RtlAdjustPrivilege(int p,bool e,bool t,out bool o);[DllImport("ntdll.dll")]public static extern int NtSetSystemInformation(int c,ref int v,int l);';$x=$false;[void][LB.M]::RtlAdjustPrivilege(13,$true,$false,[ref]$x);[void][LB.M]::RtlAdjustPrivilege(5,$true,$false,[ref]$x);foreach($c in ${cmds.join(',')}){$v=[int]$c;$s=[LB.M]::NtSetSystemInformation(80,[ref]$v,4);if($s -ne 0){Write-Output ('ERR '+$s);exit 1}};'OK'`);
    if (!r.ok || !/OK$/.test(r.out)) { log('RAM: ' + r.out); return { ok: false, err: 'O Windows recusou a limpeza da memória.' }; }
    const freed = Math.max(0, os.freemem() - b); upd(c => { c.lastC = { ...c.lastC, ram: Date.now() }; }); act('clean', `Limpou a memória RAM: ${(freed / 2 ** 20).toFixed(0)} MB`); return { ok: true, freed };
  });

  // ---------- interrupções por mensagem (MSI) ----------
  let msi = [];
  const MB = '\\Device Parameters\\Interrupt Management\\MessageSignaledInterruptProperties', EN = 'HKLM\\SYSTEM\\CurrentControlSet\\Enum\\';
  const msiList = async () => { const r = await psx(`$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress -InputObject @(Get-PnpDevice -PresentOnly|Where-Object{$_.InstanceId -like 'PCI\\*' -and $_.Class -in 'Display','Net','MEDIA','USB'}|ForEach-Object{$p='HKLM:\\SYSTEM\\CurrentControlSet\\Enum\\'+$_.InstanceId+'${MB}';if(Test-Path -LiteralPath $p){$v=(Get-ItemProperty -LiteralPath $p).MSISupported;if($null -ne $v){@{id=$_.InstanceId;n=$_.FriendlyName;c=$_.Class;v=[int]$v}}}})`); msi = J(r.out) || []; const o = load().msi || {}; return msi.map(x => ({ ...x, mine: x.id in o })); };
  on('msi:list', msiList);
  on('msi:set', async (id, want) => {
    if (!isAdmin()) return NEED; const x = msi.find(d => d.id === id); if (!x) return { ok: false }; const k = EN + id + MB;
    if (!((load().msi || {})[id])) upd(c => { c.msi = { ...c.msi, [id]: { n: x.n, v: x.v } }; });
    const r = await regx(['add', k, '/v', 'MSISupported', '/t', 'REG_DWORD', '/d', want ? '1' : '0', '/f']), now = await regGet(k, 'MSISupported');
    if (now !== (want ? 1 : 0)) return { ok: false, err: r.err || 'O Windows não aceitou a mudança.' };
    upd(c => { if (c.msi[id].v === now) delete c.msi[id]; }); act('hw', `${want ? 'Ligou' : 'Desligou'} o modo MSI de "${x.n}"`); return { ok: true };
  });

  // ---------- discos ----------
  on('disk:list', async () => { const r = await psx("$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress -Depth 4 -InputObject @(Get-PhysicalDisk|ForEach-Object{$d=$_;$l=@(Get-Partition -DiskNumber $d.DeviceId|Where-Object{$_.DriveLetter}|ForEach-Object{[string]$_.DriveLetter}|Where-Object{(Get-Volume -DriveLetter $_).FileSystemType -in 'NTFS','ReFS'});@{n=$d.FriendlyName;m=[string]$d.MediaType;b=[string]$d.BusType;s=[long]$d.Size;h=[string]$d.HealthStatus;l=$l}})"); return (J(r.out) || []).map(d => ({ ...d, l: [].concat(d.l || []) })); });
  on('disk:opt', async l => { if (!isAdmin()) return NEED; if (!/^[A-Z]$/.test(l)) return { ok: false }; const r = await psx(`$ErrorActionPreference='Stop';Optimize-Volume -DriveLetter ${l}`, 1800000); if (r.ok) act('hw', `Otimizou o disco ${l}:`); return r.ok ? { ok: true } : { ok: false, err: 'O Windows não conseguiu otimizar esse disco.' }; });
  on('input:list', async () => { const r = await psx("[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress -InputObject @(Get-PnpDevice -PresentOnly -Class Mouse,Keyboard -ErrorAction SilentlyContinue|ForEach-Object{@{n=$_.FriendlyName;c=$_.Class}})"); const s = new Set(); return (J(r.out) || []).filter(x => x.n && !s.has(x.n + x.c) && s.add(x.n + x.c)); });

  // ---------- plano de energia e outros utilitários ----------
  const PL = { bal: '381b4222-f694-41f0-9685-ff5bb260df2e', high: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c', save: 'a1841308-3541-4fab-bc81-f71556f20b4a' }, ULT = '7c1b5e30-1b5f-4b1e-9c55-1cc5b0057a11';
  const planGet = async () => { const g = ((await out('powercfg', ['/getactivescheme'])).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [''])[0].toLowerCase(); return { ok: !!g, cur: g === ULT ? 'ult' : Object.keys(PL).find(k => PL[k] === g) || 'other' }; };
  on('plan:get', planGet);
  on('plan:set', async k => { if (!PL[k]) return { ok: false }; let r = await runx('powercfg /setactive ' + PL[k]); if (!r.ok) { await runx(`powercfg -duplicatescheme ${PL[k]} ${PL[k]} & exit 0`); r = await runx('powercfg /setactive ' + PL[k]); } const p = await planGet(); if (p.cur === k) { act('utils', 'Trocou o plano de energia'); return p; } return { ...p, ok: false, err: 'Este PC não aceita esse plano de energia.' }; });
  on('util2:run', async id => {
    if (id === 'release') { if (!isAdmin()) return NEED; const r = await runx('ipconfig /release'); return r.ok ? r : { ok: false, err: 'O Windows não liberou o IP.' }; }
    if (id === 'renew') { if (!isAdmin()) return NEED; const r = await runx('ipconfig /renew'); return r.ok ? r : { ok: false, err: 'O Windows não renovou o IP.' }; }
    if (id === 'ui') { if (isAdmin()) await runx('net stop WSearch /y & net start WSearch & exit 0'); await runx('taskkill /f /im SearchHost.exe & taskkill /f /im StartMenuExperienceHost.exe & taskkill /f /im ShellExperienceHost.exe & exit 0'); return restartExplorer(); }
    if (id === 'devmgr') return { ok: await run('start devmgmt.msc') }; return { ok: false };
  });
  on('dns:custom', async (i4) => { // DNS digitado à mão
    if (!isAdmin()) return NEED; const l = (Array.isArray(i4) ? i4 : []).map(x => String(x).trim()).filter(Boolean); if (!l.length || l.length > 2 || !l.every(x => /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(x))) return { ok: false, err: 'Digite um endereço no formato 1.1.1.1.' };
    const r = await ps(`$ErrorActionPreference='Stop';$c=Get-NetIPConfiguration|Where-Object{$_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up'}|Select-Object -First 1;Set-DnsClientServerAddress -InterfaceIndex $c.InterfaceIndex -ServerAddresses ${l.map(x => `'${x}'`).join(',')}`); await runx('ipconfig /flushdns'); if (r.ok) act('utils', 'Trocou o DNS para ' + l.join(' e ')); return r.ok ? { ok: true } : { ok: false, err: 'O Windows não aceitou o DNS.' };
  });

  // ---------- Configurações > Outros ----------
  const ICON = path.join(UD, 'icons');
  on('cfg:info', async () => ({ baks: baks().length, bakSize: (await dirStat([BK])).size, cache: (await dirStat([ICON])).size + (fs.existsSync(logPath()) ? fs.statSync(logPath()).size : 0), dir: BK, diag: load().diag !== false, tray: load().tray !== false }));
  on('cfg:delbaks', () => { const n = baks().length; wipe(BK); return { ok: true, n }; });
  on('cfg:cache', () => { wipe(ICON); try { fs.rmSync(logPath(), { force: true }); } catch {} for (const f of fs.readdirSync(os.tmpdir())) if (/^luquinhas-boost-upd/i.test(f)) try { fs.rmSync(path.join(os.tmpdir(), f), { recursive: true, force: true }); } catch {} return { ok: true }; });
  on('cfg:sys', () => { clearSys(); return { ok: true }; });
  on('cfg:logs', () => { shell.openPath(UD); return { ok: true }; });
  on('cfg:set', p => { if (p.lang) setImmediate(onLang); upd(c => { if (['pt', 'en', 'es'].includes(p.lang)) c.lang = p.lang; if (typeof p.tray === 'boolean') c.tray = p.tray; if (typeof p.diag === 'boolean') { c.diag = p.diag; if (!p.diag) delete c.use; } }); return { ok: true }; });
  on('cfg:report', async sys => { // nada é enviado: a pessoa salva o arquivo e manda se quiser
    const { filePath } = await dialog.showSaveDialog({ defaultPath: 'relatorio-luquinhas-boost.txt', filters: [{ name: 'Texto', extensions: ['txt'] }] }); if (!filePath) return { ok: false, cancel: true };
    const c = load(), hide = s => String(s).split(os.userInfo().username).join('usuario'); let lg = ''; try { lg = fs.readFileSync(logPath(), 'utf8').split('\n').slice(-120).join('\n'); } catch {}
    const n = i => (T.find(t => t.id === i) || { n: i }).n, l = [`Luquinhas Boost ${ver}`, new Date().toLocaleString('pt-BR'), `Windows ${os.release()}`, `Processador: ${sys && sys.cpu || ''}`, `Placa de vídeo: ${sys && sys.gpu || ''}`, `RAM: ${(os.totalmem() / 2 ** 30).toFixed(0)} GB`, `Administrador: ${isAdmin() ? 'sim' : 'não'}`, '', 'Ajustes ativos pelo programa:', ...(c.applied || []).map(i => '- ' + n(i)), '', 'Últimas ações:', ...(c.acts || []).slice(-40).map(a => new Date(a.t).toLocaleString('pt-BR') + ' ' + a.m), '', 'Erros:', lg];
    fs.writeFileSync(filePath, hide(l.join('\r\n'))); return { ok: true };
  });
};
