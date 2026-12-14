import { useState } from 'react';
import { NavLink, Link, Outlet, Navigate, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products & Stock', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reports', label: 'Sales Reports', icon: BarChart3 },
  { to: '/admin/notifications', label: 'WhatsApp Logs', icon: Bell },
];

export default function AdminLayout() {
  const { admin, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-emerald-950 text-gold-300 flex items-center justify-center font-display text-2xl">
        Verifying PONPICKLE Owner Session...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'gold-gradient-bg text-emerald-950 font-bold shadow-gold'
        : 'text-parchment-200 hover:bg-emerald-800/80 hover:text-gold-300'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-emerald-950 text-parchment-50 border-r border-gold-500/25">
      <div className="p-5 border-b border-gold-500/20 flex items-center justify-between">
        <Link to="/admin/dashboard" className="flex items-center gap-3">
          <img
            src="/ponpickle-logo.jpg"
            alt="PONPICKLE"
            className="w-11 h-11 rounded-full border-2 border-gold-500 object-cover"
          />
          <div>
            <p className="font-display text-xl font-bold gold-gradient-text leading-none">
              PONPICKLE
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-parchment-300/80 mt-1">
              Owner Admin
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-emerald-800"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gold-500/20 space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-emerald-900/80 border border-gold-500/25 text-xs font-semibold text-gold-300 hover:bg-emerald-800"
        >
          <span>View Customer Store</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <div className="px-4 py-2 text-xs text-parchment-300/75 truncate">
          Signed in as <strong className="text-parchment-100">{admin.email}</strong>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-spice-500 bg-spice-500/10 hover:bg-spice-500/20 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-parchment-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-emerald-950/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-emerald-950 text-parchment-50 px-4 h-16 flex items-center justify-between border-b border-gold-500/25">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg hover:bg-emerald-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-xl font-bold gold-gradient-text">
              PONPICKLE Admin
            </span>
          </div>
          <Link to="/" className="text-xs text-gold-300 font-semibold">
            Storefront
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
