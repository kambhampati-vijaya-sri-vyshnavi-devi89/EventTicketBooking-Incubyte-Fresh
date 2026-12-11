import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink text-white' : 'hover:bg-ink/10'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-mist/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          stubby<span className="text-iris">.</span>
        </Link>
        {user && (
          <>
            <button className="btn-ghost sm:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
            <nav className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col gap-1 border-b border-ink/10 bg-mist p-4 sm:static sm:flex sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0`}
                 onClick={() => setOpen(false)}>
              <NavLink to="/" end className={link}>Events</NavLink>
              <NavLink to="/bookings" className={link}>My bookings</NavLink>
              {user.role === 'ADMIN' && <NavLink to="/admin" className={link}>Manage events</NavLink>}
              <span className="px-3 text-sm text-ink/60">{user.name}</span>
              <button className="btn-ghost" onClick={() => { logout(); nav('/login'); }}>Log out</button>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
