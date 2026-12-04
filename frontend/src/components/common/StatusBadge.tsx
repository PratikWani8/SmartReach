import React from 'react';

type BadgeTone = 'primary' | 'secondary' | 'accent' | 'neutral' | 'danger';

const toneMap: Record<string, BadgeTone> = {
  available: 'secondary',
  Fresh: 'secondary',
  confirmed: 'secondary',
  Confirmed: 'secondary',
  Delivered: 'secondary',
  delivered: 'secondary',
  active: 'secondary',
  completed: 'secondary',
  Moderate: 'accent',
  low_stock: 'accent',
  pending: 'accent',
  Pending: 'accent',
  Assigned: 'primary',
  'Picked Up': 'primary',
  'In Transit': 'primary',
  in_transit: 'primary',
  'Arriving Soon': 'accent',
  'High Risk': 'danger',
  Critical: 'danger',
  expired: 'danger',
  out_of_stock: 'danger',
  rejected: 'danger',
  cancelled: 'danger',
  Cancelled: 'danger',
  suspended: 'danger',
};

const toneStyles: Record<BadgeTone, string> = {
  primary: 'bg-primary-olive/15 text-deep-forest border-primary-olive/30',
  secondary: 'bg-secondary-sage/25 text-deep-forest border-secondary-sage/50',
  accent: 'bg-soft-yellow text-dark-olive border-[#D8D56E]',
  neutral: 'bg-light-surface text-muted-text border-light-border',
  danger: 'bg-[#F8E2DF] text-[#7A271A] border-[#E7B7B0]',
};

interface StatusBadgeProps {
  status: string;
  tone?: BadgeTone;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, tone, className = '' }) => {
  const resolved = tone || toneMap[status] || 'neutral';
  const label = status.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border capitalize ${toneStyles[resolved]} ${className}`}
    >
      {label}
    </span>
  );
};
