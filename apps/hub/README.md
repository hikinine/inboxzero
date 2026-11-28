# apps.codehall.io

Página estática que lista os apps de dados (MX Check, CNPJ Data, FIPE Data), com status ao vivo checado pelo navegador.

- Fonte: `index.html` (HTML + CSS + JS inline, sem build).
- Deploy: compose `apps-hub` no Dokploy (projeto Codehall), nginx com o HTML como `config` inline.
  `python3 apps/hub/compose.py` gera o compose. Mudou só o HTML → `compose.stop` + `compose.deploy`
  (o Docker não recria o container quando só um `config` muda).
- App novo: um `<article class="card">` a mais, com `--accent` e `data-url`.
