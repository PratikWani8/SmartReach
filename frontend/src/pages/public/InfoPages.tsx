import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  CheckCircle2,
  Leaf,
  Mail,
  MapPin,
  Phone,
  QrCode,
  Route,
  ThermometerSnowflake,
  Users,
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';

export const AboutPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-cream">
    <PublicNavbar />
    <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="bg-white rounded-2xl border border-light-border p-8 shadow-subtle space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-soft-yellow text-dark-olive">
          <Leaf className="w-3.5 h-3.5 text-primary-olive" />
          About SmartReach
        </span>
        <h1 className="text-3xl font-heading font-bold text-dark-olive">
          Making Essential Goods More Affordable, Efficient, and Accessible
        </h1>
        <p className="text-sm sm:text-base text-muted-text leading-relaxed">
          SmartReach – Intelligent Logistics is an agricultural and perishable-goods supply chain
          platform engineered to bridge small and mid-sized farms, wholesale buyers, retailers,
          transporters, and logistics administrators. By uniting ML demand forecasting, software
          spoilage risk modeling, OR-Tools route optimization, and shared freight pooling,
          SmartReach cuts post-harvest waste and lowers per-kilogram transport costs.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            title: 'Zero Hardware Lock-In',
            body: 'Farmers and carriers need only a browser. Freshness risk models use harvest metadata, storage conditions, crop biology, and transit duration.',
          },
          {
            title: 'Transparent Economics',
            body: 'Market matching ranks destinations by net revenue—subtracting estimated transport expense from forecasted wholesale selling value.',
          },
          {
            title: 'Auditability & Traceability',
            body: 'Every produce batch receives a non-guessable public QR traceability record connecting farm origin to buyer confirmation.',
          },
        ].map((card) => (
          <div key={card.title} className="bg-white rounded-xl border border-light-border p-6 shadow-subtle">
            <h3 className="font-heading font-bold text-base text-dark-olive">{card.title}</h3>
            <p className="mt-2 text-sm text-muted-text leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-cream">
    <PublicNavbar />
    <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary-olive">Platform Workflow</p>
        <h1 className="text-3xl font-heading font-bold text-dark-olive">How SmartReach Works</h1>
        <p className="text-sm text-muted-text">
          From harvest entry to verified retail delivery in four coordinated stages.
        </p>
      </div>

      <div className="space-y-4">
        {[
          {
            step: '1. Harvest & Inventory Logging',
            detail:
              'Farmers record produce quantities, harvest dates, storage condition, and expected shelf life. MongoDB transactions keep available and reserved stock strictly consistent.',
          },
          {
            step: '2. AI Demand & Spoilage Intelligence',
            detail:
              'Express validates and forwards requests to the isolated FastAPI ML service to forecast market-wise demand, score spoilage risk, and rank the highest-margin markets.',
          },
          {
            step: '3. Collaborative Load Pooling & Route Optimization',
            detail:
              'Farmers join compatible shared loads along common corridors. Transporters accept assignments and run OR-Tools CVRPTW optimization over OpenStreetMap coordinates.',
          },
          {
            step: '4. Real-Time Tracking & QR Verification',
            detail:
              'Socket.IO broadcasts live shipment milestones from Picked Up to Delivered. Retailers scan or open the batch QR code to verify origin and delivery.',
          },
        ].map((item) => (
          <div key={item.step} className="bg-white rounded-xl border border-light-border p-6 shadow-subtle flex gap-4">
            <CheckCircle2 className="w-5 h-5 text-primary-olive shrink-0 mt-0.5" />
            <div>
              <h3 className="font-heading font-bold text-base text-dark-olive">{item.step}</h3>
              <p className="mt-1 text-sm text-muted-text leading-relaxed">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-cream">
    <PublicNavbar />
    <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-olive">Capabilities</p>
          <h1 className="text-3xl font-heading font-bold text-dark-olive">SmartReach Feature Suite</h1>
        </div>
        <Link
          to="/register"
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors self-start"
        >
          Start Using Platform
        </Link>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          {
            icon: BrainCircuit,
            name: 'Demand Forecasting',
            text: 'Gradient-boosted & Random Forest pipelines trained on seasonal, weather, and regional demand signals.',
          },
          {
            icon: ThermometerSnowflake,
            name: 'Spoilage Risk Scoring',
            text: 'Software-only shelf-life countdown categorizing batches into Fresh, Moderate, High Risk, or Critical.',
          },
          {
            icon: Route,
            name: 'Freshness-Aware Routing',
            text: 'Google OR-Tools multi-stop optimization balancing capacity, distance, and perishable deadlines.',
          },
          {
            icon: Users,
            name: 'Collaborative Freight',
            text: 'Matches nearby compatible shipments and allocates transport cost proportionally by weight.',
          },
          {
            icon: QrCode,
            name: 'Batch QR Traceability',
            text: 'Non-guessable batch tokens expose harvest, storage, and transit milestones publicly without leaking private info.',
          },
          {
            icon: MapPin,
            name: 'Live Shipment Tracking',
            text: 'Role-gated milestone updates, optional driver browser geolocation, and Leaflet map visualization.',
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.name} className="bg-white rounded-xl border border-light-border p-6 shadow-subtle">
              <Icon className="w-6 h-6 text-primary-olive mb-3" />
              <h3 className="font-heading font-bold text-base text-dark-olive">{f.name}</h3>
              <p className="mt-2 text-sm text-muted-text leading-relaxed">{f.text}</p>
            </div>
          );
        })}
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-14 grid md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-olive">Get in Touch</p>
          <h1 className="text-3xl font-heading font-bold text-dark-olive">Contact SmartReach</h1>
          <p className="text-sm text-muted-text leading-relaxed">
            Reach our supply-chain engineering team for cooperative onboarding, NGO distribution
            partnerships, or carrier fleet integration.
          </p>
          <div className="space-y-3 pt-2 text-sm text-dark-olive">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-primary-olive" />
              <span>support@smartreach-logistics.org</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-primary-olive" />
              <span>+1 (800) 555-0194</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-primary-olive" />
              <span>Agri-Logistics Hub, Central Corridor</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white rounded-2xl border border-light-border p-7 shadow-subtle">
          {submitted ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-primary-olive mx-auto" />
              <h3 className="font-heading font-bold text-lg text-dark-olive">Message Received</h3>
              <p className="text-sm text-muted-text">
                Thank you for reaching out. A logistics coordinator will respond shortly.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-olive text-white"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Full Name</label>
                <input
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
                  placeholder="you@organization.com"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
                  placeholder="Tell us about your farm, retail network, or fleet..."
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest transition-colors"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
};
