import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BrainCircuit,
  ThermometerSnowflake,
  Truck,
  Users,
  QrCode,
  TrendingUp,
  ShieldCheck,
  MapPin,
  Leaf,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';

const coreFeatures = [
  {
    icon: BrainCircuit,
    title: 'AI Demand Forecasting',
    desc: 'Predicts regional market demand across wholesale hubs using trained regression models, seasonal patterns, and historical order velocity.',
  },
  {
    icon: TrendingUp,
    title: 'Market Matching Engine',
    desc: 'Ranks buyer markets by net revenue after factoring distance, transport expenses, required volume, and remaining produce freshness.',
  },
  {
    icon: ThermometerSnowflake,
    title: 'Software Spoilage Estimation',
    desc: 'Monitors shelf-life risk from harvest dates, crop profiles, storage conditions, and transit duration—zero hardware sensors required.',
  },
  {
    icon: Truck,
    title: 'OR-Tools Route Optimization',
    desc: 'Solves multi-stop vehicle routing with capacity constraints, time windows, and priority dispatch for perishable cargo.',
  },
  {
    icon: Users,
    title: 'Collaborative Transportation',
    desc: 'Matches nearby farmers with compatible produce and aligned deadlines to share truck capacity and split freight expenses fairly.',
  },
  {
    icon: QrCode,
    title: 'QR Batch Traceability',
    desc: 'Generates non-guessable batch identifiers so retailers and buyers verify origin, harvest timing, storage history, and delivery.',
  },
];

const steps = [
  {
    num: '01',
    title: 'List Harvest & Shelf-Life',
    desc: 'Farmers log available quantities, harvest dates, and storage conditions. SmartReach automatically calculates baseline spoilage risk.',
  },
  {
    num: '02',
    title: 'Match High-Demand Markets',
    desc: 'Our AI engine compares predicted demand, market pricing, and transport cost to recommend the highest net-margin destination.',
  },
  {
    num: '03',
    title: 'Pool & Optimize Freight',
    desc: 'Compatible shipments merge into shared loads and OR-Tools computes freshness-aware multi-stop routes for transporters.',
  },
  {
    num: '04',
    title: 'Track & Verify Delivery',
    desc: 'Real-time Socket.IO status updates and public QR batch records keep farmers, carriers, and buyers aligned end-to-end.',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-cream text-dark-olive">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-light-border bg-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-soft-yellow border border-[#DFDC7A] text-xs font-semibold text-deep-forest">
                <Leaf className="w-3.5 h-3.5 text-primary-olive" />
                <span>Agricultural & Perishable Supply Chain Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-heading font-extrabold text-dark-olive leading-[1.12]">
                Smarter Logistics. Fresher Deliveries. Stronger Supply Chains.
              </h1>

              <p className="text-base sm:text-lg text-muted-text leading-relaxed max-w-xl">
                Connecting farmers, markets, and transporters through intelligent demand
                forecasting, freshness-aware logistics, and collaborative transportation.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-white border border-light-border text-dark-olive hover:bg-light-surface transition-colors shadow-subtle"
                >
                  Explore SmartReach
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors shadow-subtle"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-light-border">
                <div>
                  <p className="text-xs text-muted-text">Role Portals</p>
                  <p className="font-heading font-bold text-lg text-deep-forest">4 Stakeholders</p>
                </div>
                <div>
                  <p className="text-xs text-muted-text">Optimization</p>
                  <p className="font-heading font-bold text-lg text-deep-forest">OR-Tools VRP</p>
                </div>
                <div>
                  <p className="text-xs text-muted-text">Hardware Required</p>
                  <p className="font-heading font-bold text-lg text-deep-forest">Zero Sensors</p>
                </div>
              </div>
            </motion.div>

            {/* Custom Agricultural Supply Chain Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="bg-white rounded-2xl border border-light-border p-6 shadow-card">
                <div className="flex items-center justify-between pb-4 border-b border-light-border">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-text">
                      Supply Corridor Overview
                    </p>
                    <p className="text-sm font-heading font-bold text-dark-olive">
                      Farm-to-Market Freshness & Shared Dispatch
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-soft-yellow text-dark-olive border border-[#DFDC7A]">
                    Software Intelligence
                  </span>
                </div>

                {/* Clean Vector Network Illustration */}
                <svg
                  viewBox="0 0 540 280"
                  className="w-full h-auto my-4"
                  role="img"
                  aria-label="Agricultural supply chain network connecting farms, shared transport, and markets"
                >
                  <rect x="0" y="0" width="540" height="280" rx="12" fill="#F7F7EC" />
                  {/* Subtle Grid */}
                  <path
                    d="M0 70 H540 M0 140 H540 M0 210 H540 M135 0 V280 M270 0 V280 M405 0 V280"
                    stroke="#E3E5D7"
                    strokeWidth="1"
                  />
                  {/* Optimized Corridor Paths */}
                  <path
                    d="M95 80 C 180 80, 200 140, 270 140"
                    fill="none"
                    stroke="#7B9268"
                    strokeWidth="3.5"
                    strokeDasharray="6 4"
                  />
                  <path
                    d="M95 200 C 180 200, 200 140, 270 140"
                    fill="none"
                    stroke="#9CB687"
                    strokeWidth="3.5"
                  />
                  <path
                    d="M270 140 C 340 140, 360 95, 445 95"
                    fill="none"
                    stroke="#344332"
                    strokeWidth="4"
                  />
                  <path
                    d="M270 140 C 340 140, 360 190, 445 190"
                    fill="none"
                    stroke="#7B9268"
                    strokeWidth="3"
                  />

                  {/* Farm Nodes */}
                  <g transform="translate(45, 50)">
                    <rect width="100" height="60" rx="10" fill="#FFFFFF" stroke="#7B9268" strokeWidth="2" />
                    <circle cx="20" cy="22" r="8" fill="#9CB687" />
                    <text x="34" y="26" fontSize="11" fontWeight="700" fill="#273124">Farm A</text>
                    <text x="12" y="45" fontSize="9.5" fill="#68715F">Tomatoes • Fresh</text>
                  </g>
                  <g transform="translate(45, 170)">
                    <rect width="100" height="60" rx="10" fill="#FFFFFF" stroke="#9CB687" strokeWidth="2" />
                    <circle cx="20" cy="22" r="8" fill="#F2F098" stroke="#7B9268" strokeWidth="1.5" />
                    <text x="34" y="26" fontSize="11" fontWeight="700" fill="#273124">Farm B</text>
                    <text x="12" y="45" fontSize="9.5" fill="#68715F">Spinach • Priority</text>
                  </g>

                  {/* Consolidation Hub */}
                  <g transform="translate(215, 102)">
                    <rect width="110" height="76" rx="12" fill="#344332" />
                    <text x="14" y="26" fontSize="10" fontWeight="700" fill="#F2F098">SHARED LOAD</text>
                    <text x="14" y="44" fontSize="11" fontWeight="600" fill="#FFFFFF">OR-Tools Route</text>
                    <text x="14" y="61" fontSize="9.5" fill="#9CB687">Pooled Freight</text>
                  </g>

                  {/* Market Destinations */}
                  <g transform="translate(395, 65)">
                    <rect width="105" height="60" rx="10" fill="#F2F098" stroke="#7B9268" strokeWidth="2" />
                    <text x="12" y="25" fontSize="11" fontWeight="700" fill="#273124">Metro Market</text>
                    <text x="12" y="44" fontSize="9.5" fill="#344332">High AI Demand</text>
                  </g>
                  <g transform="translate(395, 160)">
                    <rect width="105" height="60" rx="10" fill="#FFFFFF" stroke="#7B9268" strokeWidth="2" />
                    <text x="12" y="25" fontSize="11" fontWeight="700" fill="#273124">Regional Hub</text>
                    <text x="12" y="44" fontSize="9.5" fill="#68715F">QR Verified</text>
                  </g>
                </svg>

                <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-light-surface border border-light-border">
                    <span className="text-muted-text block">Demand Model</span>
                    <span className="font-semibold text-dark-olive">Market-Wise ML</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-light-surface border border-light-border">
                    <span className="text-muted-text block">Freshness</span>
                    <span className="font-semibold text-dark-olive">Shelf-Life Scoring</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-soft-yellow/60 border border-[#DFDC7A]">
                    <span className="text-muted-text block">Shared Freight</span>
                    <span className="font-semibold text-dark-olive">Cost Splitting</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Problem Statement & Our Solution */}
        <section className="py-16 bg-white border-b border-light-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
            <div className="p-7 rounded-2xl bg-light-surface border border-light-border space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-text">
                <AlertTriangle className="w-4 h-4 text-primary-olive" />
                <span>The Supply Chain Problem</span>
              </div>
              <h2 className="text-2xl font-heading font-bold text-dark-olive">
                Why Perishable Goods Lose Value Before Reaching Markets
              </h2>
              <ul className="space-y-2.5 text-sm text-muted-text">
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-olive mt-2 shrink-0" />
                  Unpredictable regional market demand leads to gluts in one city and shortages in another.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-olive mt-2 shrink-0" />
                  Small farmers pay steep solo transport costs for partially empty vehicles.
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-olive mt-2 shrink-0" />
                  Slow coordination and unprioritized dispatch accelerate produce spoilage in transit.
                </li>
              </ul>
            </div>

            <div className="p-7 rounded-2xl bg-cream/70 border border-secondary-sage/60 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-deep-forest">
                <CheckCircle2 className="w-4 h-4 text-primary-olive" />
                <span>The SmartReach Solution</span>
              </div>
              <h2 className="text-2xl font-heading font-bold text-dark-olive">
                Data-Driven Coordination Without Expensive Hardware
              </h2>
              <ul className="space-y-2.5 text-sm text-deep-forest">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary-olive mt-0.5 shrink-0" />
                  ML demand forecasting and net-revenue market matching guide where to sell.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary-olive mt-0.5 shrink-0" />
                  Software-based spoilage estimation flags high-risk batches for urgent dispatch.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-primary-olive mt-0.5 shrink-0" />
                  Collaborative load sharing pools nearby shipments into OR-Tools optimized routes.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section className="py-16 bg-light-surface border-b border-light-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-olive">
                Core Platform Capabilities
              </p>
              <h2 className="mt-2 text-3xl font-heading font-bold text-dark-olive">
                Built for Real Agricultural Logistics Operations
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {coreFeatures.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="bg-white rounded-xl border border-light-border p-6 shadow-subtle hover:shadow-card transition-shadow"
                  >
                    <div className="w-10 h-10 rounded-lg bg-soft-yellow/70 border border-[#DFDC7A] flex items-center justify-center text-deep-forest mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-heading font-bold text-base text-dark-olive">{f.title}</h3>
                    <p className="mt-2 text-sm text-muted-text leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How SmartReach Works */}
        <section className="py-16 bg-white border-b border-light-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-olive">
                End-to-End Workflow
              </p>
              <h2 className="mt-2 text-3xl font-heading font-bold text-dark-olive">
                How SmartReach Coordinates Every Harvest
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {steps.map((s) => (
                <div
                  key={s.num}
                  className="p-6 rounded-xl bg-light-surface border border-light-border flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block font-heading font-extrabold text-2xl text-primary-olive tabular-nums">
                      {s.num}
                    </span>
                    <h3 className="mt-3 font-heading font-bold text-base text-dark-olive">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted-text leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Intelligence & Collaborative Logistics Highlight */}
        <section className="py-16 bg-cream border-b border-light-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl border border-light-border p-8 space-y-4 shadow-subtle">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-soft-yellow text-dark-olive">
                <BrainCircuit className="w-3.5 h-3.5" />
                AI-Powered Intelligence
              </span>
              <h3 className="text-2xl font-heading font-bold text-dark-olive">
                Transparent Predictions Backed by Operational Records
              </h3>
              <p className="text-sm text-muted-text leading-relaxed">
                Every demand forecast and spoilage risk score surfaces model version metadata,
                key input drivers, and clear distinctions between measured records and model
                estimates—never arbitrary numbers.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-lg bg-light-surface border border-light-border">
                  <p className="font-semibold text-dark-olive">FastAPI ML Microservice</p>
                  <p className="text-muted-text mt-0.5">Scikit-learn & XGBoost pipelines</p>
                </div>
                <div className="p-3 rounded-lg bg-light-surface border border-light-border">
                  <p className="font-semibold text-dark-olive">Data-Grounded Assistant</p>
                  <p className="text-muted-text mt-0.5">Role-aware queries on MongoDB</p>
                </div>
              </div>
            </div>

            <div className="bg-deep-forest text-cream rounded-2xl p-8 space-y-4 shadow-card">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary-olive text-white">
                <MapPin className="w-3.5 h-3.5" />
                Collaborative Logistics
              </span>
              <h3 className="text-2xl font-heading font-bold text-white">
                Shared Vehicles, Higher Utilization, Lower Freight Cost
              </h3>
              <p className="text-sm text-cream/85 leading-relaxed">
                Instead of dispatching half-empty trucks, SmartReach groups farmers along
                compatible corridors with aligned storage needs and freshness deadlines—splitting
                estimated transport expenses transparently by weight.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-lg bg-white/10 border border-white/15">
                  <p className="font-semibold text-soft-yellow">Compatibility Checks</p>
                  <p className="text-cream/80 mt-0.5">Prevents conflicting deadlines & storage</p>
                </div>
                <div className="p-3 rounded-lg bg-white/10 border border-white/15">
                  <p className="font-semibold text-soft-yellow">Interactive Maps</p>
                  <p className="text-cream/80 mt-0.5">OpenStreetMap & Leaflet stop routing</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Impact & CTA */}
        <section className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-sage/25 text-deep-forest text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-primary-olive" />
              <span>Ready for Farmers, Retailers, Transporters & Administrators</span>
            </div>
            <h2 className="text-3xl font-heading font-bold text-dark-olive">
              Make Essential Goods More Affordable, Efficient, and Accessible
            </h2>
            <p className="text-sm sm:text-base text-muted-text max-w-2xl mx-auto">
              Create your role-specific workspace in under a minute or sign in with the seeded
              demonstration accounts to explore live demand forecasts, shared loads, and QR batch
              traceability.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors shadow-subtle"
              >
                Create Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-soft-yellow text-dark-olive border border-[#DFDC7A] hover:bg-soft-yellow/80 transition-colors"
              >
                Sign In to Portal
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
