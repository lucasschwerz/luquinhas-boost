// fechar.js - Modo Jogo: quais programas podem ser fechados durante o jogo, como fechar e como abrir de volta. Testado em test/fps.test.js.
// Nunca entra na lista: o Windows, antivírus, anti-cheat, som, driver de vídeo, lojas (o jogo depende delas) e jogos.
const EXE = /^[^\\/:*?"<>|]{1,80}\.exe$/i;
const NO = new RegExp('^(' + ['luquinhas boost', 'electron', // este programa
  'steam', 'steamwebhelper', 'steamservice', 'epicgameslauncher', 'epicwebhelper', 'eosoverlay.*', 'riotclient.*', 'riotclientservices', 'ubisoftconnect', 'upc', 'uplaywebcore', 'ubisoftgamelauncher.*', 'eadesktop', 'eabackgroundservice', 'ealauncher', 'ealocalhostsvc', 'origin', 'battle\\.net', 'agent', 'gamingservices.*', 'xboxpcapp.*', 'gamebar.*', 'rockstar.*', 'launcher',
  'vgc', 'vgtray', 'vgk', 'faceit.*', 'easyanticheat.*', 'beservice.*', 'battleye.*', 'esportal.*', 'gamersclub.*', 'gc.*client', 'mhyprot.*', 'equ8.*',
  'msmpeng', 'mpcmdrun', 'nissrv', 'securityhealth.*', 'avast.*', 'avg.*', 'kaspersky.*', 'avp', 'avpui', 'mbam.*', 'bdagent', 'bdservicehost', 'eset.*', 'egui', 'ekrn', 'norton.*', 'mcafee.*', 'mc.*svc', 'sophos.*', 'warsaw.*', 'core', 'gbp.*',
  'nvcontainer', 'nvidia.*', 'nvsphelper64', 'nvdisplay.*', 'radeonsoftware', 'amdrssrcext', 'amdow', 'atie.*', 'cncmd', 'igfx.*', 'intelgraphics.*', 'rtkaud.*', 'rtkngui64', 'realtek.*', 'nahimic.*', 'dolby.*', 'voicemeeter.*', 'audiodg',
  'explorer', 'dwm', 'taskmgr', 'cmd', 'powershell', 'pwsh', 'conhost', 'windowsterminal', 'msedgewebview2', 'dllhost', 'svchost', 'rundll32', 'applicationframehost', 'textinputhost', 'systemsettings', 'shellexperiencehost', 'startmenuexperiencehost', 'searchhost', 'widgets', 'lockapp',
  'cs2', 'valorant.*', 'fortnite.*', 'r5apex.*', 'rainbowsix.*', 'tslgame.*', 'cod', 'cod2\\d-cod', 'league of legends', 'leagueclient.*', 'dota2', 'overwatch', 'rocketleague'].join('|') + ')\\.exe$', 'i');
// aviso para quem escolhe um programa que faz falta
const HINT = { 'discord.exe': 'Você sai da chamada de voz.', 'obs64.exe': 'A gravação ou a live para.', 'icue.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'lghub.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'lghub_agent.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'razer synapse 3.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'razerappengine.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'steelseriesgg.exe': 'O mouse e o teclado podem perder DPI, macros e luzes.', 'msiafterburner.exe': 'O overclock continua, mas a curva de ventoinha personalizada para.', 'fancontrol.exe': 'As ventoinhas voltam para o controle da placa-mãe.' };
const base = p => String(p || '').split(/[\\/]/).pop().toLowerCase();
function can(exe, path, win = 'C:\\Windows') {
  exe = String(exe || '').toLowerCase(); if (!EXE.test(exe) || NO.test(exe)) return false; if (!path) return true;
  const p = String(path).replace(/\//g, '\\').toLowerCase(); return base(p) === exe && !p.startsWith(win.toLowerCase().replace(/\\+$/, '') + '\\') && !/\\(windows defender|easyanticheat[^\\]*|battleye|riot vanguard|steamapps)\\/.test(p);
}
const clean = l => { const s = new Set(); return (Array.isArray(l) ? l : []).filter(x => x && can(x.exe) && !s.has(x.exe.toLowerCase()) && s.add(x.exe.toLowerCase())).slice(0, 20).map(x => ({ exe: x.exe.toLowerCase(), n: String(x.n || x.exe).replace(/[<>]/g, '').slice(0, 60), back: x.back !== false, force: x.force === true })); };

// programas abertos na sessão da pessoa, com janela ou não: nome, caminho e descrição
const LIST = `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$s=(Get-Process -Id $PID).SessionId;ConvertTo-Json -Compress @(Get-Process|Where-Object{$_.SessionId -eq $s -and $_.Path}|Group-Object Path|ForEach-Object{$g=$_.Group;$f=$g|Where-Object{$_.MainWindowTitle}|Select-Object -First 1;if(-not $f){$f=$g[0]};@{p=$f.Path;d=[string]$f.Description;w=[int][bool]$f.MainWindowTitle;m=[math]::Round(($g|Measure-Object PrivateMemorySize64 -Sum).Sum/1MB)}}) #LBCLOSE`;
function parse(out, win) {
  let j; try { j = JSON.parse(out); } catch { return null; } const o = new Map();
  for (const x of [].concat(j || [])) { const e = base(x && x.p); if (!e || !can(e, x.p, win)) continue; const w = o.get(e), n = String(x.d || '').trim() || e.replace(/\.exe$/, ''); if (w) { w.mb += +x.m || 0; w.w = w.w || !!x.w; } else o.set(e, { exe: e, n: n.slice(0, 60), path: x.p, mb: +x.m || 0, w: !!x.w, hint: HINT[e] || '' }); }
  return [...o.values()].sort((a, b) => b.w - a.w || b.mb - a.mb);
}
// caminho atual de cada um, lido na hora de fechar: o Discord e outros mudam de pasta a cada atualização.
// App da loja não abre pelo caminho: o Windows precisa do nome dele no menu Iniciar (AppsFolder)
const names = exes => exes.filter(e => EXE.test(e)).map(e => `'${e.replace(/\.exe$/i, '').replace(/['\u2018\u2019]/g, "$&$&").replace(/[[\]*?`]/g, '`$&')}'`).join(',');
const PATHS = exes => `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$a=$null;ConvertTo-Json -Compress @(Get-Process -Name ${names(exes)}|Where-Object{$_.Path}|Select-Object -Unique Path|ForEach-Object{$p=$_.Path;$u='';if($p -match '\\\\WindowsApps\\\\([^_\\\\]+)_[^\\\\]*__([^\\\\]+)\\\\'){$f=$matches[1]+'_'+$matches[2]+'!';if($null -eq $a){$a=@(Get-StartApps)};$u=[string]($a|Where-Object{$_.AppID.StartsWith($f)}|Select-Object -First 1).AppID};@{p=$p;u=$u}}) #LBPATHS`;
// quais ainda têm janela visível. null = não deu para saber, e aí ninguém é encerrado à força
const WINS = exes => `$ErrorActionPreference='SilentlyContinue';'W|'+((Get-Process -Name ${names(exes)}|Where-Object{$_.MainWindowHandle -ne 0}|ForEach-Object{$_.ProcessName.ToLower()}|Select-Object -Unique) -join '|') #LBWINS`;
const parseWins = out => { const m = String(out || '').match(/^W\|(.*)$/m); return m ? m[1].trim().split('|').filter(Boolean).map(n => n + '.exe') : null; };
const AUMID = /^[\w.-]{1,120}_[a-z0-9]{8,20}![\w.-]{1,80}$/i;
function parsePaths(out) { let j; try { j = JSON.parse(out); } catch { return {}; } const o = {}; for (const x of [].concat(j || [])) { const e = base(x && x.p); if (e && !o[e]) o[e] = { path: x.p, ...(AUMID.test(x.u || '') ? { aumid: x.u } : {}) }; } return o; }
// o que passar para o explorer.exe. Ele abre o programa como a pessoa abriria, sem herdar o administrador deste programa
const openArg = c => c.aumid && AUMID.test(c.aumid) ? 'shell:AppsFolder\\' + c.aumid : /\\WindowsApps\\/i.test(c.path || '') ? null : /^[a-z]:\\[^"]+\.exe$/i.test(c.path || '') ? c.path : null;
module.exports = { can, clean, parse, parsePaths, openArg, LIST, PATHS, WINS, parseWins, HINT };
