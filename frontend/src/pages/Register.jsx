import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border-2 border-[#181615] brutal-shadow p-8">
        <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332] mb-2">
          JOIN THE CROWD
        </p>
        <h1 className="font-display text-3xl tracking-tight uppercase mb-2">
          CREATE ACCOUNT
        </h1>
        <p className="text-sm text-[#5C574F] mb-6">
          Book movies, gigs, comedy nights, and match days in seconds.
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
              htmlFor="register-name"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Name
            </label>
            <input
              id="register-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Email
            </label>
            <input
              id="register-email"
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
              htmlFor="register-password"
              className="block font-mono-label text-xs uppercase tracking-wider mb-1.5"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3.5 py-2.5 text-sm focus:outline-none focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-3 cursor-pointer"
          >
            {submitting ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#5C574F] text-center">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#181615] underline decoration-2 decoration-[#B85332] underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
