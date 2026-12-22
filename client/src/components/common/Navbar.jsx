import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import { BrandLogo, Button } from './UI';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/packages', label: 'Packages' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export const Navbar = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#EFE7DA]">
      <div className="w-full px-4 sm:px-6 lg:px-10 h-18 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#5A1828] border-b-2 border-[#C8A253] pb-1'
                    : 'text-[#2B211E] hover:text-[#5A1828]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-xl text-[#3D0E1B] hover:bg-[#EFE7DA] transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5A1828] text-[#FAF6F0] text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-[#EFE7DA] shadow-xl overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#FAF6F0] border-b border-[#EFE7DA]">
                      <span className="font-semibold text-sm text-[#3D0E1B]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs text-[#5A1828] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#EFE7DA]">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#6E5A52] p-4 text-center">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n._id}
                            onClick={() => {
                              markRead(n._id);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[#FAF6F0] transition-colors cursor-pointer ${
                              !n.isRead ? 'bg-[#EFE7DA]/40' : ''
                            }`}
                          >
                            <div className="text-xs font-semibold text-[#3D0E1B]">{n.title}</div>
                            <div className="text-xs text-[#6E5A52] line-clamp-2 mt-0.5">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(isAdmin ? '/admin' : '/customer/dashboard')}
              >
                {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                {isAdmin ? 'Admin Portal' : 'My Dashboard'}
              </Button>

              {!isAdmin && (
                <Button size="sm" onClick={() => navigate('/customer/book')}>
                  Book Event
                </Button>
              )}

              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-[#6E5A52] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                title={`Sign out (${user?.fullName})`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-[#3D0E1B] hover:text-[#5A1828] px-3 py-2"
              >
                Sign In
              </Link>
              <Button size="sm" onClick={() => navigate('/register')}>
                Book Your Event
              </Button>
            </>
          )}
        </div>

        {/* Mobile Drawer Trigger */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="lg:hidden p-2 rounded-xl text-[#3D0E1B] hover:bg-[#EFE7DA]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative ml-auto w-72 max-w-[85vw] h-full bg-[#FAF6F0] shadow-2xl flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE7DA]">
              <BrandLogo compact />
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg text-[#3D0E1B]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-2 py-6">
              {PUBLIC_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      isActive ? 'bg-[#5A1828] text-[#FAF6F0]' : 'text-[#2B211E] hover:bg-[#EFE7DA]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto pt-4 border-t border-[#EFE7DA] flex flex-col gap-2.5">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2.5 px-2 py-1 text-xs text-[#6E5A52]">
                    <User className="w-4 h-4 text-[#5A1828]" />
                    <span className="truncate font-medium text-[#2B211E]">{user?.fullName}</span>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(isAdmin ? '/admin' : '/customer/dashboard');
                    }}
                  >
                    {isAdmin ? 'Admin Portal' : 'Customer Dashboard'}
                  </Button>
                  {!isAdmin && (
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate('/customer/book');
                      }}
                    >
                      Book New Event
                    </Button>
                  )}
                  <Button variant="outline" className="w-full" onClick={handleLogout}>
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/login');
                    }}
                  >
                    Sign In
                  </Button>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/register');
                    }}
                  >
                    Create Account
                  </Button>
                  <Link
                    to="/admin/login"
                    onClick={() => setDrawerOpen(false)}
                    className="text-center text-xs text-[#6E5A52] hover:text-[#3D0E1B] pt-1"
                  >
                    Admin Concierge Login
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
