import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { ScrollArea } from './ui/scroll-area';
import {
  LayoutDashboard, BedDouble, Building2, Sparkles, DollarSign,
  CalendarRange, CalendarClock, BookOpen, Settings,
  Menu, LogOut, Hotel, Package, ChevronDown, ChevronRight, Bell,
  BarChart3
} from 'lucide-react';

const navGroups = [
  {
    label: 'Principal',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ]
  },
  {
    label: 'Habitaciones',
    items: [
      { to: '/habitaciones', label: 'Tablero', icon: BedDouble },
      { to: '/tipos-habitacion', label: 'Tipos', icon: Building2 },
      { to: '/amenities', label: 'Amenities', icon: Sparkles },
      { to: '/productos', label: 'Productos', icon: Package },
    ]
  },
  {
    label: 'Precios',
    items: [
      { to: '/tarifas', label: 'Tarifas', icon: DollarSign },
      { to: '/overrides-fecha', label: 'Overrides', icon: CalendarClock },
    ]
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/reservas', label: 'Reservas', icon: BookOpen },
    ]
  },
  {
    label: 'Finanzas',
    items: [
      { to: '/reportes', label: 'Reportes y Caja', icon: BarChart3 },
    ]
  },
];

function NavItem({ item, onClose }) {
  const location = useLocation();
  const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
  const Icon = item.icon;

  return (
    <Link
      to={item.to}
      onClick={onClose}
      data-testid={`nav-${item.to.slice(1)}`}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${isActive
        ? 'bg-white/10 text-white shadow-sm'
        : 'text-white/55 hover:bg-white/8 hover:text-white/90'
        }`}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-white rounded-r-full" />
      )}
      <Icon className={`h-4 w-4 flex-shrink-0 transition-colors ${isActive ? 'text-white' : 'text-white/50 group-hover:text-white/80'}`} strokeWidth={isActive ? 2 : 1.5} />
      <span>{item.label}</span>
      {isActive && <ChevronRight className="h-3 w-3 ml-auto opacity-60" />}
    </Link>
  );
}

function NavContent({ onClose }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex flex-col h-full sidebar-dark">
      {/* Logo */}
      <div className="px-5 pt-6 pb-5">
        <Link to="/dashboard" className="flex items-center gap-3 group" onClick={onClose}>
          <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center group-hover:bg-white/15 transition-colors">
            <Hotel className="h-5 w-5 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold text-white tracking-tight leading-none">Casa Alma</h2>
            <p className="text-[10px] text-white/40 tracking-widest uppercase mt-0.5">Hotel Management</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-5 pb-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-widest uppercase text-white/30">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItem key={item.to} item={item} onClose={onClose} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Bottom: settings + user */}
      <div className="px-3 pb-4 space-y-2">
        <Link
          to="/configuracion"
          data-testid="nav-configuracion"
          onClick={onClose}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/50 hover:bg-white/8 hover:text-white/90 transition-all duration-200"
        >
          <Settings className="h-4 w-4" strokeWidth={1.5} />
          <span>Configuración</span>
        </Link>

        <div className="h-px bg-white/10 mx-1" />

        <div className="flex items-center gap-3 px-3 py-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white/90 truncate leading-none">{user?.name}</p>
            <p className="text-[11px] text-white/40 capitalize mt-0.5">
              {user?.role === 'admin' ? 'Administrador' : 'Recepción'}
            </p>
          </div>
          <button
            onClick={() => { logout(); onClose?.(); }}
            data-testid="logout-btn"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-white/35 hover:bg-white/10 hover:text-white/80 transition-all"
            title="Cerrar sesión"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 flex-col border-r border-white/5 fixed inset-y-0 left-0 z-30 shadow-2xl sidebar-dark">
        <NavContent />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-60 border-0">
          <NavContent onClose={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex-1 lg:ml-60 min-h-screen flex flex-col">
        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b bg-card sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" data-testid="mobile-menu-btn">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
            <span className="font-heading font-bold text-base">Casa Alma</span>
          </div>
        </header>

        {/* Page content area */}
        <div className="flex-1 p-5 md:p-8 max-w-screen-2xl w-full mx-auto animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
