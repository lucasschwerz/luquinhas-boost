# OpenMouse

A aba Mouse é a interface do projeto [OpenMouse](https://github.com/OpenMouse-Project/openmouse), com licença GNU AGPL-3.0 (arquivo `LICENSE` desta pasta), dentro de um quadro separado do resto do programa.

- `openmouse.tgz`: o código da interface, sem nenhuma mudança, do commit `2cae3a09a260061634d68031aeb013c09c341f05` (só os testes e as imagens do site ficaram de fora).
- `casca/`: o que é deste programa. `Casca.tsx` é a tela em volta dos cartões, `tema.css` o visual, `textos.ts` e `textos/` o português e o espanhol, `hid.ts` o acesso aos aparelhos, `pergunta.ts` as confirmações, `imagens.ts` as fotos. Os arquivos `sem-*.ts` ficam no lugar de partes do site que não entram: estatísticas de uso, sons, o ajudante Bridge e teclados.
- `gerar.mjs`: junta tudo em `../../mouse/` e grava `../../mouse-ids.json`. A lista `REMENDOS` mostra cada linha do OpenMouse que muda, e o arquivo para com erro se alguma não encaixar.
- `modelos.ts`: a lista de modelos compatíveis, tirada da tabela do OpenMouse por `modelos-gerar.mjs`.

A conversa com os mouses vem dos pacotes `@openmouse/protocol` 0.92.0 ([código](https://github.com/OpenMouse-Project/mouse-protocol)) e `@openmouse/keyboard-protocol` 1.25.0, também AGPL-3.0, instalados pelo npm. A interface usa ainda `preact` (MIT) e `lucide-react` (ISC). `casca/rival-650.svg` é do projeto [Rivalcfg](https://github.com/flozz/rivalcfg) (WTFPL).

As fotos dos mouses são das marcas. Elas não estão aqui nem no instalador: a tela pede a do seu modelo ao servidor do OpenMouse.

Para gerar de novo, na raiz do projeto: `npm install` e `node terceiros/openmouse/gerar.mjs`.
