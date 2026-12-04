import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Store,
  ShoppingCart,
  MapPin,
  QrCode,
  CheckCircle2,
  Search,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState } from '../../components/common/DataStates';
import { LogisticsMap } from '../../components/maps/LogisticsMap';
import type { Order, Product, Shipment } from '../../types';

export const RetailerOverviewPage: React.FC = () => {
  const ordersQuery = useQuery({
    queryKey: ['orders', 'retailer'],
    queryFn: async () => (await api.get('/orders')).data.data.items as Order[],
  });
  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'retailer'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });

  if (ordersQuery.isLoading) return <LoadingState />;
  const orders = ordersQuery.data || [];
  const shipments = shipmentsQuery.data || [];
  const activeShipments = shipments.filter((s) => !['Delivered', 'Cancelled'].includes(s.status));
  const totalSpend = orders
    .filter((o) => o.status !== 'rejected' && o.status !== 'cancelled')
    .reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-dark-olive">Retailer Procurement Hub</h1>
          <p className="text-sm text-muted-text">
            Source fresh produce directly from verified farms, track deliveries, and verify QR batches.
          </p>
        </div>
        <Link
          to="/dashboard/retailer/browse"
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          Browse Fresh Produce
        </Link>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Total Orders" value={orders.length} icon={ShoppingCart} />
        <StatCard label="Active Shipments" value={activeShipments.length} icon={MapPin} highlight />
        <StatCard label="Total Procurement" value={`₹${totalSpend.toLocaleString()}`} icon={Store} />
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
        <h2 className="font-heading font-bold text-base text-dark-olive">Recent Orders</h2>
        {orders.length === 0 ? (
          <p className="text-xs text-muted-text">No orders placed yet. Browse produce to place your first order.</p>
        ) : (
          <div className="divide-y divide-light-border text-sm">
            {orders.slice(0, 5).map((o) => (
              <div key={o._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-dark-olive">{o.orderNumber}</p>
                  <p className="text-xs text-muted-text">
                    {o.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">₹{o.totalAmount.toLocaleString()}</span>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const RetailerBrowsePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [orderingProduct, setOrderingProduct] = useState<Product | null>(null);
  const [orderQty, setOrderQty] = useState('100');
  const [deliveryCity, setDeliveryCity] = useState('Mumbai');
  const [orderSuccess, setOrderSuccess] = useState('');
  const [orderError, setOrderError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['browse-products', search, category, cityFilter],
    queryFn: async () =>
      (
        await api.get('/products', {
          params: { search, category, city: cityFilter, limit: 50 },
        })
      ).data.data.items as Product[],
  });

  const placeOrder = useMutation({
    mutationFn: async () => {
      if (!orderingProduct) return;
      return (
        await api.post('/orders', {
          items: [{ productId: orderingProduct._id, quantity: Number(orderQty) }],
          deliveryAddress: { city: deliveryCity, address: `${deliveryCity} Wholesale Market` },
        })
      ).data.data;
    },
    onSuccess: (order) => {
      setOrderSuccess(`Order ${order.orderNumber} placed with QR Batch ${order.batchId?.publicId}!`);
      setOrderingProduct(null);
      setOrderError('');
      queryClient.invalidateQueries({ queryKey: ['browse-products'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err: any) => {
      setOrderError(err.response?.data?.message || 'Could not place order.');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Browse Agricultural Produce</h1>
        <p className="text-sm text-muted-text">
          Compare supplier pricing, available quantities, storage conditions, and harvest dates.
        </p>
      </div>

      {orderSuccess && (
        <div className="p-3 rounded-lg bg-secondary-sage/25 border border-secondary-sage text-xs font-semibold text-deep-forest">
          {orderSuccess}
        </div>
      )}

      <div className="bg-white rounded-xl border border-light-border p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-muted-text absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tomatoes, spinach, grapes..."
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
            <option key={c}>{c}</option>
          ))}
        </select>
        <input
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          placeholder="Filter by farm city..."
          className="px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
        />
      </div>

      {isLoading && <LoadingState />}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {data?.map((p) => {
          const avail = p.inventory?.quantityAvailable ?? 0;
          return (
            <div
              key={p._id}
              className="bg-white rounded-xl border border-light-border p-5 shadow-subtle flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base text-dark-olive">{p.name}</h3>
                    <p className="text-xs text-muted-text">
                      {typeof p.farmerId === 'object' ? p.farmerId.name : 'Farm'} • {p.farmLocation.city}
                    </p>
                  </div>
                  <StatusBadge status={p.availabilityStatus} />
                </div>
                <p className="text-xs text-muted-text line-clamp-2">{p.description}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="p-2 rounded bg-light-surface">
                    <span className="text-muted-text block">Price</span>
                    <span className="font-bold text-dark-olive tabular-nums">
                      ₹{p.pricePerUnit}/{p.unit}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-light-surface">
                    <span className="text-muted-text block">Available</span>
                    <span className="font-semibold tabular-nums">
                      {avail} {p.unit}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-muted-text">
                  Storage: {p.storageCondition} • Harvest: {new Date(p.harvestDate).toLocaleDateString()}
                </p>
              </div>

              <button
                disabled={avail <= 0}
                onClick={() => {
                  setOrderingProduct(p);
                  setOrderQty(String(Math.min(100, avail)));
                  setOrderError('');
                }}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-40"
              >
                {avail > 0 ? 'Place Order' : 'Out of Stock'}
              </button>
            </div>
          );
        })}
      </div>

      {orderingProduct && (
        <div className="fixed inset-0 z-50 bg-dark-olive/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-light-border p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-heading font-bold text-lg text-dark-olive">
              Order {orderingProduct.name}
            </h3>
            {orderError && (
              <div className="p-2.5 rounded bg-[#F8E2DF] text-xs text-[#7A271A]">{orderError}</div>
            )}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">
                  Quantity ({orderingProduct.unit}) — Max {orderingProduct.inventory?.quantityAvailable}
                </label>
                <input
                  type="number"
                  min="1"
                  max={orderingProduct.inventory?.quantityAvailable}
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">
                  Delivery Hub City
                </label>
                <select
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                >
                  {['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="p-3 rounded-lg bg-soft-yellow/60 text-xs flex justify-between font-semibold">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  ₹{(Number(orderQty || 0) * orderingProduct.pricePerUnit).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setOrderingProduct(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-light-border"
              >
                Cancel
              </button>
              <button
                onClick={() => placeOrder.mutate()}
                disabled={placeOrder.isPending}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
              >
                {placeOrder.isPending ? 'Placing...' : 'Confirm Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RetailerOrdersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['orders', 'retailer'],
    queryFn: async () => (await api.get('/orders')).data.data.items as Order[],
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">My Orders</h1>
        <p className="text-sm text-muted-text">
          Track order confirmations, confirm delivery receipt, and inspect batch traceability links.
        </p>
      </div>

      {!data || data.length === 0 ? (
        <EmptyState title="No orders yet" description="Orders you place from Browse Produce appear here." />
      ) : (
        <div className="space-y-4">
          {data.map((o) => (
            <div
              key={o._id}
              className="bg-white rounded-xl border border-light-border p-5 shadow-subtle flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-heading font-bold text-dark-olive">{o.orderNumber}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-sm text-dark-olive">
                  {o.items.map((i) => `${i.quantity} ${i.unit} ${i.productName}`).join(', ')} —{' '}
                  <span className="font-semibold tabular-nums">₹{o.totalAmount.toLocaleString()}</span>
                </p>
                <p className="text-xs text-muted-text">
                  Supplier: {o.farmerId?.name} • Delivery: {o.deliveryAddress?.city}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {o.batchId?.publicId && (
                  <Link
                    to={`/traceability/${o.batchId.publicId}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-light-border hover:bg-light-surface"
                  >
                    <QrCode className="w-3.5 h-3.5 text-primary-olive" />
                    Trace Batch
                  </Link>
                )}
                {['confirmed', 'in_transit'].includes(o.status) && (
                  <button
                    onClick={() => updateStatus.mutate({ id: o._id, status: 'delivered' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirm Delivery
                  </button>
                )}
                {o.status === 'pending' && (
                  <button
                    onClick={() => updateStatus.mutate({ id: o._id, status: 'cancelled' })}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E7B7B0] text-[#7A271A]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const RetailerShipmentsPage: React.FC = () => {
  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'retailer'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const active =
    shipmentsQuery.data?.find((s) => s._id === selectedId) || shipmentsQuery.data?.[0];

  if (shipmentsQuery.isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Shipment Tracking</h1>
        <p className="text-sm text-muted-text">
          Live carrier milestone tracking and estimated delivery windows.
        </p>
      </div>

      {!shipmentsQuery.data?.length ? (
        <EmptyState title="No shipments active" description="Confirmed orders generate trackable shipments." />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {shipmentsQuery.data.map((s) => (
              <div
                key={s._id}
                onClick={() => setSelectedId(s._id)}
                className={`p-4 rounded-xl border cursor-pointer ${
                  active?._id === s._id
                    ? 'bg-soft-yellow/40 border-primary-olive'
                    : 'bg-white border-light-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm">{s.trackingCode}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-dark-olive mt-1">{s.productSummary}</p>
                <p className="text-xs text-muted-text mt-1">
                  {s.origin.city} → {s.destination.city}
                </p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7">
            {active && (
              <LogisticsMap
                points={[
                  {
                    lat: active.origin.coordinates.lat,
                    lng: active.origin.coordinates.lng,
                    label: `Farm Origin: ${active.origin.city}`,
                    type: 'origin',
                  },
                  ...(active.currentLocation?.lat
                    ? [
                        {
                          lat: active.currentLocation.lat,
                          lng: active.currentLocation.lng,
                          label: 'Driver Check-In',
                          type: 'vehicle' as const,
                        },
                      ]
                    : []),
                  {
                    lat: active.destination.coordinates.lat,
                    lng: active.destination.coordinates.lng,
                    label: `Delivery Hub: ${active.destination.city}`,
                    type: 'destination',
                  },
                ]}
                height="340px"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const RetailerTraceabilityPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['my-batches'],
    queryFn: async () => (await api.get('/batches')).data.data,
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">QR Batch Traceability</h1>
        <p className="text-sm text-muted-text">
          Scan or open any produce batch QR code to verify origin, harvest timing, and custody history.
        </p>
      </div>

      {!data || data.length === 0 ? (
        <EmptyState title="No batch QR records" description="Batches are automatically generated when you place an order." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.map((b: any) => (
            <div key={b._id} className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-dark-olive">{b.productName}</h3>
                  <p className="text-xs font-mono text-muted-text">{b.publicId}</p>
                </div>
                <StatusBadge status={b.buyerConfirmed ? 'Confirmed' : 'Pending'} />
              </div>
              <div className="flex justify-center p-3 bg-light-surface rounded-lg border border-light-border">
                <img src={b.qrCodeDataUrl} alt={`QR for ${b.publicId}`} className="w-36 h-36" />
              </div>
              <div className="text-xs text-muted-text space-y-0.5">
                <p>Origin: {b.farmDisplayName} ({b.originLocation})</p>
                <p>Quantity: {b.quantity} {b.unit}</p>
              </div>
              <Link
                to={`/traceability/${b.publicId}`}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
              >
                Open Public Traceability Page
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
