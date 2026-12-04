import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, Route, Navigation, Users, Package, CheckCircle2, Plus } from 'lucide-react';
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
import { LoadingState, EmptyState } from '../../components/common/DataStates';
import { LogisticsMap } from '../../components/maps/LogisticsMap';
import type { SharedLoad, Shipment } from '../../types';

export const TransporterOverviewPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['transporter-analytics'],
    queryFn: async () => (await api.get('/analytics/transporter')).data.data,
  });

  if (isLoading) return <LoadingState />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Transporter Fleet Overview</h1>
        <p className="text-sm text-muted-text">
          Active deliveries, vehicle utilization, distance covered, and estimated fuel efficiency.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Shipments" value={s.activeShipments} icon={Truck} />
        <StatCard label="Completed Deliveries" value={s.completedDeliveries} icon={CheckCircle2} />
        <StatCard
          label="Available Capacity"
          value={`${s.availableCapacityKg.toLocaleString()} kg`}
          subtext={`${s.utilizationPercent}% fleet utilization`}
          icon={Package}
          highlight
        />
        <StatCard
          label="Distance Covered"
          value={`${s.distanceCoveredKm} km`}
          subtext={`Est. fuel: ₹${s.estimatedFuelCost}`}
          icon={Route}
          tag="Estimate"
        />
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
        <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
          Shipment Status Breakdown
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
    </div>
  );
};

export const TransporterAvailablePage: React.FC = () => {
  const queryClient = useQueryClient();
  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'available'],
    queryFn: async () => (await api.get('/shipments?available=true')).data.data as Shipment[],
  });

  const acceptMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch(`/shipments/${id}/status`, {
        status: 'Assigned',
        note: 'Accepted by transporter fleet.',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['transporter-analytics'] });
    },
  });

  if (shipmentsQuery.isLoading) return <LoadingState />;
  const items = shipmentsQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Available Shipment Requests</h1>
        <p className="text-sm text-muted-text">
          Accept verified farmer & retail dispatches prioritized by freshness deadlines.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No unassigned shipments" description="New confirmed orders and freight requests will appear here." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((s) => (
            <div key={s._id} className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading font-bold text-base text-dark-olive">{s.trackingCode}</h3>
                  <p className="text-xs text-muted-text">
                    {s.origin.city} → {s.destination.city} ({s.estimatedDistanceKm} km)
                  </p>
                </div>
                <StatusBadge status={s.priority === 'urgent' ? 'Critical' : s.status} />
              </div>
              <p className="text-sm text-dark-olive">
                {s.productSummary} • <span className="font-semibold tabular-nums">{s.totalWeightKg} kg</span>
              </p>
              <p className="text-xs text-muted-text">
                Storage: {s.storageRequirement} • Est. Payout: ₹{s.estimatedCost}
              </p>
              <button
                onClick={() => acceptMutation.mutate(s._id)}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
              >
                Accept Delivery Assignment
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const TransporterAssignedPage: React.FC<{ historyOnly?: boolean }> = ({ historyOnly = false }) => {
  const queryClient = useQueryClient();
  const [gpsStatus, setGpsStatus] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['shipments', 'assigned'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status, coordinates, locationSource, note }: any) =>
      api.patch(`/shipments/${id}/status`, { status, coordinates, locationSource, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      queryClient.invalidateQueries({ queryKey: ['transporter-analytics'] });
    },
  });

  const shareBrowserGps = (shipment: Shipment) => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser geolocation is unavailable.');
      return;
    }
    setGpsStatus('Requesting explicit browser location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateStatus.mutate({
          id: shipment._id,
          status: shipment.status,
          coordinates: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          locationSource: 'browser_gps',
          note: 'Driver shared live browser GPS coordinates.',
        });
        setGpsStatus('GPS location shared.');
      },
      () => setGpsStatus('Location permission declined by user.')
    );
  };

  if (isLoading) return <LoadingState />;
  const list = (data || []).filter((s) =>
    historyOnly ? s.status === 'Delivered' : s.status !== 'Delivered'
  );

  const nextTransitions: Record<string, Array<Shipment['status']>> = {
    Assigned: ['Picked Up'],
    'Picked Up': ['In Transit'],
    'In Transit': ['Arriving Soon', 'Delivered'],
    'Arriving Soon': ['Delivered'],
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">
          {historyOnly ? 'Completed Delivery History' : 'Assigned Deliveries'}
        </h1>
        <p className="text-sm text-muted-text">
          Update real-time shipment milestones and optionally share GPS coordinates with explicit permission.
        </p>
      </div>

      {gpsStatus && (
        <div className="p-2.5 rounded-lg bg-soft-yellow/60 border border-[#DFDC7A] text-xs text-dark-olive">
          {gpsStatus}
        </div>
      )}

      {list.length === 0 ? (
        <EmptyState
          title={historyOnly ? 'No completed deliveries yet' : 'No active deliveries'}
          description="Accept available shipments to start managing your routes."
        />
      ) : (
        <div className="space-y-4">
          {list.map((s) => (
            <div
              key={s._id}
              className="bg-white rounded-xl border border-light-border p-5 shadow-subtle flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-dark-olive">{s.trackingCode}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-sm text-dark-olive">
                  {s.productSummary} ({s.totalWeightKg} kg)
                </p>
                <p className="text-xs text-muted-text">
                  {s.origin.city} → {s.destination.city} • {s.estimatedDistanceKm} km
                </p>
              </div>

              {!historyOnly && (
                <div className="flex flex-wrap items-center gap-2">
                  {(nextTransitions[s.status] || []).map((nextSt) => (
                    <button
                      key={nextSt}
                      onClick={() =>
                        updateStatus.mutate({
                          id: s._id,
                          status: nextSt,
                          note: `Carrier marked shipment ${nextSt}`,
                        })
                      }
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
                    >
                      Mark {nextSt}
                    </button>
                  ))}
                  <button
                    onClick={() => shareBrowserGps(s)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border border-light-border hover:bg-light-surface"
                  >
                    <Navigation className="w-3.5 h-3.5 text-primary-olive" />
                    Share GPS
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

export const TransporterRouteOptimizerPage: React.FC = () => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'for-optimizer'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });

  const routesQuery = useQuery({
    queryKey: ['route-plans'],
    queryFn: async () => (await api.get('/logistics/routes')).data.data,
  });

  const optimizeMutation = useMutation({
    mutationFn: async () =>
      (await api.post('/logistics/optimize-route', { shipmentIds: selectedIds })).data.data,
    onSuccess: () => routesQuery.refetch(),
  });

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const activePlan = optimizeMutation.data || routesQuery.data?.[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">OR-Tools Route Optimizer</h1>
        <p className="text-sm text-muted-text">
          Solves multi-stop pickup & delivery sequencing with vehicle capacity and perishable freshness deadlines.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-text">
          Select Shipments to Sequence
        </p>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {shipmentsQuery.data?.map((s) => (
            <label
              key={s._id}
              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer text-xs ${
                selectedIds.includes(s._id)
                  ? 'bg-soft-yellow/50 border-primary-olive'
                  : 'bg-light-surface border-light-border'
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(s._id)}
                onChange={() => toggleId(s._id)}
                className="accent-primary-olive"
              />
              <div>
                <p className="font-semibold text-dark-olive">
                  {s.trackingCode} ({s.priority})
                </p>
                <p className="text-muted-text">
                  {s.origin.city} → {s.destination.city} • {s.totalWeightKg} kg
                </p>
              </div>
            </label>
          ))}
        </div>

        <button
          disabled={selectedIds.length === 0 || optimizeMutation.isPending}
          onClick={() => optimizeMutation.mutate()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-50"
        >
          <Route className="w-4 h-4" />
          {optimizeMutation.isPending ? 'Solving OR-Tools VRP...' : 'Generate Optimized Route'}
        </button>
      </div>

      {activePlan && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
            <h3 className="font-heading font-bold text-base text-dark-olive">Optimized Stop Sequence</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded bg-light-surface">
                <span className="text-muted-text block">Est. Distance</span>
                <span className="font-bold tabular-nums">{activePlan.totalDistanceKm} km</span>
              </div>
              <div className="p-2.5 rounded bg-light-surface">
                <span className="text-muted-text block">Capacity Used</span>
                <span className="font-bold tabular-nums">{activePlan.capacityUtilizationPercent}%</span>
              </div>
              <div className="p-2.5 rounded bg-light-surface">
                <span className="text-muted-text block">Est. Duration</span>
                <span className="font-bold tabular-nums">{activePlan.estimatedDurationMin} min</span>
              </div>
              <div className="p-2.5 rounded bg-soft-yellow/60">
                <span className="text-muted-text block">Est. Cost</span>
                <span className="font-bold tabular-nums">₹{activePlan.estimatedCost}</span>
              </div>
            </div>
            <ol className="space-y-2 border-l-2 border-primary-olive pl-4 ml-1 text-xs">
              {activePlan.stops.map((st: any, idx: number) => (
                <li key={idx}>
                  <p className="font-semibold text-dark-olive">
                    {idx + 1}. {st.label}
                  </p>
                  <p className="text-muted-text">
                    {st.stopType} • ETA +{st.estimatedArrivalMin} min
                  </p>
                </li>
              ))}
            </ol>
            <p className="text-[11px] text-muted-text">
              Source: {activePlan.distanceSource} ({activePlan.solverVersion})
            </p>
          </div>

          <div className="lg:col-span-7">
            <LogisticsMap
              points={activePlan.stops.map((st: any) => ({
                lat: st.lat,
                lng: st.lng,
                label: st.label,
                type: st.stopType === 'pickup' ? 'origin' : 'destination',
              }))}
              height="380px"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const TransporterSharedLoadsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['shared-loads'],
    queryFn: async () => (await api.get('/logistics/shared-loads')).data.data as SharedLoad[],
  });

  const updateLoad = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/logistics/shared-loads/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shared-loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Shared Freight Corridors</h1>
        <p className="text-sm text-muted-text">
          Accept consolidated multi-farm loads to maximize truck capacity per trip.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {data?.map((l) => (
          <div key={l._id} className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary-olive" />
                  <h3 className="font-heading font-bold text-base text-dark-olive">{l.corridorName}</h3>
                </div>
                <p className="text-xs text-muted-text">
                  {l.loadCode} • {l.currentLoadKg}/{l.maxCapacityKg} kg • {l.compatibilityCategory}
                </p>
              </div>
              <StatusBadge status={l.status} />
            </div>

            <div className="text-xs space-y-1">
              {l.participants.map((p, i) => (
                <div key={i} className="p-2 rounded bg-light-surface border border-light-border flex justify-between">
                  <span>{p.productName}</span>
                  <span className="font-semibold">{p.quantityKg} kg</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              {['open', 'matched'].includes(l.status) && (
                <button
                  onClick={() => updateLoad.mutate({ id: l._id, status: 'assigned' })}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white hover:bg-deep-forest"
                >
                  Accept Combined Load
                </button>
              )}
              {l.status === 'assigned' && (
                <button
                  onClick={() => updateLoad.mutate({ id: l._id, status: 'in_transit' })}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white"
                >
                  Start Transit
                </button>
              )}
              {l.status === 'in_transit' && (
                <button
                  onClick={() => updateLoad.mutate({ id: l._id, status: 'completed' })}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-deep-forest text-white"
                >
                  Mark Completed
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TransporterVehiclesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    registrationNumber: '',
    vehicleType: 'Refrigerated Van',
    capacityKg: '3000',
    refrigerated: true,
    currentCity: 'Pune',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => (await api.get('/logistics/vehicles')).data.data,
  });

  const addVehicle = useMutation({
    mutationFn: () => api.post('/logistics/vehicles', form),
    onSuccess: () => {
      setForm({ ...form, registrationNumber: '' });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Fleet Vehicles</h1>
        <p className="text-sm text-muted-text">Register and manage cargo capacities and cold-chain specs.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          addVehicle.mutate();
        }}
        className="bg-white rounded-xl border border-light-border p-5 shadow-subtle grid sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Registration #</label>
          <input
            required
            value={form.registrationNumber}
            onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
            placeholder="MH-14-SR-4021"
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Vehicle Type</label>
          <select
            value={form.vehicleType}
            onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            {['Pickup Truck', 'Mini Van', 'Refrigerated Van', 'Medium Truck', 'Heavy Reefer'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Capacity (kg)</label>
          <input
            type="number"
            min="200"
            value={form.capacityKg}
            onChange={(e) => setForm({ ...form, capacityKg: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Base City</label>
          <select
            value={form.currentCity}
            onChange={(e) => setForm({ ...form, currentCity: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            {['Pune', 'Nashik', 'Mumbai', 'Nagpur'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          <Plus className="w-4 h-4" />
          Add Vehicle
        </button>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.map((v: any) => (
          <div key={v._id} className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-dark-olive">{v.registrationNumber}</span>
              <StatusBadge status={v.availabilityStatus} />
            </div>
            <p className="text-sm text-dark-olive">{v.vehicleType}</p>
            <p className="text-xs text-muted-text">
              Capacity: {v.capacityKg} kg • Base: {v.currentCity} •{' '}
              {v.refrigerated ? 'Refrigerated' : 'Ambient'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
