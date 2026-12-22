import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarPlus,
  CreditCard,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  UserCog,
  X,
} from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { VeloraAIAssistant } from '../components/ai/VeloraAIAssistant';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const CUSTOMER_NAV = [
  { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/customer/book', label: 'Book New Event', icon: CalendarPlus },
  { to: '/customer/bookings', label: 'My Bookings', icon: ListChecks },
  { to: '/customer/history', label: 'Occasion History', icon: History },
  { to: '/customer/transactions', label: 'Transactions & Invoices', icon: CreditCard },
  { to: '/customer/messages', label: 'Concierge Messages', icon: MessageSquare },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
  { to: '/customer/profile', label: 'Profile Settings', icon: UserCog },
];

export const CustomerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0]">
      <Navbar />
      <div className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-6 flex gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white rounded-2xl border border-[#EFE7DA] luxury-shadow p-4 h-fit sticky top-24">
          <div className="px-3 py-3 mb-3 rounded-xl bg-[#FAF6F0] border border-[#EFE7DA]">
            <p className="text-[11px] uppercase tracking-widest text-[#6E5A52]">Customer Portal</p>
            <p className="font-serif text-lg font-bold text-[#3D0E1B] truncate mt-0.5">{user?.fullName}</p>
            <p className="text-xs text-[#6E5A52] truncate">{user?.email}</p>
          </div>

          <nav className="space-y-1">
            {CUSTOMER_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#5A1828] text-[#FAF6F0]'
                        : 'text-[#2B211E] hover:bg-[#EFE7DA]/70'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.to === '/customer/notifications' && unreadCount > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#C8A253] text-[#2B211E]">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="mt-4 pt-3 border-t border-[#EFE7DA] flex items-center gap-2.5 px-3.5 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-xl cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </aside>

        {/* Mobile Customer Bar + Main */}
        <div className="flex-1 min-w-0">
          <div className="lg:hidden mb-4 flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-[#EFE7DA]">
            <span className="font-serif text-lg font-semibold text-[#3D0E1B]">Customer Portal</span>
            <button
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#5A1828] text-[#FAF6F0]"
            >
              <Menu className="w-4 h-4" /> Menu
            </button>
          </div>
          <Outlet />
        </div>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#FAF6F0] h-full p-5 flex flex-col overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE7DA]">
              <span className="font-serif text-xl font-bold text-[#3D0E1B]">My Portal</span>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5 text-[#3D0E1B]" />
              </button>
            </div>
            <nav className="space-y-1.5 py-4">
              {CUSTOMER_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-[#5A1828] text-[#FAF6F0]' : 'text-[#2B211E] hover:bg-[#EFE7DA]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <VeloraAIAssistant />
    </div>
  );
};
