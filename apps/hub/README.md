# apps.codehall.io

Showroom estático dos apps (MX Check, CNPJ Data, FIPE Data, UI Catalog, Sprinta, Atools): visual no estilo Linear (fundo quase preto, Inter, bordas de 1px): hero com o índice dos apps, um card por app com um mock do produto em HTML/CSS, filtro por categoria e status ao vivo checado pelo navegador.

- Fonte: `index.html` (HTML + CSS + JS inline, sem build).
- Deploy: compose `apps-hub` no Dokploy (projeto Codehall), nginx com o HTML como `config` inline.
  `python3 apps/hub/compose.py` gera o compose. Mudou só o HTML → `compose.stop` + `compose.deploy`
  (o Docker não recria o container quando só um `config` muda).
- App novo: um `<article class="app rv">` a mais dentro de `#apps`, com `id`, `data-cat` (`dados`, `dev` ou `times`), `data-url`,
  `data-tagline` e `style="--accent:#…"`; dentro, `.info` (com `.app-name`, `.app-icon` e um `.status[data-status]`) e
  `.stage > .win` com o mock. O índice do hero, os contadores dos filtros, o "X de N no ar" e o rodapé saem dos
  `<article>` sozinhos. Categoria nova: um botão `data-f` nos filtros (e na barra lateral do hero) e uma entrada em `CATS` no script.
