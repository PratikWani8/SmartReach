import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Package,
  ShoppingCart,
  IndianRupee,
  AlertTriangle,
  Plus,
  Search,
  Trash2,
  Edit3,
  CheckCircle,
  XCircle,
  Truck,
} from 'lucide-react';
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
import { LoadingState, ErrorState, EmptyState } from '../../components/common/DataStates';
import type { Order, Product } from '../../types';

export const FarmerOverviewPage: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['farmer-analytics'],
    queryFn: async () => (await api.get('/analytics/farmer')).data.data,
  });

  const alertsQuery = useQuery({
    queryKey: ['inventory-alerts'],
    queryFn: async () => (await api.get('/inventory/alerts')).data.data,
  });

  if (isLoading) return <LoadingState message="Loading farm logistics overview..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const s = data.summary;
  const alerts = alertsQuery.data || { lowStock: [], expiringSoon: [] };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-dark-olive">Farmer Overview</h1>
          <p className="text-sm text-muted-text">
            Live inventory, sales, spoilage alerts, and collaborative transport savings.
          </p>
        </div>
        <Link
          to="/dashboard/farmer/add-produce"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Produce
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Listed Products" value={s.totalProducts} icon={Package} />
        <StatCard
          label="Available Inventory"
          value={`${s.availableInventoryQty.toLocaleString()} kg`}
          icon={Truck}
        />
        <StatCard
          label="Confirmed Revenue"
          value={`₹${s.revenue.toLocaleString()}`}
          subtext={`${s.totalOrders} total orders`}
          icon={IndianRupee}
          highlight
        />
        <StatCard
          label="Spoilage Risk Alerts"
          value={s.spoilageAlertsCount}
          subtext={`Est. freight saved: ₹${s.estimatedTransportSavings}`}
          icon={AlertTriangle}
          tag="Estimate"
        />
      </div>

      {(alerts.lowStock.length > 0 || alerts.expiringSoon.length > 0) && (
        <div className="bg-soft-yellow/60 border border-[#DFDC7A] rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-heading font-bold text-dark-olive">
            <AlertTriangle className="w-4 h-4 text-deep-forest" />
            <span>Actionable Inventory & Expiry Alerts</span>
          </div>
          <div className="grid md:grid-cols-2 gap-3 text-xs">
            {alerts.lowStock.map((item: any) => (
              <div key={item.productId} className="bg-white/85 rounded-lg p-3 border border-light-border">
                <span className="font-semibold text-dark-olive">Low Stock: {item.productName}</span>
                <p className="text-muted-text mt-0.5">
                  {item.quantityAvailable} {item.unit} left (threshold {item.lowStockThreshold})
                </p>
              </div>
            ))}
            {alerts.expiringSoon.map((item: any) => (
              <div key={item.productId} className="bg-white/85 rounded-lg p-3 border border-light-border">
                <span className="font-semibold text-[#7A271A]">Expiring Soon: {item.productName}</span>
                <p className="text-muted-text mt-0.5">
                  Est. {item.daysRemaining} days remaining before expected expiry.
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
            Inventory by Category (kg)
          </h2>
          {data.charts.inventoryDistribution.length === 0 ? (
            <p className="text-xs text-muted-text py-8 text-center">No inventory records yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.inventoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#68715F' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                  <Tooltip />
                  <Bar dataKey="quantity" fill="#7B9268" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-bold text-base text-dark-olive">
              Latest Predicted Market Demand
            </h2>
            <Link
              to="/dashboard/farmer/ai-forecasts"
              className="text-xs font-semibold text-primary-olive hover:underline"
            >
              Run Forecast
            </Link>
          </div>
          {data.charts.demandSeries.length === 0 ? (
            <p className="text-xs text-muted-text py-8 text-center">
              Generate an AI demand forecast to inspect regional market volumes.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.demandSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                  <XAxis dataKey="city" tick={{ fontSize: 12, fill: '#68715F' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                  <Tooltip />
                  <Bar dataKey="predictedDemandKg" name="Predicted Demand (kg)" fill="#9CB687" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const FarmerInventoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [editingQty, setEditingQty] = useState<{ invId: string; qty: string } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['inventory', search, category],
    queryFn: async () => {
      const meRes = await api.get('/auth/me');
      const farmerId = meRes.data.data._id;
      const res = await api.get('/products', { params: { farmerId, search, category, limit: 50 } });
      return res.data.data.items as Product[];
    },
  });

  const adjustMutation = useMutation({
    mutationFn: ({ invId, quantityAvailable }: { invId: string; quantityAvailable: number }) =>
      api.patch(`/inventory/${invId}`, { quantityAvailable }),
    onSuccess: () => {
      setEditingQty(null);
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-analytics'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-analytics'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-dark-olive">My Produce Inventory</h1>
          <p className="text-sm text-muted-text">
            Manage harvest quantities, reserved stock, shelf life, and availability.
          </p>
        </div>
        <Link
          to="/dashboard/farmer/add-produce"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          <Plus className="w-4 h-4" />
          Add Produce
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-muted-text absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search produce or city..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
        >
          <option value="">All Categories</option>
          {['Vegetables', 'Fruits', 'Herbs', 'Grains', 'Pulses', 'Dairy'].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <LoadingState />}
      {isError && <ErrorState onRetry={() => refetch()} />}
      {data && data.length === 0 && (
        <EmptyState
          title="No produce listed"
          description="Add your harvested produce so retailers and SmartReach AI can match demand."
          action={
            <Link
              to="/dashboard/farmer/add-produce"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white"
            >
              Add First Produce Batch
            </Link>
          }
        />
      )}

      {data && data.length > 0 && (
        <div className="bg-white rounded-xl border border-light-border overflow-x-auto shadow-subtle">
          <table className="w-full text-left text-sm">
            <thead className="bg-light-surface border-b border-light-border text-xs uppercase text-muted-text">
              <tr>
                <th className="px-4 py-3">Produce</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Storage</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-border">
              {data.map((p) => (
                <tr key={p._id} className="hover:bg-light-surface/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-dark-olive">{p.name}</p>
                    <p className="text-xs text-muted-text">
                      {p.category} • {p.farmLocation.city}
                    </p>
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium">
                    {editingQty?.invId === p.inventory?._id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          value={editingQty!.qty}
                          onChange={(e) => setEditingQty({ invId: p.inventory!._id, qty: e.target.value })}
                          className="w-20 px-2 py-1 text-xs rounded border border-primary-olive"
                        />
                        <button
                          onClick={() =>
                            adjustMutation.mutate({
                              invId: p.inventory!._id,
                              quantityAvailable: Number(editingQty!.qty),
                            })
                          }
                          className="px-2 py-1 rounded bg-primary-olive text-white text-xs"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <span>
                        {p.inventory?.quantityAvailable ?? 0} {p.unit}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted-text">
                    {p.inventory?.quantityReserved ?? 0} {p.unit}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    ₹{p.pricePerUnit}/{p.unit}
                  </td>
                  <td className="px-4 py-3 text-xs">{p.storageCondition}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    {new Date(p.expectedExpiryDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.availabilityStatus} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {p.inventory && (
                      <button
                        onClick={() =>
                          setEditingQty({
                            invId: p.inventory!._id,
                            qty: String(p.inventory!.quantityAvailable),
                          })
                        }
                        className="p-1.5 rounded-md border border-light-border hover:bg-light-surface text-dark-olive"
                        title="Adjust quantity"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteMutation.mutate(p._id)}
                      className="p-1.5 rounded-md border border-light-border hover:bg-[#F8E2DF] text-[#7A271A]"
                      title="Delete product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AddProducePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    category: 'Vegetables',
    description: '',
    unit: 'kg',
    pricePerUnit: '30',
    quantityAvailable: '500',
    lowStockThreshold: '50',
    harvestDate: new Date().toISOString().slice(0, 10),
    estimatedShelfLifeDays: '7',
    storageCondition: 'Cool Dry',
    city: 'Nashik',
    address: 'Agri Cluster Hub',
  });
  const [error, setError] = useState('');

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/products', {
        name: form.name,
        category: form.category,
        description: form.description,
        unit: form.unit,
        pricePerUnit: Number(form.pricePerUnit),
        quantityAvailable: Number(form.quantityAvailable),
        lowStockThreshold: Number(form.lowStockThreshold),
        harvestDate: form.harvestDate,
        estimatedShelfLifeDays: Number(form.estimatedShelfLifeDays),
        storageCondition: form.storageCondition,
        farmLocation: {
          city: form.city,
          address: form.address,
        },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-analytics'] });
      navigate('/dashboard/farmer/inventory');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Unable to save produce.');
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Add Produce Listing</h1>
        <p className="text-sm text-muted-text">
          Publish harvest details so buyers and AI market intelligence can evaluate your stock.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#F8E2DF] border border-[#E7B7B0] text-xs text-[#7A271A]">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError('');
          createMutation.mutate();
        }}
        className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Product Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
              placeholder="e.g., Roma Tomatoes"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['Vegetables', 'Fruits', 'Herbs', 'Grains', 'Pulses', 'Dairy', 'Other'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            placeholder="Grade, packaging, harvest notes..."
          />
        </div>

        <div className="grid sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Quantity</label>
            <input
              type="number"
              required
              min="1"
              value={form.quantityAvailable}
              onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Unit</label>
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['kg', 'ton', 'crate', 'box', 'liter'].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Price / Unit (₹)</label>
            <input
              type="number"
              required
              min="0.5"
              step="0.5"
              value={form.pricePerUnit}
              onChange={(e) => setForm({ ...form, pricePerUnit: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Low Stock Alert</label>
            <input
              type="number"
              min="0"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Harvest Date</label>
            <input
              type="date"
              required
              value={form.harvestDate}
              onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">
              Est. Shelf Life (Days)
            </label>
            <input
              type="number"
              required
              min="1"
              value={form.estimatedShelfLifeDays}
              onChange={(e) => setForm({ ...form, estimatedShelfLifeDays: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Storage Condition</label>
            <select
              value={form.storageCondition}
              onChange={(e) => setForm({ ...form, storageCondition: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Farm City</label>
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['Nashik', 'Pune', 'Mumbai', 'Nagpur', 'Aurangabad', 'Kolhapur', 'Satara'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Pickup Address</label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-60"
        >
          {createMutation.isPending ? 'Saving...' : 'Publish Produce'}
        </button>
      </form>
    </div>
  );
};

export const FarmerOrdersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['orders', 'farmer'],
    queryFn: async () => (await api.get('/orders')).data.data.items as Order[],
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });

  if (isLoading) return <LoadingState message="Loading buyer orders..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Buyer Orders</h1>
        <p className="text-sm text-muted-text">
          Accept or reject incoming orders. Confirming automatically generates a dispatch shipment.
        </p>
      </div>

      {!data || data.length === 0 ? (
        <EmptyState title="No buyer orders yet" description="Orders placed by retailers appear here." />
      ) : (
        <div className="space-y-4">
          {data.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-xl border border-light-border p-5 shadow-subtle flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <ShoppingCart className="w-4 h-4 text-primary-olive" />
                  <span className="font-heading font-bold text-dark-olive">{order.orderNumber}</span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-xs text-muted-text">
                  Buyer: {order.retailerId?.name || 'Retailer'} • Destination: {order.deliveryAddress?.city}
                </p>
                <p className="text-sm text-dark-olive">
                  {order.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')} —{' '}
                  <span className="font-semibold tabular-nums">₹{order.totalAmount.toLocaleString()}</span>
                </p>
                {order.batchId?.publicId && (
                  <Link
                    to={`/traceability/${order.batchId.publicId}`}
                    className="inline-block text-xs font-medium text-primary-olive hover:underline"
                  >
                    QR Batch: {order.batchId.publicId}
                  </Link>
                )}
              </div>

              {order.status === 'pending' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => statusMutation.mutate({ id: order._id, status: 'confirmed' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Accept Order
                  </button>
                  <button
                    onClick={() => statusMutation.mutate({ id: order._id, status: 'rejected' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#E7B7B0] text-[#7A271A] hover:bg-[#F8E2DF]"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
