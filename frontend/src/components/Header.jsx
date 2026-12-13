import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';

export function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  const handleConfirmLogout = () => {
    setConfirmingSignOut(false);
    logout();
    navigate('/');
  };

  const handleSectionLinkClick = (sectionId) => (e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      document
        .getElementById(sectionId)
        ?.scrollIntoView?.({ behavior: 'smooth' });
    }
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
              to="/#events-catalog"
              onClick={handleSectionLinkClick('events-catalog')}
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
            <Link
              to="/#how-it-works"
              onClick={handleSectionLinkClick('how-it-works')}
              className="hidden sm:inline hover:text-[#B85332] transition-colors"
            >
              HOW IT WORKS
            </Link>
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

      <ConfirmDialog
        open={confirmingSignOut}
        titleId="signout-dialog-title"
        eyebrow="CONFIRM ACTION"
        title="SIGN OUT?"
        message={`Are you sure you want to sign out${
          user?.name ? ` as ${user.name}` : ''
        }?`}
        cancelLabel="Stay Signed In"
        confirmLabel="Confirm Sign Out"
        onCancel={() => setConfirmingSignOut(false)}
        onConfirm={handleConfirmLogout}
      />
    </>
  );
}