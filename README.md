# Banner API

API de banners (desktop + mobile) com painel de admin protegido por login. Next.js 15 + Neon Postgres + Vercel Blob.

## Endpoints

| Método | Rota | Acesso | O que faz |
|---|---|---|---|
| GET | `/api/banners` | público | Lista banners ativos e dentro do período, ordenados |
| POST | `/api/auth/login` | público | Login (`{username, password}`), grava cookie HttpOnly |
| POST | `/api/auth/logout` | logado | Encerra a sessão |
| GET/POST | `/api/admin/banners` | logado | Lista todos / cria |
| PUT/DELETE | `/api/admin/banners/:id` | logado | Edita / exclui (apaga as imagens do Blob) |
| POST | `/api/admin/upload` | logado | Token de upload direto para o Blob |

Painel: `/admin` (o marketing entra por `/login`).

Resposta de `GET /api/banners`:

```json
{ "banners": [
  { "id": 1, "alt": "Promo de verão", "link": "/verao",
    "desktop": "https://....public.blob.vercel-storage.com/...jpg",
    "mobile":  "https://....public.blob.vercel-storage.com/...jpg" }
]}
```

## Deploy no Vercel

1. Suba a pasta num repositório Git e importe no Vercel.
2. No projeto, aba **Storage**: crie um **Blob** store e um banco **Neon Postgres** (Marketplace). Isso preenche `BLOB_READ_WRITE_TOKEN` e `DATABASE_URL`.
3. Em **Settings → Environment Variables**, adicione:
   - `ADMIN_USER` – usuário do marketing
   - `ADMIN_PASSWORD_HASH` – gere com `npm install && npm run hash -- "senha-forte"`
   - `JWT_SECRET` – `openssl rand -base64 48`
   - `ALLOWED_ORIGIN` (opcional) – domínio do seu site, para restringir o CORS
4. Deploy. A tabela é criada sozinha na primeira requisição.

Rodar local: `cp .env.example .env.local`, preencha (escape os `$` do hash como `\$`), `npm install`, `npm run dev`.

## Usando no site

```html
<div id="banner"></div>
<script>
fetch('https://SEU-PROJETO.vercel.app/api/banners')
  .then(r => r.json())
  .then(({ banners }) => {
    const el = document.getElementById('banner');
    el.innerHTML = banners.map(b => `
      <a href="${b.link ?? '#'}">
        <picture>
          <source media="(max-width: 768px)" srcset="${b.mobile}">
          <img src="${b.desktop}" alt="${b.alt}" style="width:100%">
        </picture>
      </a>`).join('');
  });
</script>
```

Para carrossel, use a lista `banners` com a lib que preferir (Swiper, Splide...).

## Notas de segurança

- Senha guardada só como hash bcrypt; sessão em cookie HttpOnly/Secure/SameSite=Lax, válida por 8 h.
- Há 1 usuário compartilhado (via env). Para vários usuários, troque por uma tabela `users`.
- Ative o **Rate Limiting** no Vercel Firewall para `/api/auth/login`.
- O endpoint de upload só emite token para sessão válida; só aceita JPG/PNG/WebP/AVIF até 8 MB, e a API só aceita URLs do próprio Blob.
