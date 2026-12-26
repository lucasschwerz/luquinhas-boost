# Luquinhas Boost

Programa gratuito para Windows que limpa e otimiza o PC para jogar **CS2**, com visual escuro (ou claro), cor personalizável e animações discretas. Disponível em português, inglês e espanhol.

## O que ele faz

- **Início:** guia de 3 passos para quem está começando, atalhos para otimizar, limpar e analisar o PC, uso ao vivo das peças e o Modo Jogo.
- **Análise do PC:** só lê. Olha Windows, hardware, BIOS e o que rouba FPS, dá uma nota e mostra uma lista do que mais pesa para o que menos pesa. O botão **Copiar relatório** monta um texto sem dados pessoais para pedir ajuda.
- **CS2:** opções de inicialização explicadas, cada uma com a sua chave, 100 miras de jogadores profissionais desenhadas em escala, com favoritas e botão de copiar, e duas configs editáveis. Se já existir uma config com o mesmo nome, uma cópia é guardada antes.
- **VALORANT:** 84 miras de jogadores de time para copiar, conversor de sensibilidade do CS2, dicas e o que o Vanguard pede no seu PC.
- **Sensibilidade:** converte a sensibilidade do mouse entre 76 jogos, com DPI diferente se precisar, e mostra quantos centímetros a mão anda para dar uma volta.
- **Mouse:** todos os ajustes do [OpenMouse](https://github.com/OpenMouse-Project/openmouse) dentro do programa, sem o programa da marca: DPI, polling rate, LOD, filtros, sensor, botões, luzes, macros e perfis, conforme o que o seu modelo aceita. Funciona com fio e sem fio. Nada vai para o mouse até você aplicar, e dá para voltar ao original. Modelos que ninguém confirmou ainda aparecem como experimentais.
- **Ajustes:** 56 ajustes do Windows com selo Seguro, Cuidado ou Arriscado, estrela nos recomendados e presets prontos ou seus. O botão de informação mostra o que você ganha e o que perde. Os mais delicados ficam bloqueados até você pedir.
- **Hardware:** placa de vídeo (inclusive o perfil global da NVIDIA), processador, memória, mouse e teclado, discos e timer.
- **BIOS:** análise, verificador da FACEIT, da Gamers Club e do Vanguard, os erros VAN explicados e passo a passo para a sua placa. O programa não altera a BIOS.
- **Limpeza:** um clique, ou separada em Rápida, Avançada, RAM e Registro. Senhas, cookies, histórico do navegador e downloads nunca entram. O registro tem cópia para voltar.
- **Mais FPS:** um botão que olha o processador, a placa e a memória e ativa só o que dá FPS naquele PC. Mostra antes o que cada item ganha, o que custa e o que ficou de fora. Em Ryzen de dois chips, Intel com dois tipos de núcleo e notebook, avisa quando um ajuste pode piorar.
- **Modo Jogo:** quando o jogo abre, ajusta a energia, deixa os programas de fundo atrás dele e fecha os que você escolher. Quando o jogo fecha, tudo volta. A aba também tem os **Ladrões de FPS** (gravação ligada, cabo na placa-mãe, monitor abaixo da taxa, RAM cheia...), guias de FPS para sete jogos competitivos e o **Antes e depois**, que diz se a mudança rendeu ou se foi só variação. Reconhece jogos da Steam, Epic, EA, Ubisoft, Rockstar, Battle.net, GOG, Riot, Xbox e Roblox.
- **Drivers:** compara com o Windows Update e com o site da NVIDIA. Só baixa ou instala quando você clica.
- **Restaurar:** histórico de 30 dias, desfazer de cada item e pontos de restauração do Windows.
- **Inicialização:** escolha o que abre junto com o Windows. É o mesmo interruptor do Gerenciador de Tarefas e não desinstala nada.
- **Monitor:** avisa quando a tela está abaixo da taxa máxima e troca com um clique, voltando sozinho se você não confirmar em 15 segundos.
- **Relatório da partida:** com o Modo Jogo ligado, lê a cada 10 segundos o uso e a temperatura da placa, o processador e a memória. No fim, diz o que limitou o FPS. Não mede FPS e não toca no jogo.
- **O que muda por baixo:** cada ajuste mostra as chaves do registro, os serviços e os comandos, com o valor de antes e o de agora.
- **Backup:** salva ajustes, presets, cores, miras favoritas, Modo Jogo, guias marcados, comparações e a config do CS2 em um arquivo. Na volta, os ajustes passam pela lista de avisos, e os arriscados não entram.
- **Conexão:** mede ping, oscilação e perda até o roteador, a internet e os servidores do CS2, do VALORANT (estimativa, pela Amazon de São Paulo) e do Fortnite, e diz em que trecho está o problema.
- **Utilitários:** consertos do Windows, plano de energia e DNS.
- **Aplicativos:** instala programas pelo winget e desinstala os que você tem.
- **Configurações:** nome, idioma, qualquer cor (inclusive branco), Vigia de ajustes, bandeja, atualizações e limpeza dos arquivos do próprio programa.

O **Vigia de ajustes** confere se o Windows desfez algo que você ligou e mostra um aviso para religar. Ele nunca religa sozinho.

## Segurança

- O código é aberto: os ajustes do Windows estão no `main.js` e no `extras.js` (nomes e presets no `catalogo.js`), os riscos de cada um no `risk.js` e o desfazer no `engine.js` e `undo.js`.
- Antes de mudar um ajuste, ele guarda o **valor original** do seu PC. Também tenta criar um **ponto de restauração**; se o Windows não deixar, ele avisa e pergunta se você quer continuar.
- Ajustes **Arriscados** (antivírus, OneDrive, Isolamento de Núcleo e ticking dinâmico) nunca entram em presets nem nos recomendados. Eles só ativam um por vez. Enquanto uma proteção estiver desligada pelo programa, um aviso fica no topo.
- A aba Mouse só fala com o mouse enquanto está aberta na tela. Ela não lê movimento nem teclado (só o que você aperta ao gravar uma macro ou um atalho) e não atualiza o firmware. Ela usa a internet para duas coisas: a foto do seu modelo, no servidor do OpenMouse (`img.openmouse.app`), e a lista de versões de firmware (`cdn.jsdelivr.net`).
- É gratuito, sem chave, login ou venda.
- Não há telemetria: erros ficam em um arquivo no seu PC, e só saem dele se você salvar o relatório e mandar para alguém.
- Conexões com a internet: GitHub (versão nova, atualização e lista de miras), NVIDIA (versão do driver), sites dos fabricantes, Google e DuckDuckGo (só para buscar os ícones dos apps), Epic Games (capa dos jogos dela) e, quando você pede, winget, Windows Update e o teste de conexão (Steam, Epic, Amazon, Cloudflare e Google). Seus arquivos e configurações não são enviados.
- Ele abre normalmente. Quando um ajuste ou limpeza precisa de permissão de **administrador**, aparece um botão *Reiniciar como administrador* no topo.

## Como baixar

Entre em **Releases**, baixe o instalador (`Luquinhas Boost Setup`) da versão mais recente e abra.

### Aviso do Windows / antivírus

Como o programa ainda não tem assinatura digital paga, o Windows SmartScreen pode mostrar "editor desconhecido". Clique em *Mais informações* e depois em *Executar assim mesmo*. Por mexer no registro e apagar arquivos temporários, alguns antivírus podem reclamar de programas assim (falso positivo). O código está aberto para você conferir.

## Como rodar pelo código

1. Instale o [Node.js](https://nodejs.org) (versão LTS, 22.12 ou mais nova).
2. Dê dois cliques em `INICIAR.bat` (ou rode `npm install` e `npm start`).

## Como gerar o instalador

Dê dois cliques em `GERAR-INSTALADOR.bat`. O instalador aparece na pasta `dist`.

Para publicar uma versão: aumente `version` no `package.json`, escreva `docs/notas-X.Y.Z.md` e, no GitHub, abra Actions > Release > Run workflow. O GitHub testa no Windows, gera o instalador e cria a Release sozinho.

## Licença

O programa é livre, com a licença [GNU AGPL-3.0](LICENSE). Você pode usar, copiar e modificar. Se distribuir uma versão modificada, ela precisa continuar com o código aberto e com esta mesma licença.

A aba Mouse é a interface do projeto [OpenMouse](https://github.com/OpenMouse-Project/openmouse) (AGPL-3.0), com o visual e os textos deste programa, e usa a biblioteca [`@openmouse/protocol`](https://github.com/OpenMouse-Project/mouse-protocol) (AGPL-3.0). O código deles e o que foi mudado estão em [`terceiros/openmouse`](terceiros/openmouse). O acesso aos mouses da Razer usa o [`node-hid`](https://github.com/node-hid/node-hid) (MIT / BSD). As marcas citadas e as fotos dos mouses são dos seus donos, e o programa não tem ligação com elas.

## Aviso

Use por sua conta e risco. Os ganhos de FPS dependem do seu PC, e o programa não faz milagres.

Para mudar uma mira sem lançar versão: abra o [`miras.txt`](miras.txt) no GitHub, clique no lápis, troque o código do jogador, atualize a data e salve em `main` (Commit changes). Os programas abertos recebem em até 3 horas, e o botão “Procurar lista mais nova” busca na hora. Em Actions, o item “Conferir miras” fica verde se está tudo certo ou mostra a linha errada, que o programa pula.
