# apps.codehall.io

Showroom estático dos apps (MX Check, CNPJ Data, FIPE Data, UI Catalog): hero com túnel de estrelas em canvas, uma vitrine por app com preview animado, filtro por categoria e status ao vivo checado pelo navegador.

- Fonte: `index.html` (HTML + CSS + JS inline, sem build).
- Deploy: compose `apps-hub` no Dokploy (projeto Codehall), nginx com o HTML como `config` inline.
  `python3 apps/hub/compose.py` gera o compose. Mudou só o HTML → `compose.stop` + `compose.deploy`
  (o Docker não recria o container quando só um `config` muda).
- App novo: um `<article class="exhibit">` a mais (com `--accent`, `data-url`, `data-cat` e uma `.screen` de preview), um satélite na `.orbit` e itens no ticker.
