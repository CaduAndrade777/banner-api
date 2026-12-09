// Validacao do payload de banner (usado no POST e no PUT do admin).

function isBlobUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && url.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function isLink(u) {
  if (!u) return true;
  if (u.startsWith('/') && !u.startsWith('//')) return true;
  try {
    return ['http:', 'https:'].includes(new URL(u).protocol);
  } catch {
    return false;
  }
}

function parseDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export function parseBanner(body) {
  const b = body ?? {};
  const title = String(b.title ?? '').trim();
  if (!title) return { error: 'Informe um título' };
  if (!isBlobUrl(b.desktop_url)) return { error: 'Envie a imagem desktop' };
  if (!isBlobUrl(b.mobile_url)) return { error: 'Envie a imagem mobile' };

  const link_url = String(b.link_url ?? '').trim() || null;
  if (!isLink(link_url)) return { error: 'Link inválido (use http(s):// ou /caminho)' };

  const starts_at = parseDate(b.starts_at);
  const ends_at = parseDate(b.ends_at);
  if (starts_at === undefined || ends_at === undefined) return { error: 'Data inválida' };
  if (starts_at && ends_at && ends_at <= starts_at) return { error: 'O fim deve ser depois do início' };

  return {
    data: {
      title: title.slice(0, 200),
      alt: String(b.alt ?? '').trim().slice(0, 300),
      link_url,
      desktop_url: b.desktop_url,
      mobile_url: b.mobile_url,
      position: Number.parseInt(b.position, 10) || 0,
      active: b.active !== false,
      starts_at,
      ends_at,
    },
  };
}
