import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  highlight?: boolean;
  tag?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon: Icon,
  highlight = false,
  tag,
}) => {
  return (
    <div
      className={`rounded-xl border p-5 transition-shadow hover:shadow-card ${
        highlight
          ? 'bg-soft-yellow/60 border-[#DFDC7A]'
          : 'bg-white border-light-border shadow-subtle'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-text">{label}</p>
            {tag && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-light-surface border border-light-border text-muted-text">
                {tag}
              </span>
            )}
          </div>
          <p className="mt-2 text-2xl font-heading font-bold text-dark-olive tabular-nums">{value}</p>
          {subtext && <p className="mt-1 text-xs text-muted-text">{subtext}</p>}
        </div>
        {Icon && (
          <div
            className={`p-2.5 rounded-lg border ${
              highlight
                ? 'bg-white/80 border-[#DFDC7A] text-deep-forest'
                : 'bg-light-surface border-light-border text-primary-olive'
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
};
