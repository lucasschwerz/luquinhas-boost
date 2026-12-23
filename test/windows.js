// Roda no Windows do GitHub Actions: abre o programa de verdade, passa por todas as abas, liga e desfaz os ajustes e confere o registro.
// Uso: electron test/windows.js <pasta de dados> <pasta de saída> [antiga]   ("antiga" = pasta da 1.3.3, para simular a atualização)
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const i0 = process.argv.findIndex(a => /windows\.js$/.test(a)), [data, outDir, old] = process.argv.slice(i0 + 1), A = old || path.join(__dirname, '..'), wait = t => new Promise(r => setTimeout(r, t));
app.setPath('userData', data); app.setAppPath(A); let bad = 0; const lines = [], say = (...x) => { const l = x.join(' '); lines.push(l); console.log(l); try { fs.mkdirSync(outDir, { recursive: true }); fs.appendFileSync(path.join(outDir, old ? 'antiga.txt' : 'nova.txt'), l + '\n'); } catch {} }, chk = (n, v, x = '') => { if (!v) bad++; say(v ? 'PASS' : 'FAIL', n, x); };
const end = () => { say('fim', bad); app.exit(bad ? 1 : 0); setTimeout(() => process.kill(process.pid), 3000); };
say('inicio', A);
setTimeout(() => { chk('terminou a tempo', false); end(); }, (old ? 8 : 14) * 60000);
require(path.join(A, 'main.js'));
(async () => {
  await app.whenReady(); let w; while (!(w = BrowserWindow.getAllWindows()[0])) await wait(100);
  w.webContents.on('console-message', e => { if (e.level === 'error' && !/ERR_|Failed to load/.test(e.message)) chk('sem erro na tela', false, e.message.slice(0, 200)); });
  const js = c => w.webContents.executeJavaScript(c, true), tw = (ids, on) => Promise.race([js(`api.tweaks(${JSON.stringify(ids)},${on})`), wait(45000).then(() => ({ r: {}, e: { [ids[0]]: 'travou' }, s: {} }))]); await wait(7000);
  if (old) { const ids = ['power', 'gamemode', 'dvr', 'mouse', 'sticky', 'winmode', 'gamesgen', 'bgapps', 'visualfx', 'transp', 'ntfs', 'services', 'privacy', 'ads', 'showfiles', 'taskbar'], e = {}; let n = 0; for (const i of ids) { const t = Date.now(), r = await tw([i], true); if (r.r[i]) n++; else e[i] = r.e[i]; if (Date.now() - t > 4000) say('  demorou', i, Date.now() - t); } chk('1.3.3 ligou os ajustes dela', n >= 14, JSON.stringify(e)); await wait(800); return end(); }
  const cfg = () => JSON.parse(fs.readFileSync(path.join(data, 'cfg.json'), 'utf8')), shot = async n => { try { fs.writeFileSync(path.join(outDir, n + '.png'), (await w.webContents.capturePage()).toPNG()); } catch {} }; fs.mkdirSync(outDir, { recursive: true });
  await js(`(S.lang='pt',savePrefs(),renderNav(),renderLang(),0)`); chk('ajustes da 1.3.3 continuam marcados', cfg().applied.includes('services') && cfg().applied.includes('ads'));
  for (const id of ['logo_faceit', 'logo_gclub']) { const u = (await js(`api.iconsGet(['${id}'])`))[id]; chk('logo ' + id, /^data:image/.test(u || ''), String(u).slice(0, 40)); }
  for (const p of await js('ORD')) { await js(`(go('${p}'),0)`); await wait(2500); chk('aba ' + p, await js(`page==='${p}'&&!/undefined|NaN|\\[object/.test(document.querySelector('#view').innerText)&&getComputedStyle(document.querySelector('#view')).opacity==='1'`)); if (['bios', 'opt', 'home'].includes(p)) await shot(p); }
  await js(`(S.bv='ver',go('bios'),0)`); await wait(2500); await shot('verificador');
  const all = await js(`api.tweaksState()`), skip = /^(ipv4|ipv6|network|netopt|discord|steam|onedrive|defender|pagefile|memint|dyntick|rdp|hibernate|s3|nvidia|ps7|reserved|mpo|faststart|battery|s0net|location)$/, CAT = require(path.join(A, 'catalogo')), J = JSON.stringify(CAT), RISK = require(path.join(A, 'risk')), had = cfg().applied;
  const ids = Object.keys({ ...RISK, ...all, ...(all.state || {}) }).filter(i => J.includes(`"${i}"`) && !skip.test(i) && !had.includes(i) && !(all.cp || {})[i]); say('ajustes no teste', ids.length, ids.join(' '));
  let ok = 0; for (const id of ids) { const t0 = Date.now(), r = await tw([id], true), e = (r.e || {})[id]; if (Date.now() - t0 > 6000) say('  demorou', id, Date.now() - t0); if (r.r[id]) { ok++; if (r.s[id] === false) chk('ligou e ficou ligado: ' + id, false); } else say('  nao ligou', id, '->', e); if (e === 'travou') chk('terminou: ' + id, false); if (/protege essa configura/.test(e || '')) chk('sem acesso negado: ' + id, false); if (/mexe na mesma/.test(e || '')) chk('herda da 1.3.3: ' + id, false); }
  say('ligaram', ok, 'de', ids.length); chk('maioria ligou', ok >= ids.length * .85);
  await js(`(go('rest'),0)`); await wait(1500); await shot('restaurar');
  const r = await js(`api.restore('revert')`); chk('desfazer tudo', r.ok, JSON.stringify(r.failed)); chk('nada ficou marcado', !cfg().applied.length && !Object.keys(cfg().orig || {}).length, JSON.stringify(cfg().applied));
  const q = (k, v) => { try { return execFileSync('reg', ['query', k, '/v', v], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split(/\s+/).pop(); } catch { return null; } }; say('DiagTrack', q('HKLM\\SYSTEM\\CurrentControlSet\\Services\\DiagTrack', 'Start'), 'AllowTelemetry', q('HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection', 'AllowTelemetry'));
  const u = await js(`api.updInfo()`); chk('consulta de atualizacao', u && u.ok, JSON.stringify(u).slice(0, 200)); end();
})().catch(e => { chk('sem excecao', false, String(e && e.stack || e)); end(); });
