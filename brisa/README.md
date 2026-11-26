# Brisa

Visual redesign of the Vikunja v2.8.0 frontend (warm cream palette, violet accent, rounded cards), Spanish-first.

- `frontend/` changes: drawer, home dashboard, grouped list view with quick filters, Kanban, task detail, login, extra es-ES strings.
- `brisa/brisa.css`: theme layer injected by the proxy.
- `brisa/server.js`: small Node proxy in front of the stock Vikunja container. It injects `brisa.css` into the HTML and serves the patched frontend build (`frontend/dist`); API calls pass through unchanged.
- `brisa/vikunja-brisa.service`: systemd user unit for the proxy (`BRISA_PORT`, default 3457; upstream Vikunja on 127.0.0.1:3456).

Build: `cd frontend && pnpm install && pnpm build`.
