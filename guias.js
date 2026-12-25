// guias.js - o que mudar dentro de cada jogo competitivo para ganhar FPS, do que mais pesa para o que menos pesa.
// Conferido em dezembro de 2026 em testes publicados e nas páginas dos jogos. Cada número vem de um teste em um PC só: serve para ordenar, não para prometer.
// [chave, peso 3 a 1, onde pesa (g = placa de vídeo, c = processador, b = os dois), o que mudar, o que ganha, o que perde, só mostra se]
const COMP = [
  { id: 'cs2', n: 'Counter-Strike 2', re: /counter-?strike 2|^cs ?2$/i, app: '730', go: 'cs2' }, { id: 'val', n: 'VALORANT', re: /^valorant/i, go: 'val' }, { id: 'fn', n: 'Fortnite', re: /^fortnite/i },
  { id: 'apex', n: 'Apex Legends', re: /^apex legends/i, app: '1172470' }, { id: 'r6', n: 'Rainbow Six Siege', re: /rainbow six.*siege|^siege/i, app: '359550' }, { id: 'pubg', n: 'PUBG', re: /\bpubg\b|playerunknown/i, app: '578080' }, { id: 'cod', n: 'Call of Duty', re: /call of duty.*(black ops [67]|warzone|modern warfare (ii|iii|4)|hq)|^call of duty[®™]?$|^warzone/i, app: '1938090' }];
const compOf = x => COMP.find(c => (c.app && x.app === c.app) || c.re.test(String(x.n).replace(/[®™]/g, '').trim()));

const VS = ['vs', 3, 'b', 'V-Sync desligado', 'Ligado, ele prende o jogo na taxa do monitor e soma atraso no mouse.', 'A imagem pode aparecer cortada em movimentos rápidos. Monitor com G-Sync ou FreeSync reduz isso.'];
const RX = ['rx', 1, 'c', 'NVIDIA Reflex em "Ligado + Boost"', 'Não é para FPS: corta o atraso entre o clique e o tiro.', 'A média pode cair de 1 a 3% em troca de menos atraso.', p => p.gv !== 'amd'];
const AL = ['al', 1, 'c', 'AMD Anti-Lag 2 ligado', 'Não é para FPS: corta o atraso entre o clique e o tiro.', 'A média pode cair alguns por cento em troca de menos atraso. Use só a opção de dentro do jogo.', p => p.gv === 'amd'];
const GUIAS = {
  cs2: [
    ['res', 3, 'g', 'Resolução menor, como 1280x960', 'É a mudança que mais rende quando a placa de vídeo limita. Em um teste, passou de 20%.', 'A imagem perde nitidez e, em 4:3, você vê menos dos lados. Com placa forte e processador fraco, quase não muda.'],
    VS,
    ['aa', 3, 'g', 'Anti-aliasing (MSAA) em 2x ou desligado', 'Em 8x é uma das opções mais pesadas do jogo. Em um teste, tirar rendeu 13%.', 'As bordas ficam serrilhadas, e quem está longe fica mais difícil de ver. O 2x é o meio-termo.'],
    ['sh', 3, 'b', 'Sombras globais no Baixo ou Médio', 'Do Muito alto para o Baixo, um teste mediu 11% a mais.', 'Sombra de inimigo é informação. Muito profissional deixa no Alto por isso: se você usa sombra para jogar, mexa nas outras primeiro.'],
    ['pt', 2, 'g', 'Partículas no Baixo', 'Aparece mais quando tem fumaça, fogo e tiro na tela, que é quando o FPS cai.', 'Fogo e explosões ficam mais simples.'],
    ['md', 2, 'g', 'Modelos e texturas no Baixo ou Médio', 'Alivia placa de vídeo com pouca memória.', 'Armas e paredes ficam com menos detalhe.'],
    ['ao', 2, 'g', 'Oclusão de ambiente desligada e HDR em Desempenho', 'Dois itens que pesam na placa sem ajudar a jogar.', 'O mapa fica com menos profundidade, e o HDR em Desempenho pode mostrar faixas de cor.'],
    ['fs', 1, 'g', 'FidelityFX desligado, se a placa der conta', 'Só ligue se o FPS estiver baixo: ele desenha o jogo menor e amplia.', 'Ligado, a imagem fica borrada de longe.'], RX, AL],
  val: [
    ['mt', 3, 'c', 'Renderização multithread ligada', 'Divide o trabalho entre os núcleos. É o maior ganho do VALORANT, porque o jogo depende do processador.', 'A opção só aparece quando o processador aguenta. Em PC muito antigo pode oscilar: compare antes e depois.'],
    VS,
    ['q', 2, 'g', 'Materiais, detalhes e interface no Baixo', 'Alivia vídeo integrado e placa antiga. A imagem também fica mais limpa.', 'O mapa fica mais simples. Com placa forte, quase não muda.'],
    ['aa', 2, 'g', 'Anti-aliasing em MSAA 2x ou nenhum', 'O 4x só pesa em placa mais fraca.', 'Sem ele, as bordas ficam serrilhadas.'],
    ['fx', 2, 'g', 'Bloom, distorção, vinheta e projetar sombras desligados', 'Menos efeito na tela na hora da troca de tiros.', 'Só visual. A sombra aqui é a das suas mãos e da arma.'],
    ['tx', 1, 'g', 'Texturas no Baixo e filtro anisotrópico em 1x ou 2x', 'Ajuda placa com pouca memória.', 'O chão fica borrado de longe.'],
    ['lm', 1, 'b', 'Limite de FPS desligado na partida', 'Deixe limite só no menu e em segundo plano: a placa descansa sem perder nada no jogo.', 'Sem limite, a placa esquenta mais.'], RX, AL],
  fn: [
    ['mode', 3, 'b', 'Modo de renderização: Desempenho', 'É a mudança que mais rende no Fortnite, em qualquer PC. O ganho passa de 10% até em computador forte.', 'O jogo fica com visual bem mais simples, sem sombras e sem iluminação nova. O jogo reinicia para trocar.'],
    VS,
    ['mesh', 3, 'g', 'Malhas no Baixo', 'Simplifica construções e árvores. Do Alto para o Baixo, um teste mediu perto de 8%.', 'O mapa fica com cara de celular. Muita gente prefere, porque atrapalha menos a visão.'],
    ['sh', 3, 'g', 'Sombras, iluminação global e reflexos desligados', 'Fora do modo Desempenho, são os três que mais pesam.', 'A imagem fica mais chapada.'],
    ['vd', 2, 'c', 'Distância de visão em Média ou Longe, nunca Épica', 'Pesa no processador. Em um teste, a Épica tirou perto de 10 quadros.', 'Detalhes do cenário aparecem mais tarde.'],
    ['res', 2, 'g', 'Resolução 3D em 100%', 'Se a placa for fraca, 90 ou 80% dão mais quadros.', 'Abaixo de 100%, quem está longe fica borrado.'],
    ['tex', 1, 'g', 'Texturas no Baixo e sem o pacote de alta resolução', 'O pacote se tira na Epic, nos três pontinhos do jogo, em Opções. Libera espaço e memória de vídeo.', 'Paredes e roupas com menos detalhe.'],
    ['fx', 2, 'g', 'Efeitos e pós-processamento no Baixo', 'O FPS cai menos no meio da briga.', 'Explosões mais simples.'],
    ['cap', 1, 'b', 'Limite de quadros na taxa do monitor ou um pouco acima', 'Não dá mais FPS, mas deixa ele estável: o Fortnite oscila muito sem limite.', 'O contador mostra um número menor.'], RX],
  apex: [
    VS,
    ['fx', 3, 'g', 'Iluminação volumétrica, sombras de foco e oclusão de ambiente desligadas', 'São os itens que mais pesam. Só a oclusão de ambiente costuma render perto de 15 quadros.', 'O mapa fica com menos profundidade.'],
    ['cap', 3, 'c', '+fps_max 0 nas opções de inicialização', 'De fábrica o Apex para em 144 quadros. Com isso ele vai até 300, que é o teto do jogo.', 'A placa trabalha mais. Se o FPS oscilar muito, troque o 0 pela taxa do seu monitor.'],
    ['sun', 2, 'g', 'Cobertura e detalhe da sombra do sol no Baixo', 'Pesa em campo aberto.', 'Sombras de longe somem.'],
    ['tex', 2, 'g', 'Orçamento de texturas um passo abaixo da memória da placa', 'Passar da memória não derruba a média: dá travada, que é pior.', 'Texturas um pouco mais simples.'],
    ['md', 2, 'b', 'Modelos, efeitos, marcas de impacto e corpos no Baixo', 'Segura o FPS nas lutas com muita gente.', 'Menos marcas de tiro e corpos que somem antes.'],
    ['fov', 1, 'g', 'Campo de visão um pouco menor', 'De 110 para 100 a placa desenha menos coisa.', 'Você vê menos dos lados. Só vale se ainda faltar FPS.'],
    ['ar', 1, 'g', 'Resolução adaptativa em 0', 'Não dá FPS: evita que a imagem borre sozinha no meio da luta.', 'Sem ela, o FPS cai em vez da imagem. Em PC fraco, um alvo como 60 ajuda.'], RX],
  r6: [
    VS,
    ['rf', 3, 'g', 'Qualidade dos reflexos no Baixo', 'Em um teste, foi a opção mais pesada do Siege: perto de 17% entre o máximo e o Baixo.', 'Vidro e piso molhado refletem menos.'],
    ['ao', 3, 'g', 'Oclusão de ambiente desligada', 'Perto de 12% em um teste.', 'Cantos ficam com menos sombra.'],
    ['fog', 2, 'g', 'Névoa volumétrica desligada', 'Em um teste, rendeu perto de 8%.', 'Só visual.'],
    ['sh', 2, 'b', 'Sombras no Médio', 'Alivia placa e processador.', 'No Baixo rende mais, mas some a sombra de quem está atrás da porta. Por isso o Médio.'],
    ['fx', 2, 'g', 'Sombreamento e efeitos visuais no Baixo, efeitos de lente desligados', 'Menos peso quando estoura granada e parede.', 'Fogo e faísca mais simples.'],
    ['up', 2, 'g', 'DLSS ou FSR em Qualidade, só se faltar FPS', 'Desenha o jogo menor e amplia.', 'De longe, a cabeça do inimigo fica menos nítida.'],
    ['tex', 1, 'g', 'Texturas de acordo com a memória da placa', 'Se cabem na memória, não pesam. O próprio menu mostra quanto vai usar.', 'Se passar da memória, o jogo trava ao virar a câmera.'], RX],
  pubg: [
    VS,
    ['low', 3, 'g', 'Sombras, efeitos, folhagem e pós-processamento no Muito baixo', 'São os que mais pesam, e o mato baixo ainda ajuda a enxergar.', 'O visual fica bem mais simples.'],
    ['dx', 2, 'b', 'DirectX 11 Aprimorado', 'É o mais estável para a maioria. O DirectX 12 pode dar travadas.', 'Em processador antigo de 4 núcleos, teste também o DirectX 11 comum. O jogo reinicia para trocar.'],
    ['vd', 2, 'c', 'Distância de visão no Baixo ou Muito baixo', 'Alivia o processador na queda do avião e nas cidades.', 'Casas e objetos de longe aparecem mais tarde. Jogadores continuam aparecendo na mesma distância.'],
    ['sm', 2, 'b', 'Taxa de quadros suavizada e desfoque de movimento desligados', 'A suavização prende o FPS.', 'Nada de útil se perde.'],
    ['rs', 2, 'g', 'Escala de renderização em 100', 'Acima disso pesa muito; abaixo rende, mas borra.', 'Só baixe se a placa for fraca: no PUBG, enxergar longe vale mais.'],
    ['tex', 1, 'g', 'Texturas de acordo com a memória da placa, anti-aliasing no Médio', 'Pesam pouco quando cabem na memória, e ajudam a ver de longe.', 'Com 4 GB ou menos, deixe texturas no Baixo.'],
    ['fov', 1, 'g', 'Campo de visão um pouco menor', 'A placa desenha menos coisa.', 'Você vê menos dos lados.']],
  cod: [
    ['up', 3, 'g', 'DLSS, FSR ou XeSS em Qualidade', 'É o que mais rende quando a placa limita.', 'A imagem perde um pouco de nitidez. Evite a geração de quadros em partida online: ela soma atraso.'],
    ['rt', 3, 'g', 'Ray tracing desligado', 'Pesa muito e não ajuda a jogar.', 'Luz e reflexos mais simples.'],
    VS,
    ['vr', 2, 'g', 'Meta de memória de vídeo (VRAM) em 60 a 70%', 'De fábrica vem perto de 90%. Com folga, a placa para de engasgar.', 'Texturas de longe podem carregar depois.'],
    ['sh', 2, 'g', 'Sombras, reflexos e oclusão de ambiente no Baixo', 'Depois do upscaling, é o que mais rende.', 'Visual mais simples.'],
    ['ot', 2, 'b', 'Streaming de textura sob demanda desligado', 'O jogo baixa textura da internet no meio da partida. Desligado, some uma causa de travada.', 'Algumas roupas e camuflagens aparecem com menos detalhe.'],
    ['tex', 2, 'g', 'Texturas no Baixo ou Normal', 'O jogo usa muita memória de vídeo.', 'Paredes e armas com menos detalhe.'],
    ['sd', 1, 'b', 'Espere os shaders terminarem antes de jogar', 'Depois de atualizar o jogo ou o driver, ele prepara os shaders no menu. Entrar antes dá travada.', 'São alguns minutos de espera.'], RX],
};
if (typeof module !== 'undefined') module.exports = { COMP, compOf, GUIAS };
