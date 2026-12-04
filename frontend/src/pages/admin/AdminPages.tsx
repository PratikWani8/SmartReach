import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Package, ShoppingCart, Truck, ShieldCheck, Leaf, IndianRupee } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/DataStates';

export const AdminOverviewPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/analytics/admin')).data.data,
  });

  if (isLoading) return <LoadingState message="Aggregating platform metrics..." />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">
          Platform Operations & Impact Overview
        </h1>
        <p className="text-sm text-muted-text">
          Real-time MongoDB supply chain telemetry across farmers, buyers, and transporters.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={s.totalUsers}
          subtext={`${s.farmers} Farmers • ${s.retailers} Buyers • ${s.transporters} Carriers`}
          icon={Users}
        />
        <StatCard
          label="Produce Transported"
          value={`${s.totalProduceTransportedKg.toLocaleString()} kg`}
          subtext={`${s.totalShipments} shipments • ${s.totalOrders} orders`}
          icon={Truck}
        />
        <StatCard
          label="Est. Wastage Prevented"
          value={`${s.estimatedWastagePreventedKg.toLocaleString()} kg`}
          icon={Leaf}
          highlight
          tag="Estimate"
        />
        <StatCard
          label="Est. Freight Savings"
          value={`₹${s.estimatedTransportSavings.toLocaleString()}`}
          icon={IndianRupee}
          tag="Estimate"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
            Shipments by Status
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.shipmentStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#68715F' }} />
                <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7B9268" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
            Solo vs Shared Load Freight Cost (₹)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.costComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                <XAxis dataKey="loadCode" tick={{ fontSize: 11, fill: '#68715F' }} />
                <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                <Tooltip />
                <Bar dataKey="soloCost" name="Solo Cost Sum" fill="#9CB687" radius={[6, 6, 0, 0]} />
                <Bar dataKey="sharedCost" name="Shared Load Cost" fill="#344332" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminUsersPage: React.FC<{ roleFilter?: string; title?: string }> = ({
  roleFilter,
  title = 'User & Account Governance',
}) => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', roleFilter],
    queryFn: async () =>
      (await api.get('/users', { params: roleFilter ? { role: roleFilter } : {} })).data.data,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/users/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">{title}</h1>
        <p className="text-sm text-muted-text">
          Approve, activate, or suspend stakeholder accounts across the platform.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border overflow-x-auto shadow-subtle">
        <table className="w-full text-left text-sm">
          <thead className="bg-light-surface border-b border-light-border text-xs uppercase text-muted-text">
            <tr>
              <th className="px-4 py-3">Name & Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Organization / Farm</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-border">
            {data?.items?.map((u: any) => (
              <tr key={u._id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-dark-olive">{u.name}</p>
                  <p className="text-xs text-muted-text">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.role} />
                </td>
                <td className="px-4 py-3 text-xs text-muted-text">
                  {u.profile?.farmName || u.profile?.businessName || u.profile?.companyName || '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  {u.status !== 'active' && (
                    <button
                      onClick={() => statusMutation.mutate({ id: u._id, status: 'active' })}
                      className="px-2.5 py-1 rounded text-xs font-semibold bg-primary-olive text-white"
                    >
                      Approve
                    </button>
                  )}
                  {u.status !== 'suspended' && u.role !== 'admin' && (
                    <button
                      onClick={() => statusMutation.mutate({ id: u._id, status: 'suspended' })}
                      className="px-2.5 py-1 rounded text-xs font-semibold border border-[#E7B7B0] text-[#7A271A]"
                    >
                      Suspend
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminMonitorPage: React.FC<{ mode: 'inventory' | 'orders' | 'shipments' }> = ({ mode }) => {
  const endpoint =
    mode === 'inventory' ? '/products?limit=50' : mode === 'orders' ? '/orders' : '/shipments';
  const { data, isLoading } = useQuery({
    queryKey: ['admin-monitor', mode],
    queryFn: async () => (await api.get(endpoint)).data.data,
  });

  if (isLoading) return <LoadingState />;
  const items = Array.isArray(data) ? data : data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive capitalize">
          Platform {mode} Monitor
        </h1>
        <p className="text-sm text-muted-text">Live read-only oversight of all {mode} records.</p>
      </div>

      <div className="bg-white rounded-xl border border-light-border divide-y divide-light-border shadow-subtle">
        {items.map((item: any) => (
          <div key={item._id} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-dark-olive">
                {item.name || item.orderNumber || item.trackingCode}
              </p>
              <p className="text-xs text-muted-text">
                {mode === 'inventory' &&
                  `${item.inventory?.quantityAvailable ?? 0} ${item.unit} • ${item.farmLocation?.city}`}
                {mode === 'orders' &&
                  `₹${item.totalAmount} • ${item.deliveryAddress?.city} • ${item.items?.length} item(s)`}
                {mode === 'shipments' &&
                  `${item.origin?.city} → ${item.destination?.city} • ${item.totalWeightKg} kg`}
              </p>
            </div>
            <StatusBadge status={item.availabilityStatus || item.status} />
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminReportsPage: React.FC = () => {
  const analyticsQuery = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/analytics/admin')).data.data,
  });
  const logsQuery = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => (await api.get('/audit-logs')).data.data,
  });

  if (analyticsQuery.isLoading) return <LoadingState />;
  const data = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">
          AI Analytics & Platform Audit Reports
        </h1>
        <p className="text-sm text-muted-text">
          Market supply-demand distribution, high-risk spoilage counts, and security audit trail.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
        <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
          Regional Market Baseline Demand (kg)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.charts?.marketSupplyDemand || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
              <XAxis dataKey="market" tick={{ fontSize: 11, fill: '#68715F' }} />
              <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
              <Tooltip />
              <Bar dataKey="demandKg" name="Baseline Volume (kg)" fill="#7B9268" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary-olive" />
          <h2 className="font-heading font-bold text-base text-dark-olive">Recent Audit Trail</h2>
        </div>
        <div className="divide-y divide-light-border text-xs">
          {(logsQuery.data || []).slice(0, 12).map((log: any) => (
            <div key={log._id} className="py-2 flex items-center justify-between">
              <span className="font-medium text-dark-olive">
                {log.action} ({log.resourceType}) — role: {log.actorRole}
              </span>
              <span className="text-muted-text">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
