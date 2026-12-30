#!/usr/bin/env python3
"""Gera o compose do Dokploy (compose "apps-hub", apps.codehall.io): nginx servindo index.html inline.
Uso: python3 apps/hub/compose.py > /tmp/hub-compose.yml  (e cole no compose, ou use compose.update)."""
from pathlib import Path

html = (Path(__file__).parent / "index.html").read_text()
body = "\n".join("      " + line for line in html.replace("$", "$$").splitlines())
print(f"""# Catálogo dos apps (apps.codehall.io). Gerado por apps/hub/compose.py a partir de apps/hub/index.html.
services:
  web:
    image: nginx:1.27-alpine
    restart: unless-stopped
    configs:
      - source: index
        target: /usr/share/nginx/html/index.html
    networks:
      - dokploy-network

configs:
  index:
    content: |
{body}

networks:
  dokploy-network:
    external: true""")
