import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Logo, UserIcon, TruckIcon } from './Icons';

export function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand__mark">
            <Logo width={22} height={22} />
          </span>
          <span className="brand__text">
            <strong>Silk Road LLC</strong>
            <small>Driver Onboarding</small>
          </span>
        </NavLink>

        <nav className="topnav">
          <NavLink to="/dashboard" className="topnav__link">
            Dashboard
          </NavLink>
          <NavLink to="/onboarding" className="topnav__link">
            My Application
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="topnav__link">
              Owner Dashboard
            </NavLink>
          )}
        </nav>

        <div className="topbar__user">
          <span className="avatar" aria-hidden>
            <UserIcon width={18} height={18} />
          </span>
          <span className="topbar__name">{user?.name ?? 'Guest'}</span>
          <button className="btn btn--ghost btn--sm" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <footer className="footer">
        <TruckIcon width={16} height={16} />
        <span>
          Silk Road LLC · Carrier driver onboarding portal. Your documents are
          stored securely and only visible to you and the company owner.
        </span>
      </footer>
    </div>
  );
}
