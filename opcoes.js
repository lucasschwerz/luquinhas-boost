// opcoes.js - opções de inicialização do CS2: o que cada uma faz, com chave para ligar, e a linha pronta para copiar.
// Conferido em 23/12/2026 com os comandos extraídos do próprio jogo (SteamDatabase/GameTracking-CS2): fps_max e fps_max_ui existem no CS2;
// fps_max_menu, que a versão anterior copiava, é do CS:GO e não existe mais.
const LOPT = [
  { id: 'exec', c: '+exec', on: 1, n: 'Carrega a sua config', d: 'Roda o arquivo da sua config toda vez que o jogo abre, sem precisar digitar nada no console.', w: 'O que você mudar no menu do jogo e também estiver na config volta ao valor da config.' },
  { id: 'fps', c: '+fps_max 0', on: 1, n: 'Tira o limite de FPS', d: 'Deixa o jogo gerar todos os quadros que o seu PC aguenta.', w: 'A placa de vídeo trabalha mais e esquenta mais.' },
  { id: 'fs', c: '-fullscreen', on: 1, n: 'Abre em tela cheia', d: 'Força a tela cheia ao abrir, mesmo que o jogo tenha guardado outro modo.', w: 'Se você joga em janela sem bordas, deixe desligada.' },
  { id: 'ui', c: '+fps_max_ui 120', on: 0, n: 'Segura o FPS nos menus', d: 'Limita a 120 quadros enquanto o menu do jogo está na tela. A placa de vídeo descansa e faz menos barulho.' },
  { id: 'con', c: '-console', on: 0, n: 'Abre com o console', d: 'Libera o console do jogo já ao abrir. A config deste programa também libera, então só ajuda quem não usa a config.' },
  { id: 'third', c: '-allow_third_party_software', on: 0, y: 1, n: 'Libera programas de fora', d: 'Desliga o Modo Confiável do CS2. Serve quando a captura do OBS ou os filtros da NVIDIA não funcionam no jogo.', w: 'Tira uma proteção do jogo. No CS:GO, a Valve avisou que jogar fora desse modo podia baixar o fator de confiança.' },
  { id: 'novid', c: '-novid', on: 1, old: 1, n: 'Pula o vídeo de abertura', d: 'Jogadores relatam que o CS2 já ignora esta opção. Deixar ligada não atrapalha.' },
  { id: 'nojoy', c: '-nojoy', on: 1, old: 1, n: 'Desliga o controle', d: 'Desde maio de 2024 o CS2 já abre ignorando controles, então ela ficou sem função. Deixar ligada não atrapalha.' },
  { id: 'vsync', c: '-forcenovsync', on: 1, old: 1, n: 'Desliga o V-Sync', d: 'Ninguém comprovou que ela muda algo no CS2. O que vale é o V-Sync no menu de vídeo do jogo.' },
  { id: 'high', c: '-high', on: 0, old: 1, n: 'Prioridade alta', d: 'Pede ao Windows para atender o jogo antes dos outros programas. O ganho nunca foi comprovado no CS2.', w: 'Em processador fraco, o som e o mouse podem travar.' },
];
const loOn = (o, m) => o && typeof o[m.id] === 'boolean' ? o[m.id] : !!m.on;
const loCmd = (m, cfg) => m.id === 'exec' ? `+exec ${cfg}` : m.c;
const loLine = (o, cfg) => LOPT.filter(m => m.id !== 'exec').concat(LOPT[0]).filter(m => loOn(o, m)).map(m => loCmd(m, cfg)).join(' '); // o +exec fica no fim, onde é fácil de achar
if (typeof module !== 'undefined') module.exports = { LOPT, loOn, loCmd, loLine };
