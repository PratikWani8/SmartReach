import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, Users, Plus, MapPin, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, EmptyState } from '../../components/common/DataStates';
import { LogisticsMap } from '../../components/maps/LogisticsMap';
import type { SharedLoad, Shipment } from '../../types';

export const FarmerTransportationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    originCity: 'Nashik',
    originAddress: 'Agri Cluster Gate 2',
    destCity: 'Mumbai',
    destAddress: 'Vashi APMC Dock 4',
    totalWeightKg: '400',
    productSummary: '400 kg Roma Tomatoes',
    storageRequirement: 'Cool Dry',
    priority: 'normal',
  });
  const [createdMsg, setCreatedMsg] = useState('');

  const createShipment = useMutation({
    mutationFn: async () =>
      (
        await api.post('/shipments', {
          origin: { city: form.originCity, address: form.originAddress },
          destination: { city: form.destCity, address: form.destAddress },
          totalWeightKg: Number(form.totalWeightKg),
          productSummary: form.productSummary,
          storageRequirement: form.storageRequirement,
          priority: form.priority,
        })
      ).data.data,
    onSuccess: (shp) => {
      setCreatedMsg(`Transportation request ${shp.trackingCode} published to carriers.`);
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Request Transportation</h1>
        <p className="text-sm text-muted-text">
          Create a standalone freight request or publish it for collaborative load sharing.
        </p>
      </div>

      {createdMsg && (
        <div className="p-3 rounded-lg bg-secondary-sage/25 border border-secondary-sage text-xs font-semibold text-deep-forest">
          {createdMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createShipment.mutate();
        }}
        className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Origin City</label>
            <select
              value={form.originCity}
              onChange={(e) => setForm({ ...form, originCity: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['Nashik', 'Pune', 'Nagpur', 'Aurangabad', 'Kolhapur', 'Satara'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Destination City</label>
            <select
              value={form.destCity}
              onChange={(e) => setForm({ ...form, destCity: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              {['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <input
            value={form.originAddress}
            onChange={(e) => setForm({ ...form, originAddress: e.target.value })}
            placeholder="Pickup Address"
            className="px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
          <input
            value={form.destAddress}
            onChange={(e) => setForm({ ...form, destAddress: e.target.value })}
            placeholder="Delivery Address"
            className="px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Cargo Summary</label>
            <input
              required
              value={form.productSummary}
              onChange={(e) => setForm({ ...form, productSummary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Weight (kg)</label>
            <input
              type="number"
              required
              min="10"
              value={form.totalWeightKg}
              onChange={(e) => setForm({ ...form, totalWeightKg: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-dark-olive mb-1">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
            >
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent (Perishable)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={createShipment.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          <Truck className="w-4 h-4" />
          Publish Freight Request
        </button>
      </form>
    </div>
  );
};

export const FarmerSharedLogisticsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadsQuery = useQuery({
    queryKey: ['shared-loads'],
    queryFn: async () => (await api.get('/logistics/shared-loads')).data.data as SharedLoad[],
  });

  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'farmer'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });

  const createLoadMutation = useMutation({
    mutationFn: (shipmentId: string) =>
      api.post('/logistics/shared-loads', { shipmentId, maxCapacityKg: 3500 }),
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['shared-loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
    onError: (err: any) => setErrorMsg(err.response?.data?.message || 'Unable to create shared load.'),
  });

  const joinLoadMutation = useMutation({
    mutationFn: ({ loadId, shipmentId }: { loadId: string; shipmentId: string }) =>
      api.post(`/logistics/shared-loads/${loadId}/join`, { shipmentId }),
    onSuccess: () => {
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey: ['shared-loads'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
    },
    onError: (err: any) => setErrorMsg(err.response?.data?.message || 'Incompatible shipment for this load.'),
  });

  const eligibleShipments =
    shipmentsQuery.data?.filter((s) => !s.sharedLoadId && ['Pending', 'Confirmed'].includes(s.status)) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">
          Collaborative Shared Transportation
        </h1>
        <p className="text-sm text-muted-text">
          Pool compatible shipments with nearby farms to maximize truck utilization and split freight expenses fairly.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-[#F8E2DF] border border-[#E7B7B0] text-xs font-medium text-[#7A271A]">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-light-border p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-xs font-semibold text-dark-olive mb-1">
            Select Your Unassigned Shipment
          </label>
          <select
            value={selectedShipmentId}
            onChange={(e) => setSelectedShipmentId(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            <option value="">Choose a shipment...</option>
            {eligibleShipments.map((s) => (
              <option key={s._id} value={s._id}>
                {s.trackingCode} — {s.productSummary} ({s.origin.city} → {s.destination.city},{' '}
                {s.storageRequirement})
              </option>
            ))}
          </select>
        </div>
        <button
          disabled={!selectedShipmentId || createLoadMutation.isPending}
          onClick={() => createLoadMutation.mutate(selectedShipmentId)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Open New Shared Corridor
        </button>
      </div>

      {loadsQuery.isLoading && <LoadingState />}

      <div className="grid md:grid-cols-2 gap-5">
        {loadsQuery.data?.map((load) => {
          const utilPct = Math.min(100, Math.round((load.currentLoadKg / load.maxCapacityKg) * 100));
          return (
            <div
              key={load._id}
              className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary-olive" />
                    <h3 className="font-heading font-bold text-base text-dark-olive">
                      {load.corridorName}
                    </h3>
                  </div>
                  <p className="text-xs text-muted-text mt-0.5">
                    {load.loadCode} • Storage: {load.compatibilityCategory}
                  </p>
                </div>
                <StatusBadge status={load.status} />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-text">Vehicle Utilization</span>
                  <span className="font-semibold tabular-nums">
                    {load.currentLoadKg} / {load.maxCapacityKg} kg ({utilPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-light-surface overflow-hidden border border-light-border">
                  <div
                    className="h-full bg-primary-olive transition-all"
                    style={{ width: `${utilPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-light-surface">
                  <span className="text-muted-text block">Solo Total</span>
                  <span className="font-semibold tabular-nums">₹{load.estimatedSoloCostSum}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-light-surface">
                  <span className="text-muted-text block">Shared Total</span>
                  <span className="font-semibold tabular-nums">₹{load.totalEstimatedCost}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-soft-yellow/70">
                  <span className="text-muted-text block">Est. Savings</span>
                  <span className="font-bold text-deep-forest tabular-nums">
                    {load.estimatedSavingsPercent}%
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-dark-olive">Participants ({load.participants.length})</p>
                {load.participants.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-light-surface border border-light-border"
                  >
                    <span>
                      {p.productName} ({p.quantityKg} kg)
                    </span>
                    <span className="font-semibold tabular-nums text-deep-forest">
                      ₹{p.allocatedCost} (saved ₹{p.savingsAmount})
                    </span>
                  </div>
                ))}
              </div>

              {['open', 'matched'].includes(load.status) && selectedShipmentId && (
                <button
                  onClick={() => joinLoadMutation.mutate({ loadId: load._id, shipmentId: selectedShipmentId })}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-secondary-sage/30 hover:bg-secondary-sage/50 text-deep-forest border border-secondary-sage"
                >
                  Join This Shared Load
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const FarmerShipmentsPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'farmer'],
    queryFn: async () => (await api.get('/shipments')).data.data as Shipment[],
  });

  const detailQuery = useQuery({
    queryKey: ['shipment-detail', selectedId],
    queryFn: async () => (await api.get(`/shipments/${selectedId}`)).data.data,
    enabled: !!selectedId,
  });

  if (shipmentsQuery.isLoading) return <LoadingState />;
  const shipments = shipmentsQuery.data || [];
  const active = detailQuery.data || shipments[0];

  const mapPoints = active
    ? [
        {
          lat: active.origin.coordinates.lat,
          lng: active.origin.coordinates.lng,
          label: `Origin: ${active.origin.city}`,
          sublabel: active.origin.address,
          type: 'origin' as const,
        },
        ...(active.currentLocation?.lat
          ? [
              {
                lat: active.currentLocation.lat,
                lng: active.currentLocation.lng,
                label: 'Latest Driver Check-in',
                sublabel: `Source: ${active.currentLocation.source}`,
                type: 'vehicle' as const,
              },
            ]
          : []),
        {
          lat: active.destination.coordinates.lat,
          lng: active.destination.coordinates.lng,
          label: `Destination: ${active.destination.city}`,
          sublabel: active.destination.address,
          type: 'destination' as const,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Shipment Monitoring</h1>
        <p className="text-sm text-muted-text">
          Real-time carrier status milestones and route coordinates.
        </p>
      </div>

      {shipments.length === 0 ? (
        <EmptyState title="No shipments yet" description="Confirmed orders and freight requests appear here." />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {shipments.map((s) => (
              <div
                key={s._id}
                onClick={() => setSelectedId(s._id)}
                className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                  active?._id === s._id
                    ? 'bg-soft-yellow/40 border-primary-olive'
                    : 'bg-white border-light-border hover:bg-light-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-dark-olive">{s.trackingCode}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-dark-olive mt-1">{s.productSummary}</p>
                <p className="text-xs text-muted-text mt-1">
                  {s.origin.city} → {s.destination.city} • {s.estimatedDistanceKm} km
                </p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {active && (
              <>
                <LogisticsMap points={mapPoints} height="300px" />
                <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="w-4 h-4 text-primary-olive" />
                    <h3 className="font-heading font-bold text-sm text-dark-olive">
                      Event History — {active.trackingCode}
                    </h3>
                  </div>
                  <ol className="space-y-2.5 border-l-2 border-secondary-sage pl-4 ml-1 text-xs">
                    {(detailQuery.data?.events || []).map((ev: any) => (
                      <li key={ev._id}>
                        <span className="font-semibold text-dark-olive">{ev.status}</span> —{' '}
                        <span className="text-muted-text">{ev.note}</span>
                        <div className="text-[11px] text-muted-text/80">
                          {new Date(ev.timestamp).toLocaleString()}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
