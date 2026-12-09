'use client';
import { useEffect, useState } from 'react';
import { upload } from '@vercel/blob/client';

const empty = {
  id: null, title: '', alt: '', link_url: '', desktop_url: '', mobile_url: '',
  position: 0, active: true, starts_at: '', ends_at: '',
};

const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const toIso = (v) => (v ? new Date(v).toISOString() : null);
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : null);

export default function Admin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function load() {
    const res = await fetch('/api/admin/banners');
    if (res.status === 401) return (location.href = '/login');
    setItems((await res.json()).banners);
  }
  useEffect(() => { load(); }, []);

  async function pick(kind, file) {
    if (!file) return;
    setBusy(true);
    setMsg(`Enviando imagem ${kind}...`);
    try {
      const blob = await upload(`banners/${kind}-${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/admin/upload',
      });
      set(kind === 'desktop' ? 'desktop_url' : 'mobile_url', blob.url);
      setMsg('');
    } catch (e) {
      setMsg(e.message || 'Falha no upload');
    }
    setBusy(false);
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
        position: Number(form.position) || 0,
        starts_at: toIso(form.starts_at),
        ends_at: toIso(form.ends_at),
      }),
    });
    if (res.ok) {
      setForm(empty);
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

  return (
    <div className="wrap">
      <div className="top">
        <h1>Banners do site</h1>
        <button className="sec" onClick={logout}>Sair</button>
      </div>

      <form className="card" onSubmit={save}>
        <h2>{form.id ? `Editando: ${form.title}` : 'Novo banner'}</h2>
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
            <input type="text" placeholder="https://... ou /promocao" value={form.link_url ?? ''} onChange={(e) => set('link_url', e.target.value)} />
          </div>
          <div>
            <label>Imagem desktop</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => pick('desktop', e.target.files[0])} />
            <p className="hint">Sugestão: 1920×600. Máx. 8 MB.</p>
            {form.desktop_url && <img className="t-desk" src={form.desktop_url} alt="" />}
          </div>
          <div>
            <label>Imagem mobile</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => pick('mobile', e.target.files[0])} />
            <p className="hint">Sugestão: 800×1000. Máx. 8 MB.</p>
            {form.mobile_url && <img className="t-mob" src={form.mobile_url} alt="" />}
          </div>
          <div>
            <label>Ordem (menor aparece primeiro)</label>
            <input type="number" value={form.position} onChange={(e) => set('position', e.target.value)} />
          </div>
          <div>
            <label>&nbsp;</label>
            <label style={{ fontWeight: 400 }}>
              <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Ativo
            </label>
          </div>
          <div>
            <label>Começa em (opcional)</label>
            <input type="datetime-local" value={form.starts_at} onChange={(e) => set('starts_at', e.target.value)} />
          </div>
          <div>
            <label>Termina em (opcional)</label>
            <input type="datetime-local" value={form.ends_at} onChange={(e) => set('ends_at', e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
          <button disabled={busy}>{form.id ? 'Salvar alterações' : 'Criar banner'}</button>
          {form.id && <button type="button" className="sec" onClick={() => setForm(empty)}>Cancelar</button>}
        </div>
        {msg && <p className="err">{msg}</p>}
      </form>

      <div className="card">
        <h2>Banners cadastrados</h2>
        {items.length === 0 && <p className="hint">Nenhum banner ainda.</p>}
        {items.map((b) => (
          <div className="row" key={b.id}>
            <div className="thumbs">
              <img className="t-desk" src={b.desktop_url} alt="" />
              <img className="t-mob" src={b.mobile_url} alt="" />
            </div>
            <div className="info">
              <b>{b.title}</b>
              <small>
                Ordem {b.position}
                {b.starts_at && ` · de ${fmt(b.starts_at)}`}
                {b.ends_at && ` · até ${fmt(b.ends_at)}`}
              </small>
            </div>
            <span className={`badge ${b.active ? 'on' : ''}`}>{b.active ? 'Ativo' : 'Inativo'}</span>
            <button className="sec" onClick={() => toggle(b)}>{b.active ? 'Desativar' : 'Ativar'}</button>
            <button className="sec" onClick={() => { setForm({ ...b, link_url: b.link_url ?? '', starts_at: toLocal(b.starts_at), ends_at: toLocal(b.ends_at) }); scrollTo({ top: 0, behavior: 'smooth' }); }}>Editar</button>
            <button className="danger" onClick={() => remove(b)}>Excluir</button>
          </div>
        ))}
      </div>
    </div>
  );
}
