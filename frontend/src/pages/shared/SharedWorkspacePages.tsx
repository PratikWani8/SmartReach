import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Save, UserCircle, Shield } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { LoadingState, EmptyState } from '../../components/common/DataStates';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { NotificationItem } from '../../types';

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications-page'],
    queryFn: async () => {
      const res = await api.get('/notifications?limit=50');
      return res.data.data as { items: NotificationItem[]; unreadCount: number };
    },
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-page'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  if (isLoading) return <LoadingState message="Loading notifications..." />;

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-dark-olive">Notifications & Alerts</h1>
          <p className="text-sm text-muted-text">
            Real-time operational alerts for orders, shipments, spoilage risks, and shared loads.
          </p>
        </div>
        <span className="px-3 py-1 rounded-lg bg-soft-yellow text-xs font-semibold text-dark-olive">
          {data?.unreadCount || 0} Unread
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState title="All caught up" description="No operational alerts or notifications yet." />
      ) : (
        <div className="bg-white rounded-xl border border-light-border divide-y divide-light-border shadow-subtle">
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 ${!n.read ? 'bg-soft-yellow/20' : ''}`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-light-surface border border-light-border text-primary-olive mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-dark-olive">{n.title}</h3>
                    <StatusBadge status={n.severity} />
                  </div>
                  <p className="text-xs text-muted-text mt-1">{n.message}</p>
                  <p className="text-[11px] text-muted-text/80 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              {!n.read && (
                <button
                  onClick={() => markRead.mutate(n._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-light-border hover:bg-light-surface"
                >
                  <Check className="w-3.5 h-3.5 text-primary-olive" />
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [farmName, setFarmName] = useState(user?.profile?.farmName || '');
  const [farmLocation, setFarmLocation] = useState(user?.profile?.farmLocation || '');
  const [businessName, setBusinessName] = useState(user?.profile?.businessName || '');
  const [businessLocation, setBusinessLocation] = useState(user?.profile?.businessLocation || '');
  const [companyName, setCompanyName] = useState(user?.profile?.companyName || '');
  const [savedMsg, setSavedMsg] = useState('');

  const saveMutation = useMutation({
    mutationFn: async () => {
      const profilePayload: Record<string, any> = {};
      if (user?.role === 'farmer') {
        profilePayload.farmName = farmName;
        profilePayload.farmLocation = farmLocation;
      } else if (user?.role === 'retailer') {
        profilePayload.businessName = businessName;
        profilePayload.businessLocation = businessLocation;
      } else if (user?.role === 'transporter') {
        profilePayload.companyName = companyName;
      }
      const res = await api.patch('/users/profile', { name, phone, profile: profilePayload });
      return res.data.data;
    },
    onSuccess: (updated) => {
      updateUser(updated);
      setSavedMsg('Profile saved.');
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Account Profile</h1>
        <p className="text-sm text-muted-text">Manage your stakeholder contact and facility details.</p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-light-border">
          <div className="w-11 h-11 rounded-full bg-soft-yellow flex items-center justify-center text-deep-forest">
            <UserCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="font-semibold text-dark-olive">{user?.email}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <StatusBadge status={user?.role || 'user'} />
              <StatusBadge status={user?.status || 'active'} />
            </div>
          </div>
        </div>

        {savedMsg && (
          <div className="p-2.5 rounded-lg bg-secondary-sage/25 text-xs font-medium text-deep-forest">
            {savedMsg}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
        </div>

        {user?.role === 'farmer' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1">Farm Name</label>
              <input
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1">Farm Location</label>
              <input
                value={farmLocation}
                onChange={(e) => setFarmLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
              />
            </div>
          </div>
        )}

        {user?.role === 'retailer' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1">Business Name</label>
              <input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1">Business Location</label>
              <input
                value={businessLocation}
                onChange={(e) => setBusinessLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
              />
            </div>
          </div>
        )}

        {user?.role === 'transporter' && (
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Fleet / Company Name</label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
        )}

        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          <Save className="w-4 h-4" />
          Save Profile
        </button>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [prefs, setPrefs] = useState({
    orders: user?.notificationPreferences?.orders ?? true,
    shipments: user?.notificationPreferences?.shipments ?? true,
    spoilage: user?.notificationPreferences?.spoilage ?? true,
    marketOpportunities: user?.notificationPreferences?.marketOpportunities ?? true,
  });
  const [saved, setSaved] = useState(false);

  const savePrefs = async () => {
    const res = await api.patch('/users/profile', { notificationPreferences: prefs });
    updateUser(res.data.data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Workspace Settings</h1>
        <p className="text-sm text-muted-text">Configure notification channels and platform preferences.</p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-4">
        <div className="flex items-center gap-2 text-deep-forest font-semibold text-sm">
          <Shield className="w-4 h-4 text-primary-olive" />
          <span>In-App Alert Preferences</span>
        </div>

        {(
          [
            { key: 'orders', label: 'Order & buyer request alerts' },
            { key: 'shipments', label: 'Shipment dispatch & delivery milestones' },
            { key: 'spoilage', label: 'Low-stock, expiry, and high spoilage risk alerts' },
            { key: 'marketOpportunities', label: 'AI market opportunities & shared load matches' },
          ] as const
        ).map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between p-3 rounded-lg bg-light-surface border border-light-border cursor-pointer"
          >
            <span className="text-sm text-dark-olive">{item.label}</span>
            <input
              type="checkbox"
              checked={prefs[item.key]}
              onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
              className="w-4 h-4 accent-primary-olive"
            />
          </label>
        ))}

        <div className="flex items-center gap-3">
          <button
            onClick={savePrefs}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
          >
            Save Preferences
          </button>
          {saved && <span className="text-xs font-medium text-deep-forest">Preferences updated.</span>}
        </div>
      </div>
    </div>
  );
};
