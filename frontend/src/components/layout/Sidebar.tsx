import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/authContext';
import {
  LayoutDashboard,
  Search,
  Upload,
  Building2,
  TrendingUp,
  Settings,
  Users,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Briefcase,
  History,
  Shield,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Search & Compare', href: '/search', icon: Search },
  { label: 'Upload Center', href: '/upload', icon: Upload },
  { label: 'Commission Table', href: '/commissions', icon: TrendingUp },
  { label: 'Partners', href: '/partners', icon: Briefcase },
  { label: 'Universities', href: '/universities', icon: Building2 },
  { label: 'Upload History', href: '/history', icon: History },
  { label: 'Admin Panel', href: '/admin', icon: Shield, adminOnly: true },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <aside
      className={cn(
        'gradient-sidebar flex flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out z-30 scrollbar-thin',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 rounded-lg gradient-gold flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-sm">AV</span>
            </div>
            <div className="overflow-hidden">
              <p className="text-sidebar-primary font-bold text-sm leading-tight whitespace-nowrap">Akshar Visa</p>
              <p className="text-sidebar-foreground/60 text-[10px] whitespace-nowrap">Commission Intelligence</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg gradient-gold flex items-center justify-center mx-auto">
            <span className="text-white font-bold text-sm">AV</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => {
          if (item.adminOnly && user?.role !== 'ADMIN') return null;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative',
                isActive
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-lg'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon className={cn('w-5 h-5 flex-shrink-0', isActive ? '' : 'opacity-75 group-hover:opacity-100')} />
              {!collapsed && (
                <span className="text-sm font-medium whitespace-nowrap overflow-hidden">{item.label}</span>
              )}
              {collapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                  {item.label}
                </div>
              )}
              {isActive && !collapsed && (
                <span className="absolute right-2 w-1.5 h-1.5 rounded-full bg-sidebar-primary-foreground/60" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-sidebar-border p-3">
        {!collapsed ? (
          <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-sidebar-accent transition-colors">
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center flex-shrink-0">
              <span className="text-white font-semibold text-xs">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sidebar-foreground text-sm font-medium truncate">{user?.name}</p>
              <p className="text-sidebar-foreground/50 text-xs truncate">{user?.role}</p>
            </div>
            <button
              onClick={logout}
              className="text-sidebar-foreground/50 hover:text-destructive transition-colors p-1 rounded"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={logout}
            className="w-full flex items-center justify-center p-2 text-sidebar-foreground/50 hover:text-destructive transition-colors rounded-lg hover:bg-sidebar-accent"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-sidebar-border text-sidebar-foreground rounded-full flex items-center justify-center hover:bg-sidebar-primary hover:text-sidebar-primary-foreground transition-all shadow-md"
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}
