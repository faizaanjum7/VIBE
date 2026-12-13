import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  const handleConfirmLogout = () => {
    setConfirmingSignOut(false);
    logout();
    navigate('/');
  };

  return (
    <>
      <header className="bg-[#F4F0E6] border-b-2 border-[#181615] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="flex items-baseline gap-2.5 group">
            <span className="font-display text-2xl tracking-tight text-[#181615]">
              VIBE.
            </span>
            <span className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#5C574F]">
              TICKETS
            </span>
          </Link>

          <nav className="flex items-center gap-6 font-mono-label text-xs uppercase tracking-widest">
            <Link
              to="/"
              className="hover:text-[#B85332] transition-colors"
            >
              EVENTS
            </Link>
            {isAuthenticated && (
              <Link
                to="/my-bookings"
                className="hover:text-[#B85332] transition-colors"
              >
                MY BOOKINGS
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin/events"
                className="hover:text-[#B85332] transition-colors font-bold text-[#B85332]"
              >
                ADMIN EVENTS
              </Link>
            )}
            <a
              href="/#how-it-works"
              className="hidden sm:inline hover:text-[#B85332] transition-colors"
            >
              HOW IT WORKS
            </a>
          </nav>

          <div className="flex items-center gap-3 font-mono-label text-xs uppercase tracking-widest">
            {isAuthenticated ? (
              <>
                <span className="hidden md:inline-flex items-center gap-2 px-2.5 py-1 border-2 border-[#181615] bg-[#D1B263]/40">
                  <span>{user.name}</span>
                  {isAdmin && (
                    <span className="bg-[#181615] text-[#F4F0E6] px-1.5 py-0.5 text-[10px]">
                      ADMIN
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmingSignOut(true)}
                  className="brutal-btn bg-white px-4 py-1.5 cursor-pointer"
                >
                  SIGN OUT
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-3 py-1.5 hover:text-[#B85332] transition-colors"
                >
                  REGISTER
                </Link>
                <Link
                  to="/login"
                  className="brutal-btn bg-white px-4 py-1.5"
                >
                  SIGN IN
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {confirmingSignOut && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
          className="fixed inset-0 z-50 bg-[#181615]/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-[#F4F0E6] border-2 border-[#181615] brutal-shadow p-6 space-y-4">
            <div>
              <p className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#B85332]">
                CONFIRM ACTION
              </p>
              <h2
                id="signout-dialog-title"
                className="font-display text-2xl uppercase tracking-tight mt-1"
              >
                SIGN OUT?
              </h2>
              <p className="text-sm text-[#5C574F] mt-2">
                Are you sure you want to sign out{user?.name ? ` as ${user.name}` : ''}?
              </p>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmingSignOut(false)}
                className="flex-1 brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="flex-1 brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest py-2.5 cursor-pointer"
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
