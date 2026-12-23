# Plano da 1.4.0: avisar tudo, desfazer de verdade

Objetivo: extrair desempenho em CS2/jogos competitivos sem tirar função ou segurança do PC sem o usuário saber. Uso pessoal e entre amigos: gratuito, sem keys, login ou venda.

## Decisões
- Todo ajuste tem nível (`risk.js`): verde (sem perda), amarelo (perde uma função), vermelho (risco à proteção, estabilidade ou arquivos), com o que ganha, perde e como desfaz, em pt/en/es.
- Vermelho: só um por vez, com caixa "li e entendi". Nunca em preset ou recomendados; o processo principal também recusa vermelhos em lote.
- Amarelo em preset: aparece com a consequência e começa desmarcado.
- Desligar Defender e memória virtual continuam existindo, como vermelhos. Enquanto ligados pelo programa, há um aviso fixo no topo.
- Antes de aplicar, guarda o valor original (`undo.js`). Quem ativou em versão antiga, sem valor guardado, volta ao padrão do Windows.
- Ponto de restauração: relata criado / recente / falhou, e pergunta antes de seguir sem ele.
- Nível de otimização: só verdes de desempenho compatíveis com o PC.
- Iniciar com o Windows deixa de usar tarefa elevada (o .exe fica em pasta gravável pelo usuário).
- Backup da .cfg do CS2 antes de substituir. SystemResponsiveness = 10, não 0. Electron suportado. README correto.

## Fora desta versão
Modo Jogo, configuração de vídeo do CS2, perfil de GPU e teste de FPS (1.5.0).
