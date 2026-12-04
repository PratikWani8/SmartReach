import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo';

export const PublicFooter: React.FC = () => {
  return (
    <footer className="bg-deep-forest text-cream border-t border-primary-olive/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2.5 bg-cream px-3 py-1.5 rounded-lg">
              <BrandLogo size="sm" />
            </div>
            <p className="text-sm text-cream/85 max-w-md leading-relaxed">
              SmartReach – Intelligent Logistics. Making essential goods more affordable, efficient,
              and accessible through freshness-aware routing, demand intelligence, and collaborative
              transportation.
            </p>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-soft-yellow mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-cream/80">
              <li>
                <Link to="/about" className="hover:text-soft-yellow transition-colors">
                  About SmartReach
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-soft-yellow transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-soft-yellow transition-colors">
                  AI & Optimization Features
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-soft-yellow transition-colors">
                  Contact & Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-soft-yellow mb-3">
              Stakeholders
            </h4>
            <ul className="space-y-2 text-sm text-cream/80">
              <li>
                <Link to="/register?role=farmer" className="hover:text-soft-yellow transition-colors">
                  Farmers & Producers
                </Link>
              </li>
              <li>
                <Link to="/register?role=retailer" className="hover:text-soft-yellow transition-colors">
                  Retailers & Wholesalers
                </Link>
              </li>
              <li>
                <Link to="/register?role=transporter" className="hover:text-soft-yellow transition-colors">
                  Fleet & Transporters
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-soft-yellow transition-colors">
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-cream/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream/70">
          <p>© {new Date().getFullYear()} SmartReach – Intelligent Logistics. All rights reserved.</p>
          <p>Freshness-aware supply chain software • Built with OpenStreetMap & OR-Tools</p>
        </div>
      </div>
    </footer>
  );
};
