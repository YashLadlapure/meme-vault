import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import { LogoMark } from '../components/icons';

type Mode = 'login' | 'register';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ mode }: { mode: Mode }) {
  const { isAuthenticated, signIn } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  if (isAuthenticated) return <Navigate to="/" replace />;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((errs) => ({ ...errs, [key]: '' }));
    setFormError('');
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (isRegister && form.username.trim().length < 3) next.username = 'Use at least 3 characters';
    if (!EMAIL.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (!form.password) next.password = 'Enter a password';
    else if (isRegister && form.password.length < 8) next.password = 'Use at least 8 characters';
    if (isRegister && form.username.trim() && !/^[A-Za-z0-9_.-]+$/.test(form.username.trim())) {
      next.username = 'Letters, numbers, dots, dashes and underscores only';
    }
    return next;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const session = isRegister
        ? await api.auth.register(form.username.trim(), form.email.trim(), form.password)
        : await api.auth.login(form.email.trim(), form.password);
      signIn(session.user);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = (id: keyof typeof form, label: string, type: string, autoComplete: string) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={form[id]}
        onChange={set(id)}
        aria-invalid={Boolean(errors[id])}
        aria-describedby={errors[id] ? `${id}-err` : undefined}
      />
      {errors[id] && (
        <p id={`${id}-err`} className="field-error">
          {errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <main className="auth">
      <form className="auth-card glass" onSubmit={submit} noValidate>
        <LogoMark width={40} height={40} />
        <h1>{isRegister ? 'Create your vault' : 'Welcome back'}</h1>
        <p className="auth-sub">
          {isRegister ? 'Keep every meme in one place you can search.' : 'Sign in to open your library.'}
        </p>

        {formError && (
          <div className="form-error" role="alert">
            {formError}
          </div>
        )}

        {isRegister && field('username', 'Username', 'text', 'username')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'}
        </button>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </form>
    </main>
  );
}
