'use client';
import { useEffect, useState } from 'react';
import { upload } from '@vercel/blob/client';

const empty = {
  id: null, title: '', alt: '', link_url: '', desktop_url: '', mobile_url: '',
  position: 0, active: true, starts_at: '', ends_at: '',
};

// Medidas ideais, de acordo com o CSS do site (object-fit: cover corta o que passar da proporção)
const SPECS = {
  desktop: { w: 1920, h: 600, minW: 1200, orient: 'landscape', hint: '1920 × 600 px (horizontal, proporção 3,2:1)' },
  mobile: { w: 800, h: 1200, minW: 600, orient: 'portrait', hint: '800 × 1200 px (vertical, proporção 2:3)' },
};
const MAX_MB = 8;
const MB = 1024 * 1024;

const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const toIso = (v) => (v ? new Date(v).toISOString() : null);
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : null);

function readSize(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler esta imagem.')); };
    img.src = url;
  });
}

// Erros bloqueiam o envio; avisos deixam enviar, mas alertam.
async function checkImage(kind, file) {
  const s = SPECS[kind];
  if (file.size > MAX_MB * MB) {
    return { error: `Arquivo de ${(file.size / MB).toFixed(1)} MB. O máximo é ${MAX_MB} MB.` };
  }
  let size;
  try { size = await readSize(file); } catch (e) { return { error: e.message }; }
  const { w, h } = size;

  if (s.orient === 'landscape' && w <= h) {
    return { error: `Imagem vertical (${w}×${h}). O banner desktop precisa ser horizontal. Ideal: ${s.hint}.` };
  }
  if (s.orient === 'portrait' && h <= w) {
    return { error: `Imagem horizontal (${w}×${h}). O banner mobile precisa ser vertical. Ideal: ${s.hint}.` };
  }
  if (w < s.minW) {
    return { error: `Largura de ${w}px é pequena demais (mínimo ${s.minW}px). Ideal: ${s.hint}.` };
  }

  const warns = [];
  if (Math.abs(w / h / (s.w / s.h) - 1) > 0.1) {
    warns.push(`Proporção diferente da ideal: as bordas podem ser cortadas no site. Ideal: ${s.hint}.`);
  }
  if (w < s.w * 0.9) {
    warns.push(`Resolução abaixo da ideal (${s.w}px de largura): pode ficar menos nítida.`);
  }
  if (file.size > 1.5 * MB) {
    warns.push(`Arquivo de ${(file.size / MB).toFixed(1)} MB. Comprimir (por exemplo, WebP) deixa o site mais rápido.`);
  }
  return { w, h, warns };
}

function Feedback({ info }) {
  if (!info) return null;
  if (info.error) return <p className="msg bad">✕ {info.error}</p>;
  return (
    <div>
      <p className={`msg ${info.warns.length ? 'warn' : 'ok'}`}>
        {info.warns.length ? '⚠' : '✓'} Imagem de {info.w} × {info.h} px
      </p>
      {info.warns.map((w) => <p key={w} className="msg warn">{w}</p>)}
    </div>
  );
}

export default function Admin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [info, setInfo] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [username, setUsername] = useState('');
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function load() {
    const res = await fetch('/api/admin/banners');
    if (res.status === 401) return (location.href = '/login');
    setItems((await res.json()).banners);
  }
  useEffect(() => {
    load();
    fetch('/api/admin/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setUsername(d.username))
      .catch(() => {});
  }, []);

  async function pick(kind, file) {
    if (!file) return;
    setMsg('');
    const result = await checkImage(kind, file);
    if (result.error) {
      setInfo((i) => ({ ...i, [kind]: result }));
      return; // imagem recusada, nada e enviado
    }
    setBusy(true);
    setMsg(`Enviando imagem ${kind}...`);
    try {
      const blob = await upload(`banners/${kind}-${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/admin/upload',
      });
      set(kind === 'desktop' ? 'desktop_url' : 'mobile_url', blob.url);
      setInfo((i) => ({ ...i, [kind]: result }));
      setMsg('');
    } catch (e) {
      setMsg(e.message || 'Falha no upload');
    }
    setBusy(false);
  }

  function reset() {
    setForm(empty);
    setInfo({});
    setMsg('');
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const res = await fetch(form.id ? `/api/admin/banners/${form.id}` : '/api/admin/banners', {
      method: form.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        starts_at: toIso(form.starts_at),
        ends_at: toIso(form.ends_at),
      }),
    });
    if (res.ok) {
      reset();
      await load();
    } else {
      setMsg((await res.json().catch(() => ({}))).error || 'Erro ao salvar');
    }
    setBusy(false);
  }

  async function toggle(b) {
    await fetch(`/api/admin/banners/${b.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...b, active: !b.active }),
    });
    load();
  }

  async function remove(b) {
    if (!confirm(`Excluir o banner "${b.title}"?`)) return;
    await fetch(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
    load();
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    location.href = '/login';
  }

  async function persistOrder(next) {
    const res = await fetch('/api/admin/banners/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: next.map((b) => b.id) }),
    });
    if (!res.ok) {
      setMsg('Não foi possível salvar a nova ordem.');
      load();
    }
  }

  function applyOrder(next) {
    setItems(next.map((b, i) => ({ ...b, position: i })));
    persistOrder(next);
  }

  function dropOn(targetId) {
    const from = items.findIndex((b) => b.id === dragId);
    const to = items.findIndex((b) => b.id === targetId);
    setDragId(null);
    setOverId(null);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    applyOrder(next);
  }

  function nudge(index, dir) {
    const to = index + dir;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    applyOrder(next);
  }

  return (
    <>
      <header className="brandbar">
        <div className="brandbar-in">
          <img className="brand-logo" src="/logo-horizontal-branca.png" alt="Ultrimagem" />
          <div className="brandbar-right">
            <div className="welcome">
              <small>Painel de banners</small>
              Bem-vindo{username ? <>, <b>{username}</b></> : ''}
            </div>
            <button className="ghost" onClick={logout}>Sair</button>
          </div>
        </div>
      </header>

      <div className="wrap">
        <form className={`card ${form.id ? 'editing' : ''}`} onSubmit={save}>
          <h2>{form.id ? `Editando: ${form.title}` : 'Novo banner'}</h2>
          <p className="hint">Envie uma imagem para computador e outra para celular. O banner novo entra no fim da fila.</p>

          <div className="grid">
            <div>
              <label>Título (uso interno)</label>
              <input type="text" value={form.title} onChange={(e) => set('title', e.target.value)} required />
            </div>
            <div>
              <label>Texto alternativo (acessibilidade)</label>
              <input type="text" value={form.alt} onChange={(e) => set('alt', e.target.value)} />
            </div>
            <div className="full">
              <label>Link ao clicar (opcional)</label>
              <input type="text" placeholder="https://... ou /medicina-fetal" value={form.link_url ?? ''} onChange={(e) => set('link_url', e.target.value)} />
              <p className="hint">Páginas do site começam com barra (/medicina-fetal). Links externos começam com https://.</p>
            </div>

            <div className={`dropbox ${form.desktop_url ? 'has' : ''}`}>
              <label>Imagem para computador</label>
              <p className="spec">Ideal: {SPECS.desktop.hint}. JPG, PNG, WebP ou AVIF, até {MAX_MB} MB.</p>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { pick('desktop', e.target.files[0]); e.target.value = ''; }} />
              <Feedback info={info.desktop} />
              {form.desktop_url && <p style={{ marginTop: 10 }}><img className="t-desk" style={{ width: '100%', maxWidth: 320, borderRadius: 6 }} src={form.desktop_url} alt="" /></p>}
            </div>

            <div className={`dropbox ${form.mobile_url ? 'has' : ''}`}>
              <label>Imagem para celular</label>
              <p className="spec">Ideal: {SPECS.mobile.hint}. JPG, PNG, WebP ou AVIF, até {MAX_MB} MB.</p>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { pick('mobile', e.target.files[0]); e.target.value = ''; }} />
              <Feedback info={info.mobile} />
              {form.mobile_url && <p style={{ marginTop: 10 }}><img className="t-mob" style={{ width: 90, borderRadius: 6 }} src={form.mobile_url} alt="" /></p>}
            </div>

            <div>
              <label>Começa em (opcional)</label>
              <input type="datetime-local" value={form.starts_at} onChange={(e) => set('starts_at', e.target.value)} />
            </div>
            <div>
              <label>Termina em (opcional)</label>
              <input type="datetime-local" value={form.ends_at} onChange={(e) => set('ends_at', e.target.value)} />
            </div>
            <div className="full">
              <label className="check">
                <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
                Banner ativo (aparece no site)
              </label>
            </div>
          </div>

          <div style={{ marginTop: 18, display: 'flex', gap: 8 }}>
            <button disabled={busy}>{form.id ? 'Salvar alterações' : 'Criar banner'}</button>
            {form.id && <button type="button" className="sec" onClick={reset}>Cancelar</button>}
          </div>
          {msg && <p className="err">{msg}</p>}
        </form>

        <div className="card">
          <div className="list-head">
            <h2>Banners cadastrados</h2>
            <p className="hint">Arraste pelo ⋮⋮ (ou use as setas) para mudar a ordem. O primeiro aparece primeiro no site.</p>
          </div>

          {items.length === 0 && <p className="hint" style={{ marginTop: 16 }}>Nenhum banner ainda.</p>}

          {items.map((b, i) => (
            <div
              key={b.id}
              className={`row ${i === 0 ? 'first' : ''} ${dragId === b.id ? 'dragging' : ''} ${overId === b.id && dragId !== b.id ? 'over' : ''}`}
              draggable
              onDragStart={() => setDragId(b.id)}
              onDragOver={(e) => { e.preventDefault(); if (overId !== b.id) setOverId(b.id); }}
              onDrop={(e) => { e.preventDefault(); dropOn(b.id); }}
              onDragEnd={() => { setDragId(null); setOverId(null); }}
            >
              <span className="handle" title="Arraste para reordenar">⋮⋮</span>
              <span className="pos">{i + 1}</span>
              <div className="arrows">
                <button type="button" className="sec icon" disabled={i === 0} onClick={() => nudge(i, -1)} aria-label="Subir">▲</button>
                <button type="button" className="sec icon" disabled={i === items.length - 1} onClick={() => nudge(i, 1)} aria-label="Descer">▼</button>
              </div>
              <div className="thumbs">
                <img className="t-desk" src={b.desktop_url} alt="" draggable={false} />
                <img className="t-mob" src={b.mobile_url} alt="" draggable={false} />
              </div>
              <div className="info">
                <b>{b.title}</b>
                <small>
                  {b.starts_at || b.ends_at
                    ? `${b.starts_at ? `de ${fmt(b.starts_at)}` : ''} ${b.ends_at ? `até ${fmt(b.ends_at)}` : ''}`
                    : 'Sem período definido'}
                </small>
              </div>
              <span className={`badge ${b.active ? 'on' : ''}`}>{b.active ? 'Ativo' : 'Inativo'}</span>
              <div className="actions">
                <button className="sec" onClick={() => toggle(b)}>{b.active ? 'Desativar' : 'Ativar'}</button>
                <button
                  className="sec"
                  onClick={() => {
                    setForm({ ...b, link_url: b.link_url ?? '', starts_at: toLocal(b.starts_at), ends_at: toLocal(b.ends_at) });
                    setInfo({});
                    scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Editar
                </button>
                <button className="danger" onClick={() => remove(b)}>Excluir</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
