const { app, BrowserWindow, ipcMain, shell, dialog, clipboard } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const { exec, execFile, spawn } = require('child_process');
const RISK = require('./risk'), { text, readScript, parseRead, mergeDx, writeCfg } = require('./undo');

// Prioridade abaixo do normal: se o PC estiver no limite (jogando), o jogo sempre tem preferência da CPU.
const lowPriority = () => {
  const P = os.constants.priority.PRIORITY_BELOW_NORMAL, set = pid => { try { os.setPriority(pid, P); } catch {} };
  set(process.pid); try { for (const x of app.getAppMetrics()) set(x.pid); } catch {}
};
const BRAND = 'Luquinhas Boost';
const GITHUB_REPO = 'lucasschwerz/luquinhas-boost'; // usuario/repositorio do GitHub (aviso de atualizacao)
const DISCORD = ''; // cole aqui o link do seu servidor (ex: https://discord.gg/xxxx)

const run = c => new Promise(r => exec(c, { shell: 'cmd.exe', windowsHide: true }, e => r(!e)));
const ps = c => new Promise(r => execFile('powershell', ['-NoProfile', '-Command', c], { windowsHide: true, maxBuffer: 1 << 26 },
  (e, o, se) => r({ ok: !e, out: (o || '').trim(), err: ((se || '') + '').trim().split(/\r?\n/)[0].slice(0, 200) })));

// Reinicia o Explorador. O Windows costuma reabrir sozinho; se não reabrir em 3 s, abre solto, sem ficar preso ao programa
// ("start explorer.exe" herdava a saída do comando, e o ajuste podia ficar carregando para sempre).
const restartExplorer = async () => {
  await run('taskkill /f /im explorer.exe & exit 0');
  for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 500)); if (/explorer\.exe/i.test(await out('tasklist', ['/fi', 'imagename eq explorer.exe', '/fo', 'csv', '/nh']))) return { ok: true }; }
  try { const p = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), [], { detached: true, stdio: 'ignore' }); p.on('error', () => {}); p.unref(); } catch {}
  return { ok: true };
};
const runx = c => new Promise(r => exec(c, { shell: 'cmd.exe', windowsHide: true, maxBuffer: 1 << 22, encoding: 'buffer' }, (e, so, se) => r({ ok: !e, err: e ? (text(se) || text(so) || e.message || '').trim().split(/\r?\n/)[0].slice(0, 200) : '' })));
const logPath = () => path.join(app.getPath('userData'), 'log.txt');
const log = msg => { if (load().diag === false) return; try { fs.appendFileSync(logPath(), new Date().toISOString() + ' ' + msg + '\n'); } catch {} };
const out = (c, a) => new Promise(r => execFile(c, a, { windowsHide: true, maxBuffer: 1 << 24, encoding: 'buffer' }, (e, o) => r(e ? '' : text(o))));
const regGet = (k, v) => new Promise(r => execFile('reg', ['query', k, '/v', v], { windowsHide: true }, (e, o) => {
  if (e) return r(null);
  const x = String(o).match(/REG_(\w+)\s+(.*?)\s*$/m); if (!x) return r(null);
  r(x[1] === 'DWORD' ? parseInt(x[2], 16) : x[2].trim());
}));
const regHas = k => new Promise(r => execFile('reg', ['query', k], { windowsHide: true }, e => r(!e)));
const cfgPath = () => path.join(app.getPath('userData'), 'cfg.json');
const load = () => { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch { return {}; } };
const fala = require('./fala')(() => load());
const save = c => { try { fs.writeFileSync(cfgPath(), JSON.stringify(c)); } catch {} };
// histórico de 30 dias da aba Restaurar. sec: rp opt hw bios clean games drivers apps utils
const act = (sec, m, auto) => { const c = load(), lim = Date.now() - 30 * 864e5; c.acts = (c.acts || []).filter(x => x.t > lim).concat({ t: Date.now(), k: sec, m: String(m).slice(0, 160), ...(auto ? { a: 1 } : {}) }).slice(-600); save(c); };
// 1.4.0: "Rede" e "Arquivos e extensões" viraram dois ajustes cada. Quem já usava continua podendo desfazer, agora em separado.
function migrate() {
  const c = load(), S = { network: ['netopt', 'delivery', x => /SystemProfile/i.test(x.k)], showfiles: ['hidden', 'showext', x => x.v === 'Hidden'] }; let ch = 0;
  for (const [o, [a, b, f]] of Object.entries(S)) { const g = (c.orig || {})[o]; if (!(c.applied || []).includes(o) || !g || !g.reg) continue; c.applied = c.applied.filter(i => i !== o).concat(a, b); c.orig[a] = { reg: g.reg.filter(f) }; c.orig[b] = { reg: g.reg.filter(x => !f(x)) }; delete c.orig[o]; ch = 1; }
  const ok = (c.applied || []).filter(i => T.some(t => t.id === i)); if (c.applied && ok.length !== c.applied.length) { c.applied = ok; ch = 1; } // ajustes que não existem mais
  if (ch) save(c);
}

function wipe(dir, filter = () => true) {
  try { for (const f of fs.readdirSync(dir)) if (filter(f)) try { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); } catch {} } catch {}
  return true;
}
// verdadeiro se nada ali dentro mudou no último dia
function stale(p) { try { const s = fs.lstatSync(p); if (Date.now() - s.mtimeMs <= 864e5) return false; return !s.isDirectory() || fs.readdirSync(p).every(f => stale(path.join(p, f))); } catch { return false; } }
const clean = {
  // old: só o que não muda há mais de 1 dia, para não apagar o que um programa aberto ou uma instalação ainda usa
  temp: async old => { const f = old !== true ? undefined : d => n => stale(path.join(d, n)); for (const d of [os.tmpdir(), 'C:\\Windows\\Temp']) wipe(d, f && f(d)); return true; },
  prefetch: async () => wipe('C:\\Windows\\Prefetch'),
  bin: async () => (await ps('Clear-RecycleBin -Force -ErrorAction SilentlyContinue')).ok,
  wu: async () => { await run('net stop wuauserv'); wipe('C:\\Windows\\SoftwareDistribution\\Download'); return run('net start wuauserv'); },
  thumbs: async () => wipe(path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Windows\\Explorer'), f => /^thumbcache_.*\.db$/i.test(f)),
  wer: async () => { for (const d of WER()) wipe(d); return true; },
  dopt: async () => (await ps('Delete-DeliveryOptimizationCache -Force -ErrorAction Stop')).ok,
};
const WER = () => [process.env.ProgramData || 'C:\\ProgramData', process.env.LOCALAPPDATA || ''].filter(Boolean).flatMap(b => ['ReportArchive', 'ReportQueue'].map(x => path.join(b, 'Microsoft', 'Windows', 'WER', x)));

const R = (k, v, t, d) => `reg add "${k}" /v "${v}" /t ${t} /d ${d} /f`;
const D = (k, v) => `reg delete "${k}" ${v ? '/v "' + v + '" ' : ''}/f & exit 0`;
const CU = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\';
const MS = 'HKCU\\Control Panel\\Mouse', AC = 'HKCU\\Control Panel\\Accessibility\\';
const DC = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection';
const CP = 'HKCU\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot';

const GB = 'HKCU\\Software\\Microsoft\\GameBar', GCS = 'HKCU\\System\\GameConfigStore', GDVR = CU + 'GameDVR';
const EXA = CU + 'Explorer\\Advanced', VFX = CU + 'Explorer\\VisualEffects', CDM = CU + 'ContentDeliveryManager';
const SYSP = 'HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile', GAMES = SYSP + '\\Tasks\\Games';
const GD = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers';
const DGKEY = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity';
const DOK = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization', CC = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\CloudContent', OD = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive';
const UGP = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', CTX = 'HKCU\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}';
const APPD = process.env.APPDATA || '', LAD = process.env.LOCALAPPDATA || '';
const win11 = c => c.build >= 22000 ? null : 'Disponível só no Windows 11.';
const psr = async (c, bad) => { const r = await ps(c); return { ok: r.ok, err: r.ok ? '' : (bad || r.err || 'Falhou') }; };
const steamPath = async () => { const p = await regGet('HKCU\\Software\\Valve\\Steam', 'SteamPath'); return p ? String(p).replace(/\//g, '\\') : null; };
const discordCfg = () => path.join(APPD, 'discord', 'settings.json');
const discordJson = () => fs.existsSync(discordCfg()) ? JSON.parse(fs.readFileSync(discordCfg(), 'utf8')) : {}; // arquivo ilegível = erro, para não apagar as configurações da pessoa
const setDiscordHW = v => { if (!fs.existsSync(path.dirname(discordCfg()))) return v !== false ? { ok: true } : { ok: false, err: 'O Discord não está instalado neste PC.' }; try { const f = discordCfg(), j = discordJson(); if (v === null) delete j.enableHardwareAcceleration; else j.enableHardwareAcceleration = v; fs.writeFileSync(f, JSON.stringify(j, null, 2)); return { ok: true }; } catch { return { ok: false, err: 'Não consegui editar o settings.json do Discord.' }; } };

const regSet = (k, v, t, d) => new Promise(r => execFile('reg', ['add', k, '/v', v, '/t', t, '/d', d, '/f'], { windowsHide: true }, (e, _o, se) => r({ ok: !e, err: e ? String(se || e.message).trim().slice(0, 200) : '' })));
const setDx = v => async () => regSet(UGP, 'DirectXUserGlobalSettings', 'REG_SZ', mergeDx(await regGet(UGP, 'DirectXUserGlobalSettings'), 'SwapEffectUpgradeEnable', v));
const SVCS = ['DiagTrack', 'Fax', 'RemoteRegistry', 'MapsBroker', 'RetailDemo', 'dmwappushservice', 'WerSvc'], SVK = 'HKLM\\SYSTEM\\CurrentControlSet\\Services\\';
// Efeitos visuais pela mesma chamada que o painel do Windows usa, para valer na hora e aparecer certo lá. Ordem dos 12 valores:
// caixas de combinação, animação dentro das janelas, itens de menu, dicas, menus, sombra das janelas, sombra do ponteiro, rolagem de listas, conteúdo ao arrastar, animação de janelas, suavização das letras, tipo da suavização (2 = ClearType)
const DWMK = 'HKCU\\Software\\Microsoft\\Windows\\DWM', FX_ON = '0,0,0,0,0,0,0,0,0,0,1,2', FX_OFF = '1,1,1,1,1,1,1,1,1,1,1,2', FXCS = `using System;using System.Runtime.InteropServices;public static class LBFX{
[DllImport("user32.dll",EntryPoint="SystemParametersInfoW")]static extern bool G(uint a,uint u,ref int p,uint f);
[DllImport("user32.dll",EntryPoint="SystemParametersInfoW")]static extern bool S(uint a,uint u,IntPtr p,uint f);
[DllImport("user32.dll",EntryPoint="SystemParametersInfoW")]static extern bool N(uint a,uint u,int[] p,uint f);
static uint[] C={0x1004,0x1042,0x1014,0x1016,0x1002,0x1024,0x101A,0x1006,0x26,0x48,0x4A,0x200A};
public static string Get(){string o="";for(int i=0;i<12;i++){int v=0;bool k;if(i==9){int[] n={8,0};k=N(C[i],8,n,0);v=n[1];}else k=G(C[i],0,ref v,0);if(!k)return "ERR";o+=(i>0?",":"")+(i<11?(v!=0?1:0):v);}return o;}
public static string Set(string s){string[] p=s.Split((char)44);bool ok=true;for(int i=0;i<12;i++){if(p[i]=="-")continue;int v=int.Parse(p[i]);uint f=(uint)(i>=9?3:1);if(i==9)ok&=N(0x49,8,new int[]{8,v},f);else if(i==8)ok&=S(0x25,(uint)v,IntPtr.Zero,f);else if(i==10)ok&=S(0x4B,(uint)v,IntPtr.Zero,f);else ok&=S(C[i]+1,0,new IntPtr(v),f);}return ok?"OK":"ERR";}}`;
const fxRun = async c => (await wt.ps(`Add-Type -TypeDefinition '${FXCS}';${c}`)).out.trim(), fxGet = async () => { const v = await fxRun('[LBFX]::Get()'); return /^[01](,\d+){11}$/.test(v) ? v : null; };
const fxSet = async v => /^[-\d](,[-\d]+){11}$/.test(v) && await fxRun(`[LBFX]::Set('${v}')`) === 'OK' ? { ok: true } : { ok: false, err: 'O Windows não aceitou a mudança dos efeitos visuais.' };
const svcCapOf = async l => { const o = {}; for (const s of l) { const st = await regGet(SVK + s, 'Start'); if (st !== null) o[s] = st === 2 && await regGet(SVK + s, 'DelayedAutostart') === 1 ? 'delayed-auto' : { 2: 'auto', 3: 'demand', 4: 'disabled' }[st]; } return Object.keys(o).length ? o : null; }, svcCap = () => svcCapOf(SVCS);
const svcRes = async o => { let err = ''; for (const [s, m] of Object.entries(o)) if (m && await regGet(SVK + s, 'Start') !== null) { /* serviço que este Windows não tem: nada a devolver */ const r = await runx(`sc config ${s} start= ${m}`); if (!r.ok) err = err || r.err || 'Falhou'; } return { ok: !err, err }; };

// cap/res: guarda e devolve o que não é valor simples do registro. keys: valores que uma função altera. offMore: passos extras ao desfazer.
// O que cada ajuste ganha e perde está em risk.js.
const T = [
  { id: 'power', fps: 1, star: 1, n: 'Plano de Energia Alto Desempenho', d: 'Mantém a CPU em clock máximo durante as partidas.', c: ['Desempenho'],
    chkFn: async () => /8c5e7fda/i.test(await out('powercfg', ['/getactivescheme'])),
    cap: async () => game.originalPlan() || ((await out('powercfg', ['/getactivescheme'])).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [null])[0], res: g => runx('powercfg /setactive ' + g),
    on: ['powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'], off: ['powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e'] },
  { id: 'gamemode', fps: 1, star: 1, n: 'Ativar Modo de Jogo', d: 'Prioriza o jogo e reduz interferência do Windows.', c: ['Desempenho'], chk: [[GB, 'AutoGameModeEnabled', 1]],
    on: [R(GB, 'AutoGameModeEnabled', 'REG_DWORD', 1)], off: [R(GB, 'AutoGameModeEnabled', 'REG_DWORD', 0)] },
  { id: 'dvr', fps: 1, star: 1, n: 'Desativar Game DVR / Captura', d: 'Desliga a gravação em segundo plano da Xbox Game Bar.', c: ['Desempenho', 'Privacidade'], chk: [[GCS, 'GameDVR_Enabled', 0], [GDVR, 'AppCaptureEnabled', 0]],
    on: [R(GCS, 'GameDVR_Enabled', 'REG_DWORD', 0), R(GDVR, 'AppCaptureEnabled', 'REG_DWORD', 0)], off: [R(GCS, 'GameDVR_Enabled', 'REG_DWORD', 1), R(GDVR, 'AppCaptureEnabled', 'REG_DWORD', 1)] },
  { id: 'mouse', star: 1, n: 'Desativar Aceleração do Mouse', d: 'Mira consistente. Vale após reiniciar a sessão do Windows.', c: ['Desempenho'], chk: [[MS, 'MouseSpeed', '0'], [MS, 'MouseThreshold1', '0'], [MS, 'MouseThreshold2', '0']],
    on: [R(MS, 'MouseSpeed', 'REG_SZ', 0), R(MS, 'MouseThreshold1', 'REG_SZ', 0), R(MS, 'MouseThreshold2', 'REG_SZ', 0)],
    off: [R(MS, 'MouseSpeed', 'REG_SZ', 1), R(MS, 'MouseThreshold1', 'REG_SZ', 6), R(MS, 'MouseThreshold2', 'REG_SZ', 10)] },
  { id: 'sticky', star: 1, n: 'Bloquear Pop-ups de Teclas de Aderência', d: 'Chega de janela do Shift atrapalhando no meio do round.', c: ['Desempenho'], chk: [[AC + 'StickyKeys', 'Flags', '506']],
    on: [R(AC + 'StickyKeys', 'Flags', 'REG_SZ', 506), R(AC + 'Keyboard Response', 'Flags', 'REG_SZ', 122), R(AC + 'ToggleKeys', 'Flags', 'REG_SZ', 58)],
    off: [R(AC + 'StickyKeys', 'Flags', 'REG_SZ', 510), R(AC + 'Keyboard Response', 'Flags', 'REG_SZ', 126), R(AC + 'ToggleKeys', 'Flags', 'REG_SZ', 62)] },
  { id: 'hags', fps: 1, admin: 1, reboot: 1, n: 'Ativar Agendamento de GPU por Hardware (HAGS)', d: 'Deixa a GPU gerenciar a própria memória de vídeo. Exige reinício.', c: ['Desempenho'],
    chkFn: async () => (await hags()).on, compat: async () => Hags.why(await hags()),
    on: [R(GD, 'HwSchMode', 'REG_DWORD', 2)], off: [R(GD, 'HwSchMode', 'REG_DWORD', 1)] },
  { id: 'winmode', fps: 1, n: 'Otimizar Jogos em Janela e Sem Bordas', d: 'Ativa as otimizações do Windows 11 para jogos em janela (22H2 ou mais novo).', c: ['Desempenho'],
    compat: c => c.build >= 22621 ? null : 'Exige Windows 11 22H2 ou mais novo.',
    chkFn: async () => /SwapEffectUpgradeEnable=1/.test(String(await regGet(UGP, 'DirectXUserGlobalSettings') || '')),
    keys: [{ k: UGP, v: 'DirectXUserGlobalSettings', to: 'SwapEffectUpgradeEnable=1;' }], on: [setDx(1)], off: [setDx(0)] },
  { id: 'gamesgen', fps: 1, star: 1, admin: 1, n: 'Otimizações Gerais para Jogos (prioridade multimídia)', d: 'Dá prioridade de CPU/GPU às tarefas de jogo no agendador multimídia do Windows.', c: ['Desempenho'], chk: [[SYSP, 'SystemResponsiveness', 10], [GAMES, 'Priority', 6]],
    on: [R(SYSP, 'SystemResponsiveness', 'REG_DWORD', 10), R(GAMES, 'GPU Priority', 'REG_DWORD', 8), R(GAMES, 'Priority', 'REG_DWORD', 6), R(GAMES, 'Scheduling Category', 'REG_SZ', 'High'), R(GAMES, 'SFIO Priority', 'REG_SZ', 'High')],
    off: [R(SYSP, 'SystemResponsiveness', 'REG_DWORD', 20), R(GAMES, 'GPU Priority', 'REG_DWORD', 8), R(GAMES, 'Priority', 'REG_DWORD', 2), R(GAMES, 'Scheduling Category', 'REG_SZ', 'Medium'), R(GAMES, 'SFIO Priority', 'REG_SZ', 'Normal')] },
  { id: 'bgapps', fps: 1, n: 'Bloquear Apps em Segundo Plano', d: 'Libera CPU e RAM impedindo apps de rodarem escondidos.', c: ['Desempenho'], chk: [[CU + 'BackgroundAccessApplications', 'GlobalUserDisabled', 1]],
    on: [R(CU + 'BackgroundAccessApplications', 'GlobalUserDisabled', 'REG_DWORD', 1)], off: [R(CU + 'BackgroundAccessApplications', 'GlobalUserDisabled', 'REG_DWORD', 0)] },
  { id: 'visualfx', fps: 1, n: 'Desativar Animações e Efeitos Visuais', d: 'Desliga animações, sombras e efeitos do Windows. Continuam só as letras suaves e as miniaturas de fotos. Reinicie a sessão para valer tudo.', c: ['Desempenho', 'Aparência'],
    chkFn: async () => { const v = await regGet(VFX, 'VisualFXSetting'); return (v === 3 || v === 2) && await regGet(EXA, 'TaskbarAnimations') === 0; }, // 2 = como a 1.4.1 e anteriores deixavam
    cap: fxGet, res: fxSet,
    on: [R(VFX, 'VisualFXSetting', 'REG_DWORD', 3), R('HKCU\\Control Panel\\Desktop\\WindowMetrics', 'MinAnimate', 'REG_SZ', 0), R(EXA, 'TaskbarAnimations', 'REG_DWORD', 0), R(EXA, 'ListviewAlphaSelect', 'REG_DWORD', 0), R(EXA, 'ListviewShadow', 'REG_DWORD', 0), R(EXA, 'IconsOnly', 'REG_DWORD', 0), R(DWMK, 'EnableAeroPeek', 'REG_DWORD', 0), R(DWMK, 'AlwaysHibernateThumbnails', 'REG_DWORD', 0), () => fxSet(FX_ON)],
    off: [R(VFX, 'VisualFXSetting', 'REG_DWORD', 0), R('HKCU\\Control Panel\\Desktop\\WindowMetrics', 'MinAnimate', 'REG_SZ', 1), R(EXA, 'TaskbarAnimations', 'REG_DWORD', 1), R(EXA, 'ListviewAlphaSelect', 'REG_DWORD', 1), R(EXA, 'ListviewShadow', 'REG_DWORD', 1), R(EXA, 'IconsOnly', 'REG_DWORD', 0), R(DWMK, 'EnableAeroPeek', 'REG_DWORD', 1), R(DWMK, 'AlwaysHibernateThumbnails', 'REG_DWORD', 0), () => fxSet(FX_OFF)] },
  { id: 'transp', fps: 1, n: 'Desativar Transparências', d: 'Interface do Windows mais leve.', c: ['Aparência', 'Desempenho'], chk: [[CU + 'Themes\\Personalize', 'EnableTransparency', 0]],
    on: [R(CU + 'Themes\\Personalize', 'EnableTransparency', 'REG_DWORD', 0)], off: [R(CU + 'Themes\\Personalize', 'EnableTransparency', 'REG_DWORD', 1)] },
  { id: 'network', admin: 1, n: 'Otimizações de Rede', d: 'Remove o limite de rede do agendador multimídia, desliga o envio de atualizações para outros PCs (Delivery Optimization) e limpa o cache de DNS.', c: ['Desempenho'],
    chk: [[SYSP, 'NetworkThrottlingIndex', 4294967295], [DOK, 'DODownloadMode', 0]],
    on: [R(SYSP, 'NetworkThrottlingIndex', 'REG_DWORD', 4294967295), R(DOK, 'DODownloadMode', 'REG_DWORD', 0), 'ipconfig /flushdns'], off: [R(SYSP, 'NetworkThrottlingIndex', 'REG_DWORD', 10), D(DOK, 'DODownloadMode')] },
  { id: 'ntfs', admin: 1, n: 'Otimizar NTFS', d: 'Desativa o registro de "último acesso" dos arquivos, o que reduz escritas no disco.', c: ['Desempenho'],
    chkFn: async () => { const m = (await out('fsutil', ['behavior', 'query', 'disablelastaccess'])).match(/=\s*(\d)/); return m ? (m[1] === '1' || m[1] === '3') : null; },
    cap: async () => ((await out('fsutil', ['behavior', 'query', 'disablelastaccess'])).match(/=\s*(\d)/) || [0, null])[1], res: v => runx('fsutil behavior set disablelastaccess ' + v),
    on: ['fsutil behavior set disablelastaccess 1'], off: ['fsutil behavior set disablelastaccess 2'] },
  { id: 'services', fps: 1, admin: 1, n: 'Desligar Serviços Pouco Usados', d: 'Desativa Fax, Registro Remoto, Mapas, Modo Demonstração, Relatório de Erros e telemetria (DiagTrack).', c: ['Desempenho', 'Privacidade'],
    chkFn: async () => /DISABLED/i.test(await out('sc', ['qc', 'DiagTrack'])),
    svcs: SVCS, cap: svcCap, res: svcRes,
    on: ['sc config DiagTrack start= disabled', 'sc stop DiagTrack & exit 0', 'sc config Fax start= disabled & exit 0', 'sc config RemoteRegistry start= disabled & exit 0', 'sc config MapsBroker start= disabled & exit 0', 'sc config RetailDemo start= disabled & exit 0', 'sc config dmwappushservice start= disabled & exit 0', 'sc config WerSvc start= disabled & exit 0'],
    off: ['sc config DiagTrack start= auto', 'sc config Fax start= demand & exit 0', 'sc config RemoteRegistry start= disabled & exit 0', 'sc config MapsBroker start= delayed-auto & exit 0', 'sc config RetailDemo start= demand & exit 0', 'sc config dmwappushservice start= demand & exit 0', 'sc config WerSvc start= demand & exit 0'] },
  { id: 'privacy', admin: 1, n: 'Privacidade (telemetria, anúncios e Copilot)', d: 'Reduz a telemetria, desliga o ID de publicidade e desativa o Copilot.', c: ['Privacidade'],
    chk: [[DC, 'AllowTelemetry', 0], [CU + 'AdvertisingInfo', 'Enabled', 0], [CP, 'TurnOffWindowsCopilotFeature', 1]],
    on: [R(DC, 'AllowTelemetry', 'REG_DWORD', 0), R(CU + 'AdvertisingInfo', 'Enabled', 'REG_DWORD', 0), R(CP, 'TurnOffWindowsCopilotFeature', 'REG_DWORD', 1)],
    off: [D(DC, 'AllowTelemetry'), R(CU + 'AdvertisingInfo', 'Enabled', 'REG_DWORD', 1), D(CP, 'TurnOffWindowsCopilotFeature')] },
  { id: 'ads', admin: 1, n: 'Anúncios e Bloatware (bloqueia reinstalação)', d: 'Desliga anúncios e sugestões do Windows e impede que apps promovidos voltem a se instalar. Para remover os apps já instalados, use Apps → Bloatware.', c: ['Privacidade'],
    chk: [[CDM, 'SystemPaneSuggestionsEnabled', 0], [CC, 'DisableWindowsConsumerFeatures', 1]],
    on: ['SystemPaneSuggestionsEnabled', 'SubscribedContent-338388Enabled', 'SubscribedContent-338389Enabled', 'SubscribedContent-353694Enabled', 'SubscribedContent-353696Enabled', 'SoftLandingEnabled', 'RotatingLockScreenOverlayEnabled'].map(v => R(CDM, v, 'REG_DWORD', 0)).concat([R(CC, 'DisableWindowsConsumerFeatures', 'REG_DWORD', 1)]),
    off: ['SystemPaneSuggestionsEnabled', 'SubscribedContent-338388Enabled', 'SubscribedContent-338389Enabled', 'SubscribedContent-353694Enabled', 'SubscribedContent-353696Enabled', 'SoftLandingEnabled', 'RotatingLockScreenOverlayEnabled'].map(v => R(CDM, v, 'REG_DWORD', 1)).concat([D(CC, 'DisableWindowsConsumerFeatures')]) },
  { id: 'showfiles', n: 'Mostrar Arquivos Ocultos e Extensões', d: 'Exibe arquivos ocultos e as extensões (.exe, .cfg...). Abra as janelas de novo para valer.', c: ['Aparência'], chk: [[EXA, 'Hidden', 1], [EXA, 'HideFileExt', 0]],
    on: [R(EXA, 'Hidden', 'REG_DWORD', 1), R(EXA, 'HideFileExt', 'REG_DWORD', 0)], off: [R(EXA, 'Hidden', 'REG_DWORD', 2), R(EXA, 'HideFileExt', 'REG_DWORD', 1)] },
  { id: 'ctxmenu', n: 'Menu de Contexto Clássico (Windows 11)', d: 'Volta o menu do botão direito completo. Reinicia o Explorador de Arquivos (a barra pisca).', c: ['Aparência'], compat: win11,
    chkFn: () => regHas(CTX + '\\InprocServer32'),
    on: ['reg add "' + CTX + '\\InprocServer32" /ve /d "" /f', restartExplorer], off: ['reg delete "' + CTX + '" /f', restartExplorer] },
  { id: 'taskbar', n: 'Barra de Tarefas à Esquerda', d: 'Alinha os ícones à esquerda (Windows 11).', c: ['Aparência'], compat: win11, chk: [[EXA, 'TaskbarAl', 0]],
    on: [R(EXA, 'TaskbarAl', 'REG_DWORD', 0)], off: [R(EXA, 'TaskbarAl', 'REG_DWORD', 1)] },
  { id: 'hibernate', admin: 1, n: 'Desativar Hibernação', d: 'Remove o arquivo de hibernação e libera espaço no disco.', c: ['Desempenho'], chk: [['HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power', 'HibernateEnabled', 0]],
    cap: async () => await regGet('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power', 'HibernateEnabled') === 0 ? 'off' : 'on', res: v => runx('powercfg /h ' + v),
    on: ['powercfg /h off'], off: ['powercfg /h on'] },
  { id: 'steam', n: 'Otimizar Steam (biblioteca e interface)', d: 'Limpa o cache da interface/biblioteca e remove a Steam da inicialização.', c: ['Desempenho'],
    compat: async () => (await steamPath()) ? null : 'Steam não encontrada neste PC.',
    chkFn: async () => (await regGet(CU + 'Run', 'Steam')) === null,
    on: ['taskkill /f /im steam.exe & exit 0', 'taskkill /f /im steamwebhelper.exe & exit 0',
      async () => { for (const d of ['Steam\\htmlcache', 'Steam\\appcache\\httpcache']) wipe(path.join(LAD, d)); const s = await steamPath(); if (s) wipe(path.join(s, 'appcache', 'httpcache')); return { ok: true }; }, D(CU + 'Run', 'Steam')],
    off: [async () => { const s = await steamPath(); if (!s) return { ok: false, err: 'Steam não encontrada.' }; return runx(`reg add "${CU}Run" /v Steam /t REG_SZ /d "\\"${s}\\steam.exe\\" -silent" /f`); }] },
  { id: 'discord', n: 'Otimizar Discord', d: 'Desliga a aceleração de hardware, limpa o cache e tira da inicialização.', c: ['Desempenho'],
    compat: () => fs.existsSync(path.join(APPD, 'discord')) ? null : 'Discord não encontrado neste PC.',
    chkFn: async () => { try { return JSON.parse(fs.readFileSync(discordCfg(), 'utf8')).enableHardwareAcceleration === false; } catch { return false; } },
    cap: async () => { const v = discordJson().enableHardwareAcceleration; return { v: v === undefined ? null : v }; }, res: async o => { await runx('taskkill /f /im Discord.exe & exit 0'); return setDiscordHW(o.v); },
    on: ['taskkill /f /im Discord.exe & exit 0', async () => { const r = setDiscordHW(false); for (const d of ['Cache', 'Code Cache', 'GPUCache']) wipe(path.join(APPD, 'discord', d)); return r; }, D(CU + 'Run', 'Discord')],
    off: [async () => setDiscordHW(true)] },
  { id: 'onedrive', admin: 1, n: 'Remover OneDrive por Completo', d: 'Desinstala o OneDrive e bloqueia a sincronização. Para desfazer, reinstala pelo winget.', c: ['Crítico'],
    chkFn: async () => !fs.existsSync(path.join(LAD, 'Microsoft', 'OneDrive', 'OneDrive.exe')) && !fs.existsSync('C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe'),
    on: ['taskkill /f /im OneDrive.exe & exit 0', 'if exist "%SystemRoot%\\SysWOW64\\OneDriveSetup.exe" ("%SystemRoot%\\SysWOW64\\OneDriveSetup.exe" /uninstall) else ("%SystemRoot%\\System32\\OneDriveSetup.exe" /uninstall)', R(OD, 'DisableFileSyncNGSC', 'REG_DWORD', 1)],
    offMore: ['winget install -e --id Microsoft.OneDrive --silent --accept-package-agreements --accept-source-agreements'],
    off: [D(OD, 'DisableFileSyncNGSC'), 'winget install -e --id Microsoft.OneDrive --silent --accept-package-agreements --accept-source-agreements'] },
  { id: 'defender', admin: 1, n: 'Desativar Proteção em Tempo Real do Defender', d: 'Desliga o monitoramento em tempo real do Microsoft Defender.', c: ['Desempenho', 'Crítico'],
    chkFn: async () => { const o = (await ps('(Get-MpComputerStatus).RealTimeProtectionEnabled')).out; return o === 'False' ? true : o === 'True' ? false : null; },
    on: [async () => { await ps('Set-MpPreference -DisableRealtimeMonitoring $true'); const o = (await ps('(Get-MpPreference).DisableRealtimeMonitoring')).out; return o === 'True' ? { ok: true } : { ok: false, err: 'O Windows bloqueou (Proteção contra Adulteração ativa?).' }; }],
    off: [async () => psr('Set-MpPreference -DisableRealtimeMonitoring $false')] },
  { id: 'pagefile', admin: 1, reboot: 1, n: 'Desativar Memória Virtual (paginação)', d: 'Remove o arquivo de paginação (pagefile.sys). Exige reinício.', c: ['Desempenho', 'Crítico'],
    compat: c => c.ram >= 15.5 ? null : 'Bloqueado: menos de 16 GB de RAM.',
    chkFn: async () => (await ps('$cs=Get-CimInstance Win32_ComputerSystem;$n=@(Get-CimInstance Win32_PageFileSetting).Count;if(-not $cs.AutomaticManagedPagefile -and $n -eq 0){"1"}else{"0"}')).out === '1',
    on: [() => psr('$cs=Get-CimInstance Win32_ComputerSystem;if($cs.AutomaticManagedPagefile){Set-CimInstance -InputObject $cs -Property @{AutomaticManagedPagefile=$false}};Get-CimInstance Win32_PageFileSetting|Remove-CimInstance')],
    off: [() => psr('$cs=Get-CimInstance Win32_ComputerSystem;Set-CimInstance -InputObject $cs -Property @{AutomaticManagedPagefile=$true}')] },
  { id: 'memint', admin: 1, reboot: 1, n: 'Desativar Integridade da Memória (Isolamento de Núcleo)', d: 'Desliga a proteção HVCI do Windows. Exige reinício.', c: ['Desempenho', 'Crítico'],
    chkFn: async () => { const v = await regGet(DGKEY, 'Enabled'); return v === null ? null : v === 0; },
    on: [R(DGKEY, 'Enabled', 'REG_DWORD', 0)], off: [R(DGKEY, 'Enabled', 'REG_DWORD', 1)] },
];

// ajustes novos (extras.js) entram na mesma lista e no mesmo sistema de desfazer
// quem já tinha "Efeitos Visuais" ligado antes da 1.4.2 recupera uma única vez a suavização das letras
const fxUpgrade = async () => { const c = load(); if (c.fxV || !(c.applied || []).includes('visualfx')) return; const r = await fxSet('-,-,-,-,-,-,-,-,-,-,1,2'); if (r.ok && await run(R(VFX, 'VisualFXSetting', 'REG_DWORD', 3))) { const n = load(); n.fxV = 1; save(n); } };
// Plano de energia do programa: cópia do Desempenho Máximo com nome próprio e sem desligar o monitor quando o PC está na tomada.
// Na bateria fica como o Windows define, para um notebook não descarregar com a tela acesa.
const LBP = '7c1b5e30-1b5f-4b1e-9c55-1cc5b0057a11', planTune = async () => {
  const a = await runx(`powercfg /changename ${LBP} "Luquinhas Boost" "Plano de desempenho criado pelo Luquinhas Boost"`), b = await runx(`powercfg /setacvalueindex ${LBP} 7516b95f-f776-4464-8c53-06167f40cc99 3c0bc021-c8a8-4e07-a973-6b14cbcb2b7e 0`);
  if (a.ok && b.ok) { const c = load(); c.planV = 1; save(c); } return a.ok && b.ok;
};
// quem ativou o plano antes da 1.4.2 recebe o nome e o monitor uma única vez; se depois a pessoa mudar o tempo, fica o dela
const planUpgrade = async () => { const c = load(); if (c.planV || !(c.applied || []).includes('ultimate') || !(await out('powercfg', ['/list'])).toLowerCase().includes(LBP)) return; if (await planTune() && String(await plan0()).toLowerCase() === LBP) await runx('powercfg /setactive ' + LBP); };
// quem já usava o perfil da NVIDIA recebe as opções da 1.4.3 uma única vez. As que ele não mexia têm o valor atual guardado, para o desfazer devolver tudo
const nvUpgrade = async () => {
  const c = load(), t = T.find(x => x.id === 'nvidia'); if (c.nvV || !t || !adminNow || !(c.applied || []).includes('nvidia')) return;
  const o = (c.orig || {}).nvidia; if (!o || !o.x) return; const cur = await t.read(); if (!cur) return;
  const n = load(); n.orig.nvidia = { ...o, x: { ...cur, ...o.x } }; save(n); await t.upgrade();
};
const Extras = require('./extras'), CAT = require('./catalogo'), plan0 = async () => ((await out('powercfg', ['/getactivescheme'])).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [null])[0];
const wtFile = () => path.join(LAD, 'Packages', 'Microsoft.WindowsTerminal_8wekyb3d8bbwe', 'LocalState', 'settings.json'), WTR = /("defaultProfile"\s*:\s*)"([^"]*)"\s*(,?)/;
const wt = { // perfil padrão do Terminal do Windows. O arquivo aceita comentários, por isso a troca é no texto. undefined = sem arquivo
  get: () => { try { const m = fs.readFileSync(wtFile(), 'utf8').match(WTR); return m ? m[2] : null; } catch { return undefined; } },
  set: v => { try { let s = fs.readFileSync(wtFile(), 'utf8'); if (v === null) s = s.replace(WTR, ''); else if (WTR.test(s)) s = s.replace(WTR, (_m, a, _b, c) => `${a}"${v}"${c}`); else s = s.replace('{', `{\n    "defaultProfile": "${v}",`); fs.writeFileSync(wtFile(), s); return { ok: true }; } catch { return { ok: false, err: 'Não consegui gravar a configuração do Terminal.' }; } },
  ps: c => new Promise(r => execFile('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from("$ProgressPreference='SilentlyContinue';" + c, 'utf16le').toString('base64')], { windowsHide: true, timeout: 90000, maxBuffer: 1 << 24 }, (e, o) => r({ ok: !e, out: String(o || '').trim() }))),
};
for (const t of Extras({ ovOrig: () => game.originalOv(), nvSel: () => load().nvSel, mark: (k, v) => { const c = load(); c[k] = v; save(c); }, planTune, R, D, regGet, out, runx, regHas, plan: async () => game.originalPlan() || plan0(), svc: { cap: svcCapOf, res: svcRes }, ps, wt, mine: id => (load().applied || []).includes(id) })) { T.push(t); RISK[t.id] = { lv: t.lv, ask: t.ask, win: { pt: t.win }, lose: t.lose && { pt: t.lose }, undo: t.undo && { pt: t.undo } }; }
for (const t of T) { const x = CAT.TXT[t.id]; if (x) [t.n, t.d, t.c] = x; t.hw = CAT.hwOf[t.id]; t.star = CAT.star.has(t.id) ? 1 : 0; t.old = !CAT.shown.has(t.id); }
let sysCache;
async function sys() {
  if (sysCache) return sysCache;
  const r = await ps("$d=Get-CimInstance Win32_DiskDrive|select -First 1;$o=Get-CimInstance Win32_OperatingSystem;$cp=Get-CimInstance Win32_Processor|select -First 1;$v=0;Get-ChildItem 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11cd-bfc1-08002be10318}' -ErrorAction SilentlyContinue|ForEach-Object{$m=(Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).'HardwareInformation.qwMemorySize';if($m -is [byte[]]){$m=[BitConverter]::ToInt64($m,0)};if($m -gt $v){$v=$m}};$pd=Get-PhysicalDisk -ErrorAction SilentlyContinue|select -First 1;$dt=if($pd.BusType -eq 'NVMe'){'NVMe'}else{[string]$pd.MediaType};$dv=(Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion').DisplayVersion;@{pcores=$cp.NumberOfCores;vram=[math]::Round($v/1GB);dtype=$dt;dver=$dv;gpus=@(Get-CimInstance Win32_VideoController|Select-Object Name);ch=@((Get-CimInstance Win32_SystemEnclosure).ChassisTypes);bat=@(Get-CimInstance Win32_Battery).Count;disk=$d.Model;size=[math]::Round($d.Size/1GB);os=$o.Caption;ver=$o.Version;rams=@(Get-CimInstance Win32_PhysicalMemory|Select-Object SMBIOSMemoryType,Speed,ConfiguredClockSpeed)}|ConvertTo-Json -Depth 3 -Compress");
  let j = {}; try { j = JSON.parse(r.out); } catch {}
  const rs = [].concat(j.rams || []), TY = { 24: 'DDR3', 26: 'DDR4', 29: 'LPDDR3', 30: 'LPDDR4', 34: 'DDR5', 35: 'LPDDR5' };
  const rated = Math.max(0, ...rs.map(x => x.Speed || 0)), run = Math.max(0, ...rs.map(x => x.ConfiguredClockSpeed || 0)) || rated;
  delete j.rams; const gl = [].concat(j.gpus || []).filter(g => g && g.Name && !/basic (display|render)|remote|virtual|parsec|mirror/i.test(g.Name)); j.gpus = gl; j.gpu = (gl.find(g => FPS.isD(g.Name)) || gl[0] || {}).Name || ''; // PC com vídeo no processador: a que importa é a dedicada
  return (sysCache = { cpu: os.cpus()[0].model.trim(), cores: os.cpus().length, ram: (os.totalmem() / 2 ** 30).toFixed(1), memType: TY[(rs[0] || {}).SMBIOSMemoryType] || '', memMHz: run, memRated: rated, memMods: rs.length, ...j });
}
// HAGS: a resposta do Windows só muda ao reiniciar, então ela é lida uma vez. Só guarda se veio resposta
const Hags = require('./hags'); let hagsP = null, hagsHad = false;
const hagsCaps = () => hagsP || (hagsP = wt.ps(Hags.SCRIPT, 45000).then(r => Hags.parse(r.out), () => null).then(c => { if (!c) { hagsP = null; log('HAGS: o Windows não respondeu'); } return c; }));
async function hags() { const v = await regGet(GD, 'HwSchMode'), c = await hagsCaps(); if (v !== null) hagsHad = true; return Hags.decide(v, c, hagsHad); }
async function stateOf(t) {
  try {
    if (t.chkFn) return await t.chkFn();
    if (t.chk) { for (const [k, v, e] of t.chk) if (String(await regGet(k, v)) !== String(e)) return false; return true; }
  } catch {}
  return null;
}
const readReg = async list => { const r = await ps(readScript(list)); return r.ok ? parseRead(list, r.out) : null; };
const engine = require('./engine')({ T, RISK, load, save, log, io: {
  run: runx, state: stateOf,
  reg: a => new Promise(r => execFile('reg', a, { windowsHide: true }, (e, _o, se) => r({ ok: !e, err: e ? String(se || e.message).trim().slice(0, 200) : '' }))),
  read: readReg,
} });
// ---------- Modo Jogo ----------
const Energia = require('./energia'), Fechar = require('./fechar'), FPS = require('./fps');
const Game = require('./game'), prio = f => { try { return f(); } catch { return null; } };
const activePlan = async () => ((await out('powercfg', ['/getactivescheme'])).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [null])[0];
const game = Game({ load, save, log, io: {
  now: () => Date.now(), admin: () => adminNow, tasks: async () => Game.parseTasks(await out('tasklist', ['/FO', 'CSV', '/NH'])),
  plan: activePlan, setPlan: async g => (await runx('powercfg /setactive ' + g)).ok && String(await activePlan()).toLowerCase() === g.toLowerCase(), powerTweak: () => (load().applied || []).some(i => i === 'power' || i === 'pmode'),
  goal: async () => Energia.goal(FPS.profile(await sys())), ov: async () => Energia.norm(await regGet(Energia.KEY, Energia.VAL)), setOv: async g => { await wt.ps(Energia.script(g)); return Energia.norm(await regGet(Energia.KEY, Energia.VAL)) === g; },
  boot: () => Date.now() - os.uptime() * 1000, paths: async l => Fechar.parsePaths((await wt.ps(Fechar.PATHS(l))).out),
  quit: async (exe, force) => { await out('taskkill', force ? ['/f', '/im', exe] : ['/im', exe]); }, wait: ms => new Promise(r => setTimeout(r, ms)), wins: async l => Fechar.parseWins((await wt.ps(Fechar.WINS(l))).out),
  open: async c => { const a = Fechar.openArg(c); if (!a || (!c.aumid && !fs.existsSync(c.path))) return false; return new Promise(r => { try { const p = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), [a], { detached: true, stdio: 'ignore' }); p.on('error', () => r(false)); p.unref(); setTimeout(() => r(true), 300); } catch { r(false); } }); },
  getPrio: pid => prio(() => os.getPriority(pid)), setPrio: (pid, v) => prio(() => { os.setPriority(pid, v); return true; }),
  svcRunning: async n => /:\s*4\s+RUNNING/i.test(await out('sc', ['query', n])), svcStop: async n => (await runx(`net stop ${n} /y`)).ok, svcStart: async n => (await runx(`net start ${n}`)).ok,
} });
const gameOut = () => ({ ...game.state(), admin: adminNow }), sendAll = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d); };
const gameTick = async () => { try { const w = load().gameSession; if (await game.tick()) { const n = load().gameSession; if (!w !== !n) act('games', `${n ? 'Ligou' : 'Desligou'} o Modo Jogo${(n || w).name ? ` (${(n || w).name})` : ''}`, true); sendAll('game:change', gameOut()); if (mod) mod.trayTip(game.active()); } if (novos6) novos6.tick(); await sleepWin(); } catch (e) { log('Modo Jogo: ' + e.message); } };
const gameDo = f => async (_e, a) => { let r; try { r = await f(a); } catch (e) { log('Modo Jogo: ' + e.message); } if (mod) mod.trayTip(game.active()); return { ...gameOut(), res: r }; };
ipcMain.handle('game:get', gameDo(() => {})); ipcMain.handle('game:start', gameDo(() => { act('games', 'Ligou o Modo Jogo'); return game.start(); })); ipcMain.handle('game:end', gameDo(() => { act('games', 'Desligou o Modo Jogo'); return game.end(); }));
ipcMain.handle('game:set', gameDo(p => { game.set(p); gameTick(); }));
ipcMain.handle('game:add', gameDo(async () => {
  const r = await dialog.showOpenDialog(win, { title: fala('Escolha o .exe do jogo'), properties: ['openFile'], filters: [{ name: fala('Jogo'), extensions: ['exe'] }] }); if (r.canceled) return;
  const exe = path.basename(r.filePaths[0]), ex = game.state().conf.extra.filter(x => x.exe.toLowerCase() !== exe.toLowerCase()); game.set({ extra: [...ex, { exe, n: exe.replace(/\.exe$/i, '') }] });
}));

// ---------- Vídeo do CS2 (só desfazer) ----------
// A 1.5.0 de teste mudava o vídeo do CS2. O recurso saiu, mas quem aplicou ainda consegue voltar ao que era, em Restaurar.
const Video = require('./video'), cs2Open = async () => /"cs2\.exe"/i.test(await out('tasklist', ['/FO', 'CSV', '/NH']));
ipcMain.handle('video:list', () => Object.keys(load().video || {}));
ipcMain.handle('video:undo', async (_e, id) => {
  const orig = (load().video || {})[String(id)], root = await steamPath(); if (!orig || !root) return { ok: false, err: 'Não encontrei a configuração de vídeo do CS2.' };
  if (await cs2Open()) return { ok: false, err: 'Feche o CS2 antes. Com o jogo aberto, ele apaga a mudança ao sair.' };
  try {
    const f = path.join(root, 'userdata', String(id), '730', 'local', 'cfg', 'cs2_video.txt'), n = Video.change(fs.readFileSync(f, 'utf8'), orig).txt;
    fs.writeFileSync(f, n); if (fs.readFileSync(f, 'utf8') !== n) throw new Error('conteúdo diferente');
    const c = load(); delete c.video[id]; save(c); return { ok: true };
  } catch (e) { log('vídeo do CS2: ' + e.message); return { ok: false, err: 'Não consegui gravar a configuração de vídeo.' }; }
});
ipcMain.handle('steam', (_e, k) => { if (k === 'props') shell.openExternal('steam://gameproperties/730'); return k === 'props'; });

// Ponto de restauração: diz a verdade. O Windows aceita 1 a cada 24 h; dentro desse prazo o ponto recente já serve.
// Devolve: created | recent | noadmin | failed
let rpP = null;
const restorePoint = (kind, force) => rpP || (rpP = (async () => {
  if (!(await run('net session >nul 2>&1'))) return 'noadmin';
  const r = await ps(`$ErrorActionPreference='Stop';function L{@(Get-ComputerRestorePoint)|Sort-Object SequenceNumber|Select-Object -Last 1};$b=L;$bn=0;if($b){$bn=$b.SequenceNumber};${force ? "$rk='HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore';$ro=(Get-ItemProperty $rk).SystemRestorePointCreationFrequency;Set-ItemProperty $rk SystemRestorePointCreationFrequency 0 -Type DWord -ErrorAction SilentlyContinue;" : ''}try{Checkpoint-Computer -Description '${BRAND} - ${String(kind).replace(/[^\p{L}\p{N} _.,-]/gu, '').slice(0, 60)}' -RestorePointType MODIFY_SETTINGS -WarningAction SilentlyContinue}catch{}${force ? ";if($null -eq $ro){Remove-ItemProperty $rk SystemRestorePointCreationFrequency -ErrorAction SilentlyContinue}else{Set-ItemProperty $rk SystemRestorePointCreationFrequency $ro -Type DWord -ErrorAction SilentlyContinue}" : ''};$a=L;if(-not $a){'failed'}elseif($a.SequenceNumber -gt $bn){'created'}elseif(((Get-Date)-[Management.ManagementDateTimeConverter]::ToDateTime($a.CreationTime)).TotalHours -lt 24){'recent'}else{'failed'}`);
  const v = r.out.split(/\r?\n/).pop().trim(), st = ['created', 'recent'].includes(v) ? v : 'failed';
  if (st === 'failed') log('ponto de restauração FALHOU: ' + (r.err || v)); if (st === 'created') act('rp', `Criou o ponto de restauração "${kind}"`); return st;
})().finally(() => { rpP = null; }));
ipcMain.handle('tweaks:state', async () => {
  const ctx = { build: parseInt(os.release().split('.')[2]) || 0, ram: os.totalmem() / 2 ** 30 }, st = {}, cp = {};
  await Promise.all(T.map(async t => { st[t.id] = await stateOf(t); try { cp[t.id] = t.compat ? await t.compat(ctx) : null; } catch { cp[t.id] = null; } }));
  return { st, cp };
});

ipcMain.handle('init', async () => ({
  brand: BRAND, discord: !!DISCORD, user: os.userInfo().username, ver: app.getVersion(),
  tweaks: T.map(({ id, n, d, c, star, admin, reboot, hw, old }) => ({ id, n, d, c, star, admin, reboot, hw, old, lv: RISK[id].lv, ask: RISK[id].ask })), risk: RISK,
  applied: (load().applied || []).filter(id => T.some(t => t.id === id)), lastClean: load().lastClean || null,
  admin: await run('net session >nul 2>&1'), alwaysAdmin: !!load().alwaysAdmin, up: os.uptime(), sys: await sys(), miras: novos4.miras(),
}));
// Uma mudança por vez. Dois pedidos quase juntos entram em fila, e o que já está ligado não é aplicado nem anotado de novo
let twQ = Promise.resolve(); const twSeq = f => (twQ = twQ.then(f, f));
ipcMain.handle('tweaks', (_e, ids, en) => twSeq(async () => {
  const had = []; if (en) { const on = load().applied || []; for (const id of ids) { const t = T.find(x => x.id === id); if (t && on.includes(id) && await stateOf(t) === true) had.push(id); } }
  const r = await engine.apply(ids.filter(i => !had.includes(i)), en); for (const i of had) { r.r[i] = true; r.s[i] = true; }
  for (const id of ids) if (r.r[id] && !had.includes(id)) { const t = T.find(x => x.id === id); act(t.hw ? 'hw' : 'opt', `${en ? 'Aplicou' : 'Desfez'} o ajuste "${t.n}"`); }
  return r;
}));
// Varredura assíncrona (em lotes): não bloqueia o processo principal, então a janela não congela enquanto a Limpeza calcula os tamanhos.
const fsp = fs.promises, BATCH = 16;
async function walk(p, st) {
  let s; try { s = await fsp.lstat(p); } catch { return; }
  if (s.isDirectory()) {
    let l; try { l = await fsp.readdir(p); } catch { return; }
    for (let i = 0; i < l.length; i += BATCH) {
      if (st.n > 200000) return;
      const part = l.slice(i, i + BATCH); st.n += part.length;
      await Promise.all(part.map(f => walk(path.join(p, f), st)));
    }
  } else { st.size += s.size; st.count++; }
}
async function dirStat(dirs, filter = () => true) {
  const st = { size: 0, count: 0, n: 0 };
  for (const d of dirs) {
    let l; try { l = await fsp.readdir(d); } catch { continue; }
    l = l.filter(filter);
    for (let i = 0; i < l.length; i += BATCH) { if (st.n > 200000) break; const part = l.slice(i, i + BATCH); st.n += part.length; await Promise.all(part.map(f => walk(path.join(d, f), st))); }
  }
  return { size: st.size, count: st.count };
}
// tamanho e quantidade de arquivos de cada item da limpeza (so leitura, nada e apagado)
let scanP = null; // uma varredura por vez: trocar de aba várias vezes não empilha varreduras
const cleanScan = () => scanP || (scanP = (async () => {
  const o = {};
  o.temp = await dirStat([os.tmpdir(), 'C:\\Windows\\Temp']);
  o.prefetch = await dirStat(['C:\\Windows\\Prefetch']);
  o.wu = await dirStat(['C:\\Windows\\SoftwareDistribution\\Download']);
  o.thumbs = await dirStat([path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Windows\\Explorer')], f => /^thumbcache_.*\.db$/i.test(f));
  o.bin = { size: 0, count: 0 };
  try { const r = await ps("$b=(New-Object -ComObject Shell.Application).NameSpace(10);$n=0;$s=0;foreach($i in $b.Items()){$n++;$s+=[int64]$i.Size};@{n=$n;s=$s}|ConvertTo-Json -Compress"); const j = JSON.parse(r.out); o.bin = { size: j.s || 0, count: j.n || 0 }; } catch {}
  o.wer = await dirStat(WER()); o.dopt = await dirStat(['C:\\Windows\\ServiceProfiles\\NetworkService\\AppData\\Local\\Microsoft\\Windows\\DeliveryOptimization\\Cache']);
  return o;
})().finally(() => { scanP = null; }));
ipcMain.handle('clean:scan', cleanScan);
ipcMain.handle('clean', async (_e, ids) => {
  const b = await cleanScan(), res = {}; for (const id of ids) res[id] = clean[id] ? await clean[id]() : false;
  const a = await cleanScan(), freed = ids.reduce((s, i) => s + Math.max(0, ((b[i] || {}).size || 0) - ((a[i] || {}).size || 0)), 0);
  const cfg = load(); cfg.lastClean = Date.now(); cfg.lastC = { ...cfg.lastC, fast: Date.now() }; cfg.freed = (cfg.freed || []).concat({ t: Date.now(), n: freed }).slice(-200); save(cfg);
  act('clean', `Limpeza rápida: ${ids.length} ${ids.length === 1 ? 'item' : 'itens'}, ${(freed / 2 ** 20).toFixed(0)} MB`); return { res, freed };
});
ipcMain.handle('restore', async (_e, a, name) => {
  if (a === 'create') return restorePoint(typeof name === 'string' && name.trim() ? name.trim() : 'Manual', true);
  if (a === 'auto') return restorePoint('Antes de ativar ajustes');
  if (a === 'open') return run('start rstrui.exe');
  if (a === 'revert') { const r = await engine.revertAll(); act('opt', `Desfez ${r.total - r.failed.length} de ${r.total} ajustes de uma vez`); return r; }
});
let appCache = [];
ipcMain.handle('apps:list', async () => {
  const r = await ps("[Console]::OutputEncoding=[Text.Encoding]::UTF8;$k='HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*';Get-ItemProperty $k -ErrorAction SilentlyContinue|Where-Object{$_.DisplayName -and !$_.SystemComponent -and !$_.ParentKeyName}|Select-Object DisplayName,DisplayVersion,Publisher,EstimatedSize,UninstallString,QuietUninstallString|ConvertTo-Json -Compress");
  let j = []; try { j = JSON.parse(r.out); if (!Array.isArray(j)) j = [j]; } catch {}
  const seen = new Set();
  appCache = j.filter(a => { const k = a.DisplayName + a.DisplayVersion; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.DisplayName.localeCompare(b.DisplayName))
    .map((a, id) => ({ id, n: a.DisplayName, v: a.DisplayVersion || '', p: a.Publisher || '', s: a.EstimatedSize ? Math.round(a.EstimatedSize / 1024) : 0, cmd: a.QuietUninstallString || a.UninstallString || '' }));
  return appCache.map(({ cmd, ...a }) => a);
});
ipcMain.handle('apps:uninstall', async (_e, ids) => {
  const res = {};
  for (const id of ids) {
    const a = appCache[id]; if (!a || !a.cmd) { res[id] = false; continue; }
    res[id] = await run(a.cmd.replace(/MsiExec\.exe\s+\/I/i, 'MsiExec.exe /X'));
  }
  return res;
});
ipcMain.handle('apps:export', async (_e, ids) => {
  const list = (ids.length ? ids.map(i => appCache[i]) : appCache).filter(Boolean);
  const { filePath } = await dialog.showSaveDialog({ defaultPath: 'meus-apps.txt', filters: [{ name: 'Texto', extensions: ['txt'] }] });
  if (!filePath) return false;
  fs.writeFileSync(filePath, list.map(a => a.n + (a.v ? ' ' + a.v : '')).join('\r\n')); return true;
});
ipcMain.handle('copy', async (_e, t) => { await clipboard.writeText(String(t)); return true; });
const CFG_OK = ['principal', 'treino'];
ipcMain.handle('cs2:cfg', (_e, n) => { if (!CFG_OK.includes(n)) return ''; try { return fs.readFileSync(path.join(__dirname, 'cfg', n + '.cfg'), 'utf8'); } catch { return ''; } });
async function cs2CfgDir() {
  const q = await new Promise(r => exec('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath', { windowsHide: true }, (e, o) => r(e ? '' : o)));
  const mt = q.match(/SteamPath\s+REG_SZ\s+(.+)/), libs = [];
  if (mt) {
    const root = mt[1].trim().replace(/\//g, '\\'); libs.push(root);
    try {
      const v = fs.readFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8');
      for (const x of v.matchAll(/"path"\s+"([^"]+)"/g)) libs.push(x[1].replace(/\\\\/g, '\\'));
    } catch {}
  }
  for (const l of libs) {
    const d = path.join(l, 'steamapps', 'common', 'Counter-Strike Global Offensive', 'game', 'csgo', 'cfg');
    if (fs.existsSync(d)) return d;
  }
  return null;
}
ipcMain.handle('cs2:install', async (_e, files) => {
  files = (files || []).filter(f => f && /^[A-Za-z0-9_-]{1,40}$/.test(f.name) && typeof f.text === 'string' && f.text.length < 200000);
  if (!files.length) return { ok: false };
  let dir = await cs2CfgDir();
  if (!dir) {
    const r = await dialog.showOpenDialog({ title: fala('Selecione a pasta cfg do CS2 (game\\csgo\\cfg)'), properties: ['openDirectory'] });
    if (r.canceled) return { ok: false, cancel: true };
    dir = r.filePaths[0];
  }
  try { const backups = files.map(f => writeCfg(dir, f.name, f.text)).filter(Boolean).length; return { ok: true, dir, backups }; }
  catch { return { ok: false }; }
});
const getJSON = url => new Promise(res => {
  const rq = require('https').get(url, { headers: { 'User-Agent': 'luquinhas-boost' }, timeout: 6000 }, r => {
    let b = ''; r.on('data', d => b += d); r.on('end', () => { try { res(JSON.parse(b)); } catch { res(null); } });
  });
  rq.on('error', () => res(null)); rq.on('timeout', () => { rq.destroy(); res(null); });
});
const { newer } = require('./versao');
ipcMain.handle('open', (_e, u) => /^https:\/\/(github\.com|support\.riotgames\.com)\//.test(u) && shell.openExternal(u));
// ---------- monitor ao vivo do Painel (só roda enquanto o Painel está aberto) ----------
let liveT = null, livePS = null, liveCpu = null, liveGD = { gpu: 0, disk: 0 }, liveWanted = false, liveWC = null;
const cpuTimes = () => { let idle = 0, total = 0; for (const c of os.cpus()) { for (const k in c.times) total += c.times[k]; idle += c.times.idle; } return { idle, total }; };
// para de amostrar (sem processo do PowerShell e sem timer)
function liveHalt() { if (liveT) clearInterval(liveT); liveT = null; if (livePS) { try { livePS.kill(); } catch {} livePS = null; } }
function liveStop() { liveWanted = false; liveHalt(); }
// Em segundo plano (janela sem foco, minimizada ou na bandeja) NADA é consultado: zero uso de CPU/GPU enquanto você joga.
const liveCan = () => liveWanted && win && !win.isDestroyed() && win.isVisible() && !win.isMinimized() && win.isFocused();
function liveSync() { if (liveCan()) { if (!liveT && liveWC && !liveWC.isDestroyed()) liveBegin(liveWC); } else liveHalt(); }
function liveBegin(wc) {
  liveHalt(); liveCpu = cpuTimes();
  // GPU e disco vêm de contadores do Windows via CIM (nomes em inglês, funcionam em qualquer idioma do Windows). Roda com prioridade ociosa e a cada ~2 s.
  const script = `$ErrorActionPreference='SilentlyContinue';try{[System.Diagnostics.Process]::GetCurrentProcess().PriorityClass='Idle'}catch{};while($true){$g=0;try{$g=[int](Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine|Group-Object{($_.Name -split 'engtype_')[1]}|ForEach-Object{($_.Group|Measure-Object UtilizationPercentage -Sum).Sum}|Measure-Object -Maximum).Maximum}catch{};$d=0;try{$d=[int](Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter \"Name='_Total'\").PercentDiskTime}catch{};[Console]::Out.WriteLine('{\"gpu\":'+[math]::Min(100,$g)+',\"disk\":'+[math]::Min(100,$d)+'}');[Console]::Out.Flush();Start-Sleep -Milliseconds 2000}`;
  try {
    livePS = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true });
    try { os.setPriority(livePS.pid, os.constants.priority.PRIORITY_LOW); } catch {}
    livePS.stdout.on('data', d => { const l = String(d).trim().split(/\r?\n/).pop(); try { liveGD = JSON.parse(l); } catch {} });
    livePS.on('error', () => { livePS = null; }); livePS.on('exit', () => { livePS = null; });
  } catch {}
  liveT = setInterval(() => {
    if (wc.isDestroyed() || !liveCan()) return liveSync();
    const c = cpuTimes(), dt = c.total - liveCpu.total, di = c.idle - liveCpu.idle; liveCpu = c;
    const tot = os.totalmem(), used = tot - os.freemem();
    wc.send('live:tick', { cpu: dt > 0 ? Math.max(0, Math.min(100, Math.round(100 * (1 - di / dt)))) : 0, ram: Math.round(100 * used / tot), ramUsed: +(used / 2 ** 30).toFixed(1), gpu: liveGD.gpu || 0, disk: liveGD.disk || 0, up: os.uptime() });
  }, 1000);
}
ipcMain.handle('live:start', e => { liveWanted = true; liveWC = e.sender; liveSync(); return true; });
ipcMain.handle('live:stop', () => { liveStop(); return true; });
ipcMain.handle('elevate', async (_e, k) => { const put = v => { const c = load(); if (v) c.after = v; else delete c.after; save(c); }; if (k === 'rec') put({ k, t: Date.now() }); const ok = await doElevate(); if (!ok) put(null); return ok; });
ipcMain.handle('adm:set', (_e, on) => { const c = load(); c.alwaysAdmin = !!on; save(c); return c.alwaysAdmin; });
ipcMain.handle('theme', (e, o) => { try { const ok = /^#[0-9a-f]{6}$/i, w = BrowserWindow.fromWebContents(e.sender); if (o && ok.test(o.bg) && ok.test(o.sym)) { w.setTitleBarOverlay({ color: o.bg, symbolColor: o.sym, height: 36 }); w.setBackgroundColor(o.bg); } } catch {} });
ipcMain.handle('health', async () => {
  const mr = await ps("@(Get-CimInstance Win32_PhysicalMemory|Select-Object Capacity,Speed,ConfiguredClockSpeed,SMBIOSMemoryType)|ConvertTo-Json -Compress");
  const gr = await ps("@(Get-CimInstance Win32_VideoController|Select-Object Name,DriverVersion)|ConvertTo-Json -Compress");
  let mods = [], gpus = [];
  try { mods = JSON.parse(mr.out); if (!Array.isArray(mods)) mods = [mods]; } catch {}
  try { gpus = JSON.parse(gr.out); if (!Array.isArray(gpus)) gpus = [gpus]; } catch {}
  const rated = Math.max(0, ...mods.map(x => x.Speed || 0)), running = Math.max(0, ...mods.map(x => x.ConfiguredClockSpeed || 0));
  const type = { 24: 'DDR3', 26: 'DDR4', 34: 'DDR5' }[(mods[0] || {}).SMBIOSMemoryType] || '';
  const jedec = { DDR3: 1600, DDR4: 2666, DDR5: 4800 }[type] || 0;
  let xmp = 'unknown';
  if (rated && running) xmp = running < rated * 0.97 ? 'off' : (jedec && rated <= jedec ? 'jedec' : 'on');
  const mem = { count: mods.length, gb: Math.round(mods.reduce((s, x) => s + (x.Capacity || 0), 0) / 2 ** 30), type, rated, running, xmp };
  const dg = gpus.find(g => /rtx|gtx|geforce|radeon rx|radeon pro|\barc\b|quadro|titan/i.test(g.Name || ''));
  const g0 = dg || gpus[0] || {};
  const gpu = { name: g0.Name || '', driver: g0.DriverVersion || '', state: 'none', vendor: '' };
  if (dg) {
    if (/rtx|gtx|geforce|quadro|titan/i.test(dg.Name)) {
      gpu.vendor = 'nvidia';
      let t = await out('nvidia-smi', ['-q', '-d', 'MEMORY']);
      if (!t) t = await out('C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe', ['-q', '-d', 'MEMORY']);
      const b = t.match(/BAR1 Memory Usage[\s\S]*?Total\s*:\s*(\d+)\s*MiB/i);
      gpu.state = b ? (+b[1] > 256 ? 'on' : 'off') : 'unknown';
    } else { gpu.vendor = 'other'; gpu.state = 'unknown'; }
  }
  return { mem, gpu };
});
const BLOAT = [
  { id: 'xbox', hide: 1, p: ['Microsoft.GamingApp', 'Microsoft.XboxApp', 'Microsoft.XboxGamingOverlay', 'Microsoft.XboxGameOverlay', 'Microsoft.XboxSpeechToTextOverlay'], n: 'Apps de gaming', d: '' }, // o XboxIdentityProvider fica: outros jogos usam o login
  { id: 'news', p: ['Microsoft.BingNews'], n: 'Notícias', d: 'App de notícias da Microsoft.' },
  { id: 'weather', p: ['Microsoft.BingWeather'], n: 'Clima', d: 'App de previsão do tempo.' },
  { id: 'officehub', p: ['Microsoft.MicrosoftOfficeHub'], n: 'Microsoft 365 (Office Hub)', d: 'Atalho para o Office com anúncios de assinatura.' },
  { id: 'solitaire', p: ['Microsoft.MicrosoftSolitaireCollection'], n: 'Solitaire Collection', d: 'Jogos de cartas com anúncios.' },
  { id: 'candy', p: ['king.com.*'], n: 'Candy Crush e similares', d: 'Jogos que vêm pré-instalados em alguns PCs.' },
  { id: 'teams', p: ['MicrosoftTeams', 'MSTeams'], n: 'Microsoft Teams (pessoal)', d: 'Versão pessoal do Teams que vem no Windows 11.' },
  { id: 'cortana', p: ['Microsoft.549981C3F5F10'], n: 'Cortana', d: 'Assistente antigo da Microsoft.' },
  { id: 'phone', p: ['Microsoft.YourPhone'], n: 'Vincular ao Celular', d: 'Conecta o PC ao celular (Phone Link).' },
  { id: 'clipchamp', p: ['Clipchamp.Clipchamp'], n: 'Clipchamp', d: 'Editor de vídeo da Microsoft.' },
  { id: 'mr', p: ['Microsoft.MixedReality.Portal'], n: 'Portal de Realidade Mista', d: 'Só serve para headsets de realidade mista.' },
  { id: '3d', p: ['Microsoft.Microsoft3DViewer', 'Microsoft.Print3D'], n: 'Visualizador 3D e Print 3D', d: 'Apps 3D que quase ninguém usa.' },
  { id: 'feedback', p: ['Microsoft.WindowsFeedbackHub'], n: 'Hub de Comentários', d: 'Envia feedback à Microsoft.' },
  { id: 'help', p: ['Microsoft.GetHelp', 'Microsoft.Getstarted'], n: 'Obter Ajuda e Dicas', d: 'Apps de suporte e dicas do Windows.' },
  { id: 'maps', p: ['Microsoft.WindowsMaps'], n: 'Mapas', d: 'App de mapas do Windows.' },
  { id: 'people', p: ['Microsoft.People'], n: 'Pessoas', d: 'Contatos do Windows.' },
  { id: 'skype', p: ['Microsoft.SkypeApp'], n: 'Skype', d: 'Mensageiro antigo da Microsoft.' },
  { id: 'mail', p: ['microsoft.windowscommunicationsapps'], n: 'Email e Calendário', d: 'Remova só se você usa outro programa de email.' },
  { id: 'media', p: ['Microsoft.ZuneMusic', 'Microsoft.ZuneVideo'], n: 'Media Player e Filmes e TV', d: 'Players de mídia da Microsoft.' },
  { id: 'todo', p: ['Microsoft.Todos'], n: 'Microsoft To Do', d: 'App de lista de tarefas.' },
  { id: 'pad', p: ['Microsoft.PowerAutomateDesktop'], n: 'Power Automate', d: 'Automação de tarefas.' },
  { id: 'social', p: ['*Disney*', '*TikTok*', '*Facebook*', '*Instagram*', '*Netflix*', '*AmazonPrimeVideo*', '*LinkedIn*'], n: 'Apps de terceiros (Disney+, TikTok, Netflix...)', d: 'Apps que alguns PCs trazem instalados de fábrica.' },
];
const wild = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
ipcMain.handle('bloat:list', async () => {
  const r = await ps("$ErrorActionPreference='Stop';try{(Get-AppxPackage -AllUsers).Name}catch{(Get-AppxPackage).Name}");
  const names = r.out.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  return BLOAT.filter(b => !b.hide && b.p.some(p => names.some(n => wild(p).test(n)))).map(({ id, n, d }) => ({ id, n, d }));
});
ipcMain.handle('bloat:remove', async (_e, ids) => {
  const res = {};
  for (const id of ids || []) {
    const b = BLOAT.find(x => x.id === id); if (!b) continue;
    let ok = true;
    for (const p of b.p) {
      const q = p.replace(/'/g, "''");
      const r = await ps(`$n='${q}';try{Get-AppxPackage -AllUsers -Name $n -ErrorAction Stop|Remove-AppxPackage -AllUsers -ErrorAction Stop}catch{Get-AppxPackage -Name $n|Remove-AppxPackage -ErrorAction SilentlyContinue};try{Get-AppxProvisionedPackage -Online|Where-Object{$_.DisplayName -like $n}|Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue|Out-Null}catch{};$c=@(try{Get-AppxPackage -AllUsers -Name $n -ErrorAction Stop}catch{Get-AppxPackage -Name $n}).Count;if($c -gt 0){exit 1}`);
      ok = ok && r.ok;
    }
    res[id] = ok;
  }
  return res;
});
// link pedido pela aba Mouse (página da marca, OpenMouse): só https, e a janela já perguntou antes
ipcMain.handle('mouse:abrir', (_e, u) => { u = String(u); if (u === 'ms-settings:mousetouchpad') return shell.openExternal(u); try { if (u.length < 2000 && new URL(u).protocol === 'https:') return shell.openExternal(u); } catch { /* endereço quebrado */ } });
ipcMain.handle('link', () => DISCORD && shell.openExternal(DISCORD));

let win = null, mod = null, novos = null, novos3 = null, novos4 = null, novos6 = null, hidn = null;
function createWindow(min) {
  min = min === true; if (win && !win.isDestroyed()) { if (min) return win; if (win.isMinimized()) win.restore(); win.show(); win.focus(); return win; }
  if (!min) slept = false; win = new BrowserWindow({ show: !min, width: 1240, height: 800, minWidth: 1000, minHeight: 640, backgroundColor: '#0a0a0a', autoHideMenuBar: true, titleBarStyle: 'hidden', titleBarOverlay: { color: '#0a0a0a', symbolColor: '#c4b5fd', height: 36 }, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: true } });
  if (min) win.minimize(); win.loadFile('index.html'); win.on('closed', () => { win = null; liveStop(); if (hidn) hidn.closeAll(); });
  for (const ev of ['focus', 'blur', 'show', 'hide', 'minimize', 'restore']) win.on(ev, liveSync);
  win.webContents.once('did-finish-load', () => setTimeout(lowPriority, 2500));
  return win;
}
// Com um jogo aberto, a janela minimizada sai da memória (é a parte mais pesada do programa). Ela volta minimizada quando o jogo fecha.
// Janela à vista, ou com algo pela metade, nunca é fechada.
let slept = false;
async function sleepWin() {
  const s = load().gameSession, play = !!(s && !s.stuck && s.name && (s.seen || !s.manual));
  if (!play) { if (slept) { slept = false; if (!win && !quitting) createWindow(true); } return; }
  if (slept || !win || win.isDestroyed() || !win.isMinimized() || !mod || !mod.bgOn() || !mod.trayUp()) return;
  const ok = await win.webContents.executeJavaScript('typeof canSleep==="function"&&canSleep()').catch(() => false); if (ok !== true || !win || win.isDestroyed() || !win.isMinimized()) return;
  slept = true; win.destroy();
}
// Reabre o programa como administrador (UAC). Se der certo, grava "sempre administrador" e fecha esta instancia.
let adminNow = false;
function doElevate() {
  return new Promise(res => {
    const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
    const args = [...(app.isPackaged ? [] : [app.getAppPath()]), ...(process.argv.includes('--hidden') ? ['--hidden'] : [])];
    const q = x => "'" + x.replace(/'/g, "''") + "'";
    const cmd = `Start-Process -FilePath ${q(exe)} ${args.length ? '-ArgumentList ' + args.map(q).join(',') + ' ' : ''}-Verb RunAs`;
    app.releaseSingleInstanceLock(); // a nova instancia (administrador) precisa conseguir o lock
    execFile('powershell', ['-NoProfile', '-Command', cmd], { windowsHide: true }, err => {
      if (err) { app.requestSingleInstanceLock(); return res(false); } // UAC recusado: segue como esta
      const c = load(); c.alwaysAdmin = true; save(c);
      app.quit(); res(true);
    });
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => createWindow());
  app.whenReady().then(async () => {
    app.setAppUserModelId('com.luquinhas.boost'); migrate();
    lowPriority(); setTimeout(lowPriority, 6000);
    adminNow = await run('net session >nul 2>&1');
    // depois da 1a vez que o usuario pediu administrador, abre sempre como administrador
    if (!adminNow && load().alwaysAdmin && !process.argv.includes('--hidden') && await doElevate()) return; // escondido no logon: sem janela de UAC
    planUpgrade().catch(() => {}).then(fxUpgrade).catch(() => {}).then(nvUpgrade).catch(() => {}); // só depois de saber se há permissão de administrador
    mod = require('./modules')({ fala, act, restorePoint, runx, ps, out, load, save, log, clean, regGet, getJSON, newer, GITHUB_REPO, cs2CfgDir, showWindow: createWindow, isQuitting: () => quitting, monitors: () => novos4.monitors(), energy: async pw => { const p = FPS.profile(await sys()); return p.power !== 'pmode' ? null : { ok: Energia.fine(String(pw), await regGet(Energia.KEY, Energia.VAL), p.kind) }; }, hags: async () => { const s = await hags(); return { ...s, text: Hags.text(s) }; }, isAdmin: () => adminNow });
    novos = require('./novos')({ fala, game, gameSend: () => { sendAll('game:change', gameOut()); if (mod) mod.trayTip(game.active()); }, restartExplorer, act, run, runx, ps, out, load, save, log, regGet, wipe, dirStat, steamPath, isAdmin: () => adminNow, win: () => win }); novos.start(); require('./novos2')({ onLang: () => { if (mod) mod.trayMenu(); }, restartExplorer, report: x => novos6.report(x), gameOn: () => game.active(), run, runx, ps, psx: wt.ps, out, load, save, log, act, regGet, regHas, wipe, dirStat, clean, scan: cleanScan, engine, isAdmin: () => adminNow, win: () => win, clearSys: () => { sysCache = null; }, ver: app.getVersion(), logPath, T });
    novos3 = require('./novos3')({ T, psx: wt.ps, load, save, log, act, engine, stateOf, isAdmin: () => adminNow, win: () => win, notify: n => { try { const x = new (require('electron').Notification)({ title: 'Luquinhas Boost', body: n === 1 ? fala('1 ajuste voltou ao normal. Abra o programa para religar.') : fala('{0} ajustes voltaram ao normal. Abra o programa para religar.', n) }); x.on('click', () => { if (win && !win.isDestroyed()) { win.show(); win.focus(); } }); x.show(); } catch {} } }); novos3.start();
    novos4 = require('./novos4')({ T, psx: wt.ps, load, save, log, act, win: () => win, game, repo: GITHUB_REPO, fetchText: mod.fetchText, ver: app.getVersion(), launch: require('./opcoes').LOPT.map(o => o.id) }); novos4.start(); require('./novos5')({ psx: wt.ps, out, regGet, sys, plan: plan0, steamPath, load, log });
    novos6 = require('./novos6')({ T, fala, psx: wt.ps, out, load, save, log, act, engine, svcCapOf, readReg, sys, game, ver: app.getVersion(), logPath, plan: activePlan, monitors: () => novos4.monitors(), isAdmin: () => adminNow, win: () => win, showWindow: createWindow, send: sendAll }); novos6.start();
    // aba Mouse: a janela só enxerga aparelhos das marcas que a biblioteca conhece, e só a página do próprio programa
    hidn = require('./hidnativo')({ log, out }); const MID = require('./mouse-ids.json'), vids = new Set(MID.vids); require('electron').session.defaultSession.setDevicePermissionHandler(d => d.deviceType === 'hid' && String(d.origin).startsWith('file://') && !!d.device && (vids.has(d.device.vendorId) || (d.device.collections || []).some(c => MID.pages.includes(c.usagePage))));
    mod.start(); setInterval(gameTick, 15000); gameTick(); // devolve também o que uma queda de energia tenha deixado
    if (!process.argv.includes('--hidden') || !mod.bgOn()) createWindow(); // sem segundo plano não há bandeja para reabrir: mostra a janela
  });
}
let quitting = false;
let ended = false;
app.on('before-quit', e => {
  quitting = true; liveStop(); if (hidn) hidn.closeAll(); if (novos) novos.stop(); if (novos3) novos3.stop(); if (novos6) novos6.stop();
  if (game.active() && !ended) { e.preventDefault(); ended = true; game.end().catch(() => {}).finally(() => app.quit()); } // sair no meio do Modo Jogo também devolve tudo
});
// Fechar a janela NAO encerra o programa (se "Executar em segundo plano" estiver ligado): ele continua na bandeja (setinha perto do relogio).
// Para fechar de verdade: botao direito no icone da bandeja -> Encerrar.
app.on('window-all-closed', () => { liveStop(); if (!mod) return app.quit(); if (quitting) return; if (mod.bgOn()) { if (!slept) mod.onHidden(); } else app.quit(); });
