import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, MapPin, Package, Calendar, ShieldCheck, Truck } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { LoadingState, ErrorState } from '../../components/common/DataStates';
import { StatusBadge } from '../../components/common/StatusBadge';
import { api } from '../../services/api';

export const PublicTraceabilityPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-traceability', publicId],
    queryFn: async () => {
      const res = await api.get(`/batches/${publicId}/traceability`);
      return res.data.data;
    },
    enabled: !!publicId,
  });

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <PublicNavbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        {isLoading && <LoadingState message="Verifying batch traceability record..." />}
        {isError && (
          <ErrorState
            message="Batch identifier not found or unavailable."
            onRetry={() => refetch()}
          />
        )}

        {data && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-light-border p-7 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-light-border">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-secondary-sage/25 text-deep-forest">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary-olive" />
                    Verified SmartReach Produce Batch
                  </span>
                  <h1 className="mt-3 text-2xl font-heading font-bold text-dark-olive">
                    {data.productName}
                  </h1>
                  <p className="text-xs text-muted-text font-mono mt-1">
                    Batch Public ID: {data.publicId}
                  </p>
                </div>
                <StatusBadge status={data.deliveryStatus || 'Recorded'} />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-sm">
                <div className="p-3.5 rounded-xl bg-light-surface border border-light-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-text">
                    <Package className="w-3.5 h-3.5 text-primary-olive" />
                    <span>Batch Quantity</span>
                  </div>
                  <p className="mt-1 font-semibold text-dark-olive tabular-nums">
                    {data.quantity} {data.unit}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-light-surface border border-light-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-text">
                    <Calendar className="w-3.5 h-3.5 text-primary-olive" />
                    <span>Harvest Date</span>
                  </div>
                  <p className="mt-1 font-semibold text-dark-olive">
                    {new Date(data.harvestDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-light-surface border border-light-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-text">
                    <MapPin className="w-3.5 h-3.5 text-primary-olive" />
                    <span>Origin Farm</span>
                  </div>
                  <p className="mt-1 font-semibold text-dark-olive">{data.farmDisplayName}</p>
                  <p className="text-xs text-muted-text">{data.originLocation}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-light-surface border border-light-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-text">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary-olive" />
                    <span>Buyer Confirmation</span>
                  </div>
                  <p className="mt-1 font-semibold text-dark-olive">
                    {data.buyerConfirmed ? 'Confirmed Delivered' : 'Pending Confirmation'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-3">
                <h2 className="font-heading font-bold text-base text-dark-olive">
                  User-Reported Storage Conditions
                </h2>
                <p className="text-xs text-muted-text">
                  Recorded by farm and logistics handlers (software record, not sensor telemetry):
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-light-border">
                    <span className="text-muted-text">Storage Mode</span>
                    <span className="font-medium text-dark-olive">{data.storageCondition}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-light-border">
                    <span className="text-muted-text">Storage Notes</span>
                    <span className="font-medium text-dark-olive">{data.storageNotes || 'Standard handling'}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-light-border p-6 shadow-subtle space-y-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-primary-olive" />
                  <h2 className="font-heading font-bold text-base text-dark-olive">
                    Shipment Event Timeline
                  </h2>
                </div>
                {(!data.shipmentHistory || data.shipmentHistory.length === 0) ? (
                  <p className="text-xs text-muted-text">No shipment transit events recorded yet.</p>
                ) : (
                  <ol className="space-y-3 border-l-2 border-secondary-sage pl-4 ml-1">
                    {data.shipmentHistory.map((ev: any, idx: number) => (
                      <li key={idx} className="text-xs">
                        <p className="font-semibold text-dark-olive">{ev.status}</p>
                        <p className="text-muted-text">{ev.note || ev.locationName}</p>
                        <p className="text-[11px] text-muted-text/80 mt-0.5">
                          {new Date(ev.timestamp).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
};
