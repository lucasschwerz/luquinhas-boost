// limpeza.js - o que a Limpeza Avançada pode apagar. Só caches e relatórios: senhas, cookies, histórico e downloads nunca entram na lista.
const fs = require('fs'), path = require('path');
const kids = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
const has = d => { try { return fs.statSync(d).isDirectory(); } catch { return false; } };
const CACHE = ['Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache'];
module.exports = function ({ local: L, roaming: A, win: W, data: P }) {
  const J = path.join, chromium = r => kids(r).filter(k => k === 'Default' || /^Profile \d+$/.test(k)).flatMap(k => CACHE.map(c => J(r, k, c))).concat(J(r, 'ShaderCache'), J(r, 'GrShaderCache')), app = r => CACHE.map(c => J(r, c));
  const l = [
    { id: 'chrome', g: 'Navegadores', n: 'Google Chrome', dirs: chromium(J(L, 'Google', 'Chrome', 'User Data')) },
    { id: 'edge', g: 'Navegadores', n: 'Microsoft Edge', dirs: chromium(J(L, 'Microsoft', 'Edge', 'User Data')) },
    { id: 'brave', g: 'Navegadores', n: 'Brave', dirs: chromium(J(L, 'BraveSoftware', 'Brave-Browser', 'User Data')) },
    { id: 'vivaldi', g: 'Navegadores', n: 'Vivaldi', dirs: chromium(J(L, 'Vivaldi', 'User Data')) },
    { id: 'opera', g: 'Navegadores', n: 'Opera / Opera GX', dirs: ['Opera Stable', 'Opera GX Stable'].flatMap(o => app(J(L, 'Opera Software', o)).concat(app(J(L, 'Opera Software', o, 'Default')))) },
    { id: 'firefox', g: 'Navegadores', n: 'Firefox', dirs: kids(J(L, 'Mozilla', 'Firefox', 'Profiles')).flatMap(k => [J(L, 'Mozilla', 'Firefox', 'Profiles', k, 'cache2'), J(L, 'Mozilla', 'Firefox', 'Profiles', k, 'startupCache')]) },
    { id: 'discord', g: 'Jogos e apps', n: 'Discord', dirs: app(J(A, 'discord')) },
    { id: 'steam', g: 'Jogos e apps', n: 'Steam (interface)', dirs: app(J(L, 'Steam', 'htmlcache')).concat(app(J(L, 'Steam', 'htmlcache', 'Default'))) },
    { id: 'epic', g: 'Jogos e apps', n: 'Epic Games', dirs: kids(J(L, 'EpicGamesLauncher', 'Saved')).filter(k => /^webcache/i.test(k)).flatMap(k => app(J(L, 'EpicGamesLauncher', 'Saved', k))) },
    { id: 'shader', g: 'Jogos e apps', n: 'Cache de shaders da placa de vídeo', y: 1, d: 'Só limpe se tiver erro visual ou logo após trocar de driver. Os jogos recriam o cache e podem engasgar nas primeiras partidas.', dirs: [J(L, 'NVIDIA', 'DXCache'), J(L, 'NVIDIA', 'GLCache'), J(L, 'AMD', 'DxCache'), J(L, 'AMD', 'DxcCache'), J(L, 'AMD', 'GLCache'), J(L, 'AMD', 'VkCache'), J(L, 'D3DSCache')] },
    { id: 'reports', g: 'Windows', n: 'Relatórios de erro', dirs: [J(P, 'Microsoft', 'Windows', 'WER', 'ReportArchive'), J(P, 'Microsoft', 'Windows', 'WER', 'ReportQueue'), J(L, 'Microsoft', 'Windows', 'WER', 'ReportArchive'), J(L, 'Microsoft', 'Windows', 'WER', 'ReportQueue')] },
    { id: 'dumps', g: 'Windows', n: 'Despejos de tela azul e travamentos', y: 1, d: 'Apaga as pistas do que causou uma tela azul. Se o PC anda travando, não limpe ainda.', admin: 1, dirs: [J(L, 'CrashDumps'), J(W, 'Minidump'), J(W, 'LiveKernelReports')], files: [J(W, 'MEMORY.DMP')] },
    { id: 'logs', g: 'Windows', n: 'Registros antigos do Windows', admin: 1, dirs: [J(W, 'Logs', 'CBS'), J(W, 'Logs', 'DISM'), J(W, 'Logs', 'WindowsUpdate')] },
  ];
  for (const i of l) { i.dirs = i.dirs.filter(has); i.files = (i.files || []).filter(f => fs.existsSync(f)); }
  return l.filter(i => i.dirs.length || i.files.length);
};
