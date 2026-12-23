// inicio.js - programas que abrem com o Windows. Liga e desliga do mesmo jeito que o Gerenciador de Tarefas (chave StartupApproved):
// nada é apagado, e religar deixa como estava.
const SCAN = `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;$o=New-Object Collections.ArrayList;$ap='Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\';
function St($h,$k,$n){$v=(Get-Item ($h+':\\'+$ap+$k)).GetValue($n);if($v -is [byte[]] -and $v.Length){[int]$v[0]}else{-1}}
function Add($s,$n,$c,$b){$c=[Environment]::ExpandEnvironmentVariables([string]$c);$x='';if($c -match '^\\s*"([^"]+)"'){$x=$matches[1]}elseif($c -match '^\\s*(.+?\\.exe)'){$x=$matches[1]}else{$x=$c};$f='';$p='';if($x -and (Test-Path -LiteralPath $x)){$i=(Get-Item -LiteralPath $x).VersionInfo;$f=[string]$i.FileDescription;$p=[string]$i.CompanyName}else{$x=''};[void]$o.Add(@{s=$s;n=[string]$n;c=$c;b=$b;x=$x;f=$f;p=$p})}
foreach($r in @(@('hkcu','HKCU','Software\\Microsoft\\Windows\\CurrentVersion\\Run','Run'),@('hklm','HKLM','Software\\Microsoft\\Windows\\CurrentVersion\\Run','Run'),@('hklm32','HKLM','Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Run','Run32'))){$k=Get-Item ($r[1]+':\\'+$r[2]);if($k){foreach($n in $k.GetValueNames()){if($n){Add $r[0] $n $k.GetValue($n) (St $r[1] $r[3] $n)}}}}
$w=New-Object -ComObject WScript.Shell;foreach($r in @(@('dir','HKCU',[Environment]::GetFolderPath('Startup')),@('dirall','HKLM',[Environment]::GetFolderPath('CommonStartup')))){foreach($f in @(Get-ChildItem -LiteralPath $r[2] -File)){if($f.Name -eq 'desktop.ini'){continue};$t=$f.FullName;if($f.Extension -eq '.lnk'){$t=$w.CreateShortcut($f.FullName).TargetPath};Add $r[0] $f.Name ('"'+$t+'"') (St $r[1] 'StartupFolder' $f.Name)}}
$u='HKCU:\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\SystemAppData';foreach($p in @(Get-ChildItem $u)){foreach($t in @(Get-ChildItem $p.PSPath)){$v=$t.GetValue('State');if($v -ne $null -and $t.GetValue('UserEnabledStartupOnce') -ne $null){[void]$o.Add(@{s='app';n=($p.PSChildName+'\\'+$t.PSChildName);c='';b=[int]$v;x='';f='';p=''})}}}
ConvertTo-Json -Compress -InputObject @($o)`;
const RULES = [ // [tipo, o que procurar no nome, no programa e na empresa]
  ['ac', /vgtray|vanguard|faceit|gamers ?club|easyanticheat|battleye/i], ['sec', /securityhealth|windows defender|avast|\bavg|kaspersky|bitdefender|malwarebytes|norton|mcafee|\beset\b|avira|sophos/i],
  ['drv', /realtek|rtkaud|nahimic|\bwaves\b|dolby|synaptics|\belan\b|touchpad|precision touch|sound ?blaster|voicemeeter|\bvb-audio/i], ['sync', /onedrive|dropbox|google ?drive|drivefs|icloud|megasync/i],
  ['ok', /discord|steam|epicgames|epic games|eadesktop|ea app|ubisoft|upc\.exe|battle\.net|spotify|teams|skype|msedge|chrome|opera|brave|whatsapp|telegram|zoom|adobe|ccleaner|utorrent|bittorrent|itunes|cortana|gog ?galaxy|riotclient|overwolf|medal|curseforge|jusched|java update/i],
];
const kind = e => { const s = [e.n, e.c, e.f, e.p].join(' '); if (/luquinhas/i.test(s)) return 'me'; const r = RULES.find(x => x[1].test(s)); return r ? r[0] : ''; };
const isOn = e => e.s === 'app' ? e.b === 2 || e.b === 4 : e.b < 0 || e.b % 2 === 0;
const nice = e => { if (e.s === 'app') { const f = e.n.split('\\')[0].split('_')[0].split('.'); return f[f.length - 1].replace(/([a-z])([A-Z])/g, '$1 $2'); } const n = e.n.replace(/\.(lnk|url|exe|bat|cmd)$/i, '').replace(/_[0-9A-F]{16,}$/i, ''); return e.f && e.f.length > 2 && e.f.length < 48 && !/^(electron|squirrel|update|microsoft® windows)/i.test(e.f) ? e.f : n; };
function parse(txt) {
  let j; try { j = JSON.parse(txt); } catch { return null; } if (!Array.isArray(j)) return null; const seen = new Set();
  return j.filter(e => e && e.n && !seen.has(e.s + '|' + e.n) && seen.add(e.s + '|' + e.n)).map(e => ({ id: e.s + '|' + e.n, s: e.s, n: nice(e), raw: e.n, c: e.c, x: e.x, p: e.p || '', on: isOn(e), k: kind(e), adm: ['hklm', 'hklm32', 'dirall'].includes(e.s), lock: e.s === 'app' && (e.b === 3 || e.b === 4), miss: e.s !== 'app' && !e.x })).sort((a, b) => b.on - a.on || a.n.localeCompare(b.n));
}
const KEY = { hkcu: ['HKCU', 'Run'], hklm: ['HKLM', 'Run'], hklm32: ['HKLM', 'Run32'], dir: ['HKCU', 'StartupFolder'], dirall: ['HKLM', 'StartupFolder'] };
// o nome vai em base64: nenhum caractere dele é lido como comando
function setScript(e, on) {
  const n = `$n=[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('${Buffer.from(e.raw, 'utf16le').toString('base64')}'));$ErrorActionPreference='Stop';`;
  if (e.s === 'app') return n + `Set-ItemProperty -LiteralPath ('HKCU:\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\SystemAppData\\'+$n) -Name State -Value ${on ? 2 : 1} -Type DWord;'OK'`;
  const [h, k] = KEY[e.s]; return n + `$r=[Microsoft.Win32.Registry]::${h === 'HKCU' ? 'CurrentUser' : 'LocalMachine'}.CreateSubKey('Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\${k}');$b=New-Object byte[] 12;$b[0]=${on ? 2 : 3};${on ? '' : '[BitConverter]::GetBytes([DateTime]::Now.ToFileTime()).CopyTo($b,4);'}$r.SetValue($n,$b,[Microsoft.Win32.RegistryValueKind]::Binary);$r.Close();'OK'`;
}
module.exports = { SCAN, parse, setScript, kind };
