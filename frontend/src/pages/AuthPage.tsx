import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

/** One component serves both /login and /register. */
export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      isLogin ? await login(f.email, f.password) : await register(f.name, f.email, f.password);
      nav('/');
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <main className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-2">
      <section>
        <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
          Your seat is waiting.
        </h1>
        <p className="mt-4 max-w-sm text-lg text-ink/70">
          Concerts, conferences, matches and plays. Pick how many tickets you need and you’re in.
        </p>
      </section>
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-ink/10">
        <h2 className="text-2xl font-extrabold">{isLogin ? 'Log in' : 'Create your account'}</h2>
        {!isLogin && (
          <div>
            <label htmlFor="name" className="label">Name</label>
            <input id="name" className="field" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" className="field" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password{!isLogin && ' (at least 8 characters)'}</label>
          <input id="password" type="password" className="field" required minLength={isLogin ? undefined : 8}
                 value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-coral">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="text-center text-sm text-ink/70">
          {isLogin ? <>New here? <Link className="font-semibold text-iris underline" to="/register">Create an account</Link></>
                   : <>Already registered? <Link className="font-semibold text-iris underline" to="/login">Log in</Link></>}
        </p>
      </form>
    </main>
  );
}
