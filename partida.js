// partida.js - relatório da partida: junta o que foi medido enquanto o jogo estava aberto e diz quem segurou os quadros.
// Só contas, sem depender do Electron (testado em test/). Não mede FPS e não toca no jogo: lê o uso da placa, do processador e da memória pelo Windows e pelo driver.
const EVERY = 10000, LAST = 20;
const num = x => (x === null || x === undefined || x === '' || !Number.isFinite(+x) ? null : +x), pos = x => { const v = num(x); return v !== null && v >= 0 ? v : null; };
const avg = l => l.length ? l.reduce((s, x) => s + x, 0) / l.length : null, med = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const share = (l, f) => l.length ? l.filter(f).length / l.length : 0, r0 = x => x === null ? null : Math.round(x), top = l => l.length ? Math.max(...l) : null;

// uma linha do nvidia-smi: uso, temperatura, memória usada, memória total, clock
function parseSmi(line) {
  const v = String(line).split(',').map(x => x.trim()); if (v.length < 5 || !/^\d/.test(v[0])) return null;
  const n = v.map(x => /^\d+(\.\d+)?$/.test(x) ? +x : null); return { g: n[0], gt: n[1], vm: n[2] !== null && n[3] ? Math.round(n[2] / n[3] * 100) : null, gc: n[4] };
}
// uma linha do PowerShell: P|desempenho do processador em % do clock base|clock base em MHz|uso da placa (só fora da NVIDIA)
function parsePs(line) { const m = String(line).trim().match(/^P\|(\d*)\|(\d*)\|(\d*)$/); if (!m) return null; const p = m[1] ? +m[1] : null; return { p: p || null, mhz: m[2] && p ? Math.round(+m[2] * p / 100) : null, g: m[3] ? Math.min(100, +m[3]) : null }; }
// uso do processador entre duas leituras de os.cpus(): total e o núcleo mais cheio
function cpuUse(a, b) {
  if (!a || !b || a.length !== b.length) return null; let di = 0, dt = 0, mx = 0;
  for (let i = 0; i < a.length; i++) { const s = t => Object.values(t).reduce((x, y) => x + y, 0), i1 = b[i].times.idle - a[i].times.idle, t1 = s(b[i].times) - s(a[i].times); if (t1 <= 0) continue; di += i1; dt += t1; mx = Math.max(mx, 100 * (1 - i1 / t1)); }
  return dt > 0 ? { c: Math.round(100 * (1 - di / dt)), m: Math.round(mx) } : null;
}
const thin = (l, n = 72) => { if (l.length <= n) return l.map(r0); const o = []; for (let i = 0; i < n; i++) { const p = l.slice(Math.floor(i * l.length / n), Math.floor((i + 1) * l.length / n)).filter(x => x !== null); o.push(r0(avg(p))); } return o; };

// s: [{ g, gt, vm, c, m, p, mhz, r }], uma a cada 10 segundos
function summary(s, { name, at, end }) {
  // sem contador de placa, o Windows responde 0 o tempo todo: aí a placa conta como não medida
  const has = s.some(x => pos(x.g) > 0); if (!has) s = s.map(x => ({ ...x, g: null }));
  // menu e carregamento quase não usam a placa. O corte acompanha o jogo: um jogo leve em placa forte pode ficar em 20% o tempo todo
  const gs = s.map(x => pos(x.g)).filter(x => x !== null).sort((a, b) => a - b), cut = Math.min(30, (gs[Math.floor(gs.length * .9)] || 0) / 2);
  const on = has ? s.filter(x => pos(x.g) !== null && x.g >= cut) : s.filter(x => pos(x.c) !== null), col = (k, l = on) => l.map(x => pos(x[k])).filter(x => x !== null);
  const g = col('g'), gt = col('gt', s), c = col('c'), m = col('m'), p = col('p'), z = col('mhz'), ram = col('r', s), vm = col('vm', s), o = { name: String(name || '').slice(0, 60), at, end, n: s.length, act: on.length, limit: null, notes: [] };
  o.g = g.length ? { avg: r0(avg(g)), hi: r0(share(g, x => x >= 93) * 100) } : null; o.gt = gt.length ? { avg: r0(avg(gt)), max: r0(top(gt)) } : null;
  o.c = c.length ? { avg: r0(avg(c)), max: r0(top(c)), core: r0(avg(m)) } : null; o.mhz = z.length ? { avg: r0(avg(z)), min: Math.min(...z), max: top(z) } : null; o.r = ram.length ? { avg: r0(avg(ram)), max: r0(top(ram)) } : null; o.vm = vm.length ? { max: r0(top(vm)) } : null;
  o.ser = { g: thin(s.map(x => num(x.g))), c: thin(s.map(x => num(x.c))), t: thin(s.map(x => num(x.gt))) };
  if (on.length < 18) { o.short = 1; return o; } // menos de 3 minutos de jogo de verdade
  const full = on.filter(x => pos(x.c) !== null && (x.c >= 90 || x.m >= 95)).length / on.length;
  if (g.length >= 18) { const hi = o.g.hi / 100; o.limit = hi >= .6 ? 'gpu' : hi > .25 ? 'mix' : full >= .4 ? 'cpu' : 'free'; } else if (full >= .4) o.limit = 'cpu';
  if (gt.length && share(gt, x => x >= 84) >= .05) o.notes.push('hot');
  if (p.length >= 18) { const k = Math.floor(p.length / 3), a = med(p.slice(0, k)), b = med(p.slice(-k)); if (share(p, x => x < 95) >= .3) o.notes.push('slow'); else if (a && b < a * .88) o.notes.push('drop'); }
  if (ram.length && share(ram, x => x >= 92) >= .05) o.notes.push('ram'); if (vm.length && share(vm, x => x >= 96) >= .1) o.notes.push('vram');
  return o;
}
const SMI = ['--query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total,clocks.gr', '--format=csv,noheader,nounits', '-l', String(EVERY / 1000)];
// own: o programa. smi: a leitura da NVIDIA. Se o programa for encerrado à força, este processo percebe, encerra os dois e não fica nada para trás
const script = (gpu, own, smi) => `$ErrorActionPreference='SilentlyContinue';try{[System.Diagnostics.Process]::GetCurrentProcess().PriorityClass='Idle'}catch{};while($true){if(-not(Get-Process -Id ${+own || 0})){${smi ? `Get-Process -Id ${+smi}|Where-Object{$_.ProcessName -eq 'nvidia-smi'}|Stop-Process -Force;` : ''}exit};$c=Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'";$g='';${gpu ? "try{$g=[int](Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine|Group-Object{($_.Name -split 'engtype_')[1]}|ForEach-Object{($_.Group|Measure-Object UtilizationPercentage -Sum).Sum}|Measure-Object -Maximum).Maximum}catch{};" : ''}[Console]::Out.WriteLine('P|'+$c.PercentProcessorPerformance+'|'+$c.ProcessorFrequency+'|'+$g);[Console]::Out.Flush();Start-Sleep -Milliseconds ${module.exports.EVERY}}`;
module.exports = { EVERY, LAST, SMI, script, parseSmi, parsePs, cpuUse, summary, thin };
