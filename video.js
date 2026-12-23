// video.js - devolve os valores do cs2_video.txt para quem usou o vídeo do CS2 na 1.5.0 de teste. Só troca valores que já existem no arquivo.
const S = 'setting.', K = {
  vsync: S + 'mat_vsync', msaa: S + 'msaa_samples', cmaa: S + 'r_csgo_cmaa_enable', shadow: S + 'videocfg_shadow_quality', dyn: S + 'videocfg_dynamic_shadows',
  tex: S + 'videocfg_texture_detail', filter: S + 'r_texturefilteringquality', shader: S + 'shaderquality', part: S + 'videocfg_particle_detail', ao: S + 'videocfg_ao_detail', hdr: S + 'videocfg_hdr_detail', auto: 'Autoconfig',
};
const rx = k => new RegExp('^([ \\t]*"' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[ \\t]+")([^"]*)(")', 'mi');
const get = (txt, k) => { const m = txt.match(rx(k)); return m ? m[2] : null; };
const set = (txt, k, v) => txt.replace(rx(k), (_, a, _b, c) => a + v + c);
// Troca os valores pedidos (só os que existem). Devolve o texto novo e os valores que estavam antes.
function change(txt, vals) {
  const prev = {}; let t = txt;
  for (const [id, v] of Object.entries(vals)) { const k = K[id]; if (!k || !/^-?\d{1,2}$/.test(String(v))) continue; const cur = get(t, k); if (cur === null || cur === String(v)) continue; prev[id] = cur; t = set(t, k, String(v)); }
  const ac = get(t, K.auto); if (Object.keys(prev).length && !('auto' in vals) && ac !== null && ac !== '2') { prev.auto = ac; t = set(t, K.auto, '2'); } // 2 = personalizado: o jogo não volta para o automático
  return { txt: t, prev };
}
module.exports = { change };
