import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ADMIN_SIDEBAR = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/customers', label: 'All Customers', icon: Users },
  { to: '/admin/bookings', label: 'Booking Requests', icon: ClipboardList },
  { to: '/admin/transactions', label: 'Transactions', icon: CreditCard },
  { to: '/admin/packages', label: 'Packages Management', icon: Package },
  { to: '/admin/occasions', label: 'Occasion Management', icon: Layers },
  { to: '/admin/gallery', label: 'Gallery Management', icon: ImageIcon },
  { to: '/admin/messages', label: 'Customer Messages', icon: MessageSquare },
  { to: '/admin/calendar', label: 'Calendar and Reminders', icon: CalendarDays },
  { to: '/admin/reports', label: 'Reports and Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const AdminLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount, notifications, markRead } = useSocket();
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentSearchStatus = new URLSearchParams(location.search).get('status');

  const isLinkActive = (item) => {
    if (item.statusParam) {
      return location.pathname === '/admin/bookings' && currentSearchStatus === item.statusParam;
    }
    if (item.exact) {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(item.to);
  };

  const SidebarContent = ({ onSelect }) => (
    <div className="flex flex-col h-full bg-[#3D0E1B] text-[#FAF6F0]">
      <div className="px-5 py-5 border-b border-[#FAF6F0]/10 flex items-center justify-between">
        <Link to="/" onClick={onSelect}>
          <BrandLogo light />
        </Link>
        {onSelect && (
          <button onClick={onSelect} className="lg:hidden p-1 text-[#E8D5A3]">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="px-4 py-3 border-b border-[#FAF6F0]/10 bg-[#5A1828]/40">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#E8D5A3]">Admin Portal</p>
        <p className="text-sm font-semibold truncate mt-0.5">{user?.fullName}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {ADMIN_SIDEBAR.map((item) => {
          const Icon = item.icon;
          const active = isLinkActive(item);
          return (
            <NavLink
              key={item.label}
              to={item.to}
              onClick={onSelect}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#C8A253] text-[#2B211E] font-semibold shadow-sm'
                  : 'text-[#FAF6F0]/80 hover:bg-[#5A1828] hover:text-[#FAF6F0]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#FAF6F0]/10">
        <button
          onClick={() => {
            logout();
            navigate('/admin/login');
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-rose-200 hover:bg-rose-900/40 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sign Out of Admin
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF6F0]">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarContent onSelect={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#EFE7DA] px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#3D0E1B] hover:bg-[#EFE7DA]"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#3D0E1B]">
              VELORA Concierge Operations
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-block text-xs font-medium text-[#5A1828] hover:underline"
            >
              View Public Site
            </Link>
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl text-[#3D0E1B] hover:bg-[#EFE7DA] cursor-pointer"
                aria-label="Admin notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5A1828] text-[#FAF6F0] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-[#EFE7DA] shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 bg-[#FAF6F0] border-b border-[#EFE7DA] font-semibold text-sm text-[#3D0E1B]">
                    Admin Alerts
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#EFE7DA]">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#6E5A52] p-4 text-center">No recent alerts.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n._id}
                          onClick={() => {
                            markRead(n._id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#FAF6F0] cursor-pointer ${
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
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
