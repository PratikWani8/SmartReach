import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  TrendingUp,
  BrainCircuit,
  ThermometerSnowflake,
  ShoppingCart,
  Truck,
  Users,
  MapPin,
  BarChart3,
  Bell,
  UserCircle,
  Settings,
  Store,
  QrCode,
  Route,
  ClipboardList,
  ShieldCheck,
  FileBarChart,
  LogOut,
  Menu,
  X,
  Bot,
  CheckCheck,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BrandLogo } from '../common/BrandLogo';
import { AssistantDrawer } from '../common/AssistantDrawer';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { api } from '../../services/api';
import { connectSocket, disconnectSocket } from '../../services/socket';
import type { NotificationItem, UserRole } from '../../types';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const ROLE_NAVS: Record<UserRole, NavItem[]> = {
  farmer: [
    { label: 'Overview', to: '/dashboard/farmer', icon: LayoutDashboard, end: true },
    { label: 'My Inventory', to: '/dashboard/farmer/inventory', icon: Package },
    { label: 'Add Produce', to: '/dashboard/farmer/add-produce', icon: PlusCircle },
    { label: 'Market Intelligence', to: '/dashboard/farmer/market-intelligence', icon: TrendingUp },
    { label: 'AI Forecasts', to: '/dashboard/farmer/ai-forecasts', icon: BrainCircuit },
    { label: 'Spoilage Monitor', to: '/dashboard/farmer/spoilage', icon: ThermometerSnowflake },
    { label: 'Orders', to: '/dashboard/farmer/orders', icon: ShoppingCart },
    { label: 'Transportation', to: '/dashboard/farmer/transportation', icon: Route },
    { label: 'Shared Logistics', to: '/dashboard/farmer/shared-logistics', icon: Users },
    { label: 'Shipments', to: '/dashboard/farmer/shipments', icon: Truck },
    { label: 'Analytics', to: '/dashboard/farmer/analytics', icon: BarChart3 },
    { label: 'Notifications', to: '/dashboard/farmer/notifications', icon: Bell },
    { label: 'Profile', to: '/dashboard/farmer/profile', icon: UserCircle },
    { label: 'Settings', to: '/dashboard/farmer/settings', icon: Settings },
  ],
  retailer: [
    { label: 'Overview', to: '/dashboard/retailer', icon: LayoutDashboard, end: true },
    { label: 'Browse Produce', to: '/dashboard/retailer/browse', icon: Store },
    { label: 'My Orders', to: '/dashboard/retailer/orders', icon: ShoppingCart },
    { label: 'Shipment Tracking', to: '/dashboard/retailer/shipments', icon: MapPin },
    { label: 'Product Traceability', to: '/dashboard/retailer/traceability', icon: QrCode },
    { label: 'Analytics', to: '/dashboard/retailer/analytics', icon: BarChart3 },
    { label: 'Notifications', to: '/dashboard/retailer/notifications', icon: Bell },
    { label: 'Profile', to: '/dashboard/retailer/profile', icon: UserCircle },
    { label: 'Settings', to: '/dashboard/retailer/settings', icon: Settings },
  ],
  transporter: [
    { label: 'Overview', to: '/dashboard/transporter', icon: LayoutDashboard, end: true },
    { label: 'Available Shipments', to: '/dashboard/transporter/available', icon: ClipboardList },
    { label: 'Assigned Deliveries', to: '/dashboard/transporter/assigned', icon: Truck },
    { label: 'Route Optimizer', to: '/dashboard/transporter/route-optimizer', icon: Route },
    { label: 'Shared Loads', to: '/dashboard/transporter/shared-loads', icon: Users },
    { label: 'Vehicles', to: '/dashboard/transporter/vehicles', icon: Package },
    { label: 'Delivery History', to: '/dashboard/transporter/history', icon: CheckCheck },
    { label: 'Analytics', to: '/dashboard/transporter/analytics', icon: BarChart3 },
    { label: 'Notifications', to: '/dashboard/transporter/notifications', icon: Bell },
    { label: 'Profile', to: '/dashboard/transporter/profile', icon: UserCircle },
    { label: 'Settings', to: '/dashboard/transporter/settings', icon: Settings },
  ],
  admin: [
    { label: 'Overview', to: '/dashboard/admin', icon: LayoutDashboard, end: true },
    { label: 'User Management', to: '/dashboard/admin/users', icon: ShieldCheck },
    { label: 'Farmers', to: '/dashboard/admin/farmers', icon: Users },
    { label: 'Retailers', to: '/dashboard/admin/retailers', icon: Store },
    { label: 'Transporters', to: '/dashboard/admin/transporters', icon: Truck },
    { label: 'Inventory', to: '/dashboard/admin/inventory', icon: Package },
    { label: 'Orders', to: '/dashboard/admin/orders', icon: ShoppingCart },
    { label: 'Shipments', to: '/dashboard/admin/shipments', icon: MapPin },
    { label: 'AI Analytics', to: '/dashboard/admin/ai-analytics', icon: BrainCircuit },
    { label: 'Platform Reports', to: '/dashboard/admin/reports', icon: FileBarChart },
    { label: 'Notifications', to: '/dashboard/admin/notifications', icon: Bell },
    { label: 'Settings', to: '/dashboard/admin/settings', icon: Settings },
  ],
};

export const DashboardLayout: React.FC = () => {
  const { user, accessToken, logout } = useAuthStore();
  const { sidebarOpen, setSidebarOpen, toggleAssistant } = useUIStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications?limit=10');
      return res.data.data as { items: NotificationItem[]; unreadCount: number };
    },
    enabled: !!accessToken,
  });

  useEffect(() => {
    if (!accessToken) return;
    const socket = connectSocket(accessToken);

    const refreshAll = () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['shared-loads'] });
    };

    socket.on('notification:new', refreshAll);
    socket.on('shipment:updated', refreshAll);
    socket.on('order:updated', refreshAll);
    socket.on('inventory:alert', refreshAll);

    return () => {
      socket.off('notification:new', refreshAll);
      socket.off('shipment:updated', refreshAll);
      socket.off('order:updated', refreshAll);
      socket.off('inventory:alert', refreshAll);
    };
  }, [accessToken, queryClient]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    disconnectSocket();
    logout();
    navigate('/login');
  };

  const markRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  if (!user) return null;
  const navItems = ROLE_NAVS[user.role] || [];
  const unreadCount = notifData?.unreadCount || 0;

  return (
    <div className="min-h-screen flex bg-cream/60 text-dark-olive">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-dark-olive/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-light-border flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 border-b border-light-border flex items-center justify-between">
          <BrandLogo size="sm" to={`/dashboard/${user.role}`} />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-muted-text hover:bg-light-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-light-border bg-light-surface/70">
          <p className="text-xs font-semibold text-dark-olive truncate">{user.name}</p>
          <p className="text-[11px] text-muted-text capitalize">{user.role} Portal</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => {
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-olive text-white shadow-subtle font-semibold'
                      : 'text-muted-text hover:bg-light-surface hover:text-dark-olive'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-light-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#7A271A] hover:bg-[#F8E2DF]/60 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-light-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg border border-light-border text-dark-olive hover:bg-light-surface"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-soft-yellow/70 border border-[#DFDC7A] text-dark-olive capitalize">
              {user.role} Workspace
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleAssistant}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors shadow-subtle"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Assistant</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-lg border border-light-border text-dark-olive hover:bg-light-surface transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary-olive text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-light-border shadow-card z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-light-border bg-light-surface flex items-center justify-between">
                    <span className="text-xs font-semibold text-dark-olive">Notifications</span>
                    <span className="text-[11px] text-muted-text">{unreadCount} unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-light-border">
                    {(!notifData?.items || notifData.items.length === 0) && (
                      <p className="p-4 text-xs text-muted-text text-center">No notifications yet.</p>
                    )}
                    {notifData?.items.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => markRead(n._id)}
                        className={`p-3 text-xs cursor-pointer hover:bg-light-surface transition-colors ${
                          !n.read ? 'bg-soft-yellow/25' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-dark-olive">{n.title}</span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-primary-olive" />}
                        </div>
                        <p className="text-muted-text mt-0.5 leading-snug">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <AssistantDrawer />
    </div>
  );
};
