// ladroes.js - lê o que pode estar tirando FPS agora: gravação, uso de processador e memória, saída de vídeo. Só leitura. Testado em test/fps.test.js.
const SCRIPT = `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;function S{$h=@{};foreach($p in Get-Process){if($p.Id -gt 4 -and $p.Id -ne $PID){$h[$p.Id]=$p}};$h}
$g=@(Get-CimInstance Win32_VideoController|Select-Object Name,CurrentHorizontalResolution);$d=Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR';$k=Get-ItemProperty 'HKCU:\\Software\\NVIDIA Corporation\\Global\\ShadowPlay\\NVSPCAPS';$n=$null;if($k){$v=$k.'{1B1D3DAA-601D-49E5-8508-81736CA28C6D}';if($v -is [byte[]]){if($v.Length -ge 4){$n=[BitConverter]::ToInt32($v,0)}}elseif($null -ne $v){$n=[int]$v}}
$u=(Get-ItemProperty 'HKCU:\\Software\\Valve\\Steam\\ActiveProcess').ActiveUser;$a=S;$t=[Diagnostics.Stopwatch]::StartNew();$c=@{};foreach($i in $a.Keys){$c[$i]=$a[$i].TotalProcessorTime.TotalMilliseconds};Start-Sleep -Milliseconds 2500;$b=S;$m=$t.Elapsed.TotalMilliseconds
$l=@(foreach($i in $b.Keys){$p=$b[$i];$x=0;if($c.ContainsKey($i) -and $null -ne $c[$i]){$x=$p.TotalProcessorTime.TotalMilliseconds-$c[$i]};if($x -gt 20 -or $p.PrivateMemorySize64 -gt 100MB){@{n=$p.ProcessName;c=[math]::Round([math]::Max(0,$x));m=[math]::Round($p.PrivateMemorySize64/1MB);d=$(if($x -gt 60 -or $p.PrivateMemorySize64 -gt 300MB){[string]$p.Description}else{''})}}})
@{gpus=$g;h=$d.HistoricalCaptureEnabled;ac=$d.AppCaptureEnabled;nv=$n;u=$u;ms=[math]::Round($m);p=$l}|ConvertTo-Json -Depth 3 -Compress #LBFPS`;
// este programa, o próprio teste e partes do Windows que não dá para fechar ficam de fora
const SKIP = /^(idle|system|registry|memory compression|secure system|dwm|csrss|wmiprvse|lsass|services|svchost|smss|wininit|winlogon|fontdrvhost|powershell|pwsh|conhost|luquinhas boost|electron|audiodg)$/i;
const GAME = /^(cs2|valorant|fortniteclient|r5apex|rainbowsix|tslgame|cod\d*|vgc|easyanticheat|beservice)/i;
function parse(out) {
  let j; try { j = JSON.parse(out); } catch { return null; } if (!j || !(j.ms > 0)) return null;
  return { gpus: [].concat(j.gpus || []), dvr: j.h === 1 && j.ac !== 0 ? 1 : 0, nv: j.nv === 1 ? 1 : j.nv === 0 ? 0 : null, steamUser: +j.u > 0 ? +j.u : null, ms: j.ms, procs: [].concat(j.p || []).filter(p => p && p.n && !SKIP.test(p.n) && !GAME.test(p.n)) };
}
// soma os processos do mesmo programa (um navegador abre dezenas)
function top(l, f) {
  const o = new Map(); for (const p of l) { const k = p.n.toLowerCase(), e = o.get(k) || { exe: k + '.exe', n: '', v: 0 }; e.v += f(p) || 0; if (!e.n && p.d) e.n = String(p.d).trim().slice(0, 40); o.set(k, e); }
  return [...o.values()].map(e => ({ ...e, n: e.n || e.exe.replace(/\.exe$/, '') })).sort((a, b) => b.v - a.v);
}
// Steam: 0 desligada, 1 em segundo plano, 2 manual. Sem o valor, a Steam usa desligada, que é o padrão dela
function steamMode(vdf) { const m = String(vdf || '').match(/"GameRecording"\s*\{[^}]*?"BackgroundRecordMode"\s+"(\d)"/i); return m ? +m[1] : null; }
module.exports = { SCRIPT, parse, top, steamMode };
