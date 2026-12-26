# OpenMouse

A aba Mouse usa a biblioteca `@openmouse/protocol`, do projeto [OpenMouse](https://github.com/OpenMouse-Project/openmouse), com licença GNU AGPL-3.0 (arquivo `LICENSE` desta pasta).

- `fonte.tgz`: o código da biblioteca, sem nenhuma mudança, do commit `da38edb512abda0cabde626f6f60c0aab914e8ae` de https://github.com/OpenMouse-Project/mouse-protocol (só os testes ficaram de fora).
- `entrada.ts`: o que o programa usa dela.
- `modelos.ts`: a lista de modelos compatíveis, tirada da tabela do OpenMouse por `modelos-gerar.mjs`.
- `gerar.mjs`: junta tudo em `mouse-lib.js` e `mouse-ids.json`, na raiz do projeto.

Para gerar de novo, na raiz do projeto: `npm install` e `node terceiros/openmouse/gerar.mjs`.
