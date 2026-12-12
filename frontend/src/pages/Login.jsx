import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border-2 border-[#181615] brutal-shadow p-8">
        <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332] mb-2">
          WELCOME BACK
        </p>
        <h1 className="font-display text-3xl tracking-tight uppercase mb-2">
          SIGN IN
        </h1>
        <p className="text-sm text-[#5C574F] mb-6">
          Pick up where your tickets left off.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-5 border-2 border-[#181615] bg-[#B85332]/15 px-4 py-3 text-sm font-medium text-[#181615]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-3 cursor-pointer"
          >
            {submitting ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#5C574F] text-center">
          New to VIBE. Tickets?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#181615] underline decoration-2 decoration-[#B85332] underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
