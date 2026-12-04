import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading data...' }) => (
  <div className="flex flex-col items-center justify-center py-14 px-4 bg-white rounded-xl border border-light-border">
    <Loader2 className="w-7 h-7 text-primary-olive animate-spin mb-3" />
    <p className="text-sm text-muted-text font-medium">{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message?: string; onRetry?: () => void }> = ({
  message = 'Unable to load records right now.',
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 bg-white rounded-xl border border-[#E7B7B0]">
    <AlertCircle className="w-7 h-7 text-[#8C3325] mb-3" />
    <p className="text-sm font-medium text-dark-olive text-center max-w-md">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-primary-olive text-white hover:bg-deep-forest transition-colors"
      >
        Try Again
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-14 px-6 bg-cream/50 rounded-xl border border-dashed border-secondary-sage text-center">
    <div className="w-11 h-11 rounded-full bg-light-surface border border-light-border flex items-center justify-center text-primary-olive mb-3">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="text-base font-heading font-semibold text-dark-olive">{title}</h3>
    <p className="text-sm text-muted-text mt-1 max-w-md">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
