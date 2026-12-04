import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BrainCircuit, ThermometerSnowflake, TrendingUp, Loader2, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/DataStates';
import type { DemandForecast, Product, SpoilagePrediction } from '../../types';

export const FarmerMarketIntelligencePage: React.FC = () => {
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState('500');

  const productsQuery = useQuery({
    queryKey: ['farmer-products-list'],
    queryFn: async () => {
      const me = (await api.get('/auth/me')).data.data;
      return (await api.get('/products', { params: { farmerId: me._id } })).data.data.items as Product[];
    },
  });

  const recsQuery = useQuery({
    queryKey: ['market-recommendations', selectedProduct, qty],
    queryFn: async () =>
      (
        await api.get('/ai/market-recommendations', {
          params: { productId: selectedProduct || undefined, quantityKg: qty },
        })
      ).data.data,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">AI Market Matching Engine</h1>
        <p className="text-sm text-muted-text">
          Compares candidate markets by predicted demand, transport expense, net revenue, and freshness feasibility.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-4 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-dark-olive mb-1">Select Produce</label>
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            <option value="">Latest Harvest Batch</option>
            {productsQuery.data?.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.farmLocation.city})
              </option>
            ))}
          </select>
        </div>
        <div className="w-40">
          <label className="block text-xs font-semibold text-dark-olive mb-1">Quantity (kg)</label>
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <button
          onClick={() => recsQuery.refetch()}
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          Evaluate Markets
        </button>
      </div>

      {recsQuery.isLoading && <LoadingState message="Ranking markets by net revenue & freshness..." />}

      {recsQuery.data && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-soft-yellow/60 border border-[#DFDC7A] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-deep-forest" />
              <div>
                <p className="text-xs font-semibold uppercase text-muted-text">Recommended Destination</p>
                <p className="text-base font-heading font-bold text-dark-olive">
                  {recsQuery.data.best_market} — for {recsQuery.data.product_name}
                </p>
              </div>
            </div>
            <span className="text-xs text-deep-forest">{recsQuery.data.note}</span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {recsQuery.data.recommendations.map((m: any, idx: number) => (
              <div
                key={m.market_name}
                className={`bg-white rounded-xl border p-5 shadow-subtle ${
                  idx === 0 ? 'border-primary-olive ring-1 ring-primary-olive/30' : 'border-light-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base text-dark-olive">{m.market_name}</h3>
                    <p className="text-xs text-muted-text">
                      {m.city} • {m.distance_km} km • ~{m.estimated_delivery_hours} hrs transit
                    </p>
                  </div>
                  <StatusBadge status={m.delivery_feasible ? 'Fresh' : 'High Risk'} />
                </div>

                <div className="grid grid-cols-3 gap-2 my-4 text-xs">
                  <div className="p-2.5 rounded-lg bg-light-surface">
                    <span className="text-muted-text block">Est. Gross</span>
                    <span className="font-semibold tabular-nums">₹{m.estimated_gross_revenue.toLocaleString()}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-light-surface">
                    <span className="text-muted-text block">Transport</span>
                    <span className="font-semibold tabular-nums">₹{m.estimated_transport_cost.toLocaleString()}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-soft-yellow/60">
                    <span className="text-muted-text block">Est. Net</span>
                    <span className="font-bold text-deep-forest tabular-nums">
                      ₹{m.estimated_net_revenue.toLocaleString()}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-text leading-relaxed">{m.reasoning}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const FarmerAIForecastsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [productName, setProductName] = useState('Tomatoes');
  const [category, setCategory] = useState('Vegetables');
  const [days, setDays] = useState('7');
  const [season, setSeason] = useState('Winter');

  const historyQuery = useQuery({
    queryKey: ['demand-forecasts'],
    queryFn: async () => (await api.get('/ai/demand-forecast')).data.data as DemandForecast[],
  });

  const forecastMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/ai/demand-forecast', {
          productName,
          category,
          forecastPeriodDays: Number(days),
          season,
        })
      ).data.data as DemandForecast,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demand-forecasts'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-analytics'] });
    },
  });

  const latest = forecastMutation.data || historyQuery.data?.[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">AI Demand Forecasting</h1>
        <p className="text-sm text-muted-text">
          Trained XGBoost regression model predicting regional market demand across wholesale hubs.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle grid sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Product</label>
          <input
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            {['Vegetables', 'Fruits', 'Herbs', 'Grains', 'Pulses', 'Dairy'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Horizon (Days)</label>
          <input
            type="number"
            min="1"
            max="30"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Season</label>
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            {['Winter', 'Summer', 'Monsoon', 'Autumn'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => forecastMutation.mutate()}
          disabled={forecastMutation.isPending}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          {forecastMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <BrainCircuit className="w-4 h-4" />
          )}
          Run Forecast
        </button>
      </div>

      {latest && (
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-soft-yellow/60 border border-[#DFDC7A] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-heading font-bold text-dark-olive">
                <Sparkles className="w-4 h-4 text-primary-olive" />
                <span>
                  {latest.productName} ({latest.forecastPeriodDays}-Day Forecast) — Top Market:{' '}
                  {latest.topMarket}
                </span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-light-border text-muted-text">
                {latest.modelVersion} {latest.isBaselineEstimate ? '• Baseline Estimate' : ''}
              </span>
            </div>
            <p className="text-sm text-deep-forest">{latest.recommendation}</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-light-border p-5 shadow-subtle">
              <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
                Market-Wise Predicted Demand vs Current Supply (kg)
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={latest.marketForecasts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                    <XAxis dataKey="city" tick={{ fontSize: 12, fill: '#68715F' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                    <Tooltip />
                    <Bar dataKey="predictedDemandKg" name="Predicted Demand (kg)" fill="#7B9268" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="currentSupplyKg" name="Current Supply (kg)" fill="#9CB687" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-4">
              <h2 className="font-heading font-bold text-base text-dark-olive">Key Input Drivers</h2>
              <div className="space-y-2.5">
                {latest.importantFactors.map((f) => (
                  <div key={f.factor} className="p-3 rounded-lg bg-light-surface border border-light-border text-xs">
                    <p className="font-semibold text-dark-olive">{f.factor}</p>
                    <p className="text-muted-text mt-0.5">{f.impact}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const FarmerSpoilageMonitorPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedProductId, setSelectedProductId] = useState('');
  const [storageCondition, setStorageCondition] = useState('Cool Dry');
  const [transitHours, setTransitHours] = useState('8');

  const productsQuery = useQuery({
    queryKey: ['farmer-products-spoilage'],
    queryFn: async () => {
      const me = (await api.get('/auth/me')).data.data;
      return (await api.get('/products', { params: { farmerId: me._id } })).data.data.items as Product[];
    },
  });

  const historyQuery = useQuery({
    queryKey: ['spoilage-predictions'],
    queryFn: async () => (await api.get('/ai/spoilage-predictions')).data.data as SpoilagePrediction[],
  });

  const predictMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/ai/spoilage-prediction', {
          productId: selectedProductId || undefined,
          storageCondition,
          transitDurationHours: Number(transitHours),
        })
      ).data.data as SpoilagePrediction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spoilage-predictions'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-analytics'] });
    },
  });

  const predictions = historyQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">
          AI Spoilage & Freshness Monitor
        </h1>
        <p className="text-sm text-muted-text">
          Software-only shelf-life risk modeling based on harvest age, storage mode, weather, and transit hours.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle grid sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Produce Batch</label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            <option value="">Default (Roma Tomatoes)</option>
            {productsQuery.data?.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.storageCondition})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Storage Mode</label>
          <select
            value={storageCondition}
            onChange={(e) => setStorageCondition(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          >
            {['Ambient', 'Cool Dry', 'Refrigerated', 'Cold Chain'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-dark-olive mb-1">Planned Transit (hrs)</label>
          <input
            type="number"
            min="0"
            value={transitHours}
            onChange={(e) => setTransitHours(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
          />
        </div>
        <button
          onClick={() => predictMutation.mutate()}
          disabled={predictMutation.isPending}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
        >
          {predictMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ThermometerSnowflake className="w-4 h-4" />
          )}
          Assess Risk
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {predictions.map((item) => (
          <div
            key={item._id || item.productName}
            className="bg-white rounded-xl border border-light-border p-5 shadow-subtle space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-base text-dark-olive">{item.productName}</h3>
                <p className="text-xs text-muted-text">{item.modelVersion} • Software Estimate</p>
              </div>
              <StatusBadge status={item.freshnessCategory} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-light-surface border border-light-border">
                <span className="text-muted-text block">Estimated Spoilage Risk</span>
                <span className="text-lg font-heading font-bold text-dark-olive tabular-nums">
                  {item.spoilageRiskPercent}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-light-surface border border-light-border">
                <span className="text-muted-text block">Est. Remaining Shelf Life</span>
                <span className="text-lg font-heading font-bold text-dark-olive tabular-nums">
                  {item.remainingShelfLifeDays} days
                </span>
              </div>
            </div>

            <div className="text-xs text-deep-forest bg-soft-yellow/50 border border-[#DFDC7A] rounded-lg p-3">
              <span className="font-semibold">Recommendation: </span>
              {item.recommendedAction}
            </div>

            <ul className="text-xs text-muted-text list-disc pl-4 space-y-0.5">
              {item.riskFactors.map((rf, i) => (
                <li key={i}>{rf}</li>
              ))}
            </ul>
            <p className="text-[11px] text-muted-text/80 italic">{item.disclaimer}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const FarmerAnalyticsPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['farmer-analytics'],
    queryFn: async () => (await api.get('/analytics/farmer')).data.data,
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-dark-olive">Farm Revenue & Impact Analytics</h1>
        <p className="text-sm text-muted-text">
          Real MongoDB sales records paired with estimated collaborative transport savings.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <h2 className="font-heading font-bold text-base text-dark-olive mb-4">Revenue Trend (₹)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.charts?.revenueSeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#68715F' }} />
                <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#7B9268" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-light-border p-5 shadow-subtle">
          <h2 className="font-heading font-bold text-base text-dark-olive mb-4">
            Inventory Distribution (kg)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts?.inventoryDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E5D7" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#68715F' }} />
                <YAxis tick={{ fontSize: 12, fill: '#68715F' }} />
                <Tooltip />
                <Bar dataKey="quantity" fill="#9CB687" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
