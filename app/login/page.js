'use client';
import { useState } from 'react';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: f.get('username'), password: f.get('password') }),
    });
    if (res.ok) {
      location.href = '/admin';
    } else {
      setError((await res.json().catch(() => ({}))).error || 'Erro ao entrar');
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <h1>Painel de banners</h1>
        <div>
          <label htmlFor="u">Usuário</label>
          <input id="u" name="username" type="text" autoComplete="username" required />
        </div>
        <div>
          <label htmlFor="p">Senha</label>
          <input id="p" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
        {error && <p className="err">{error}</p>}
      </form>
    </div>
  );
}
