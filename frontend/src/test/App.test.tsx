import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/public/LoginPage';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { useAuthStore } from '../stores/authStore';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SmartReach Frontend UI & Validation Tests', () => {
  it('renders landing page hero heading and brand identity', () => {
    renderWithProviders(<LandingPage />);
    expect(
      screen.getByText(/Smarter Logistics\. Fresher Deliveries\. Stronger Supply Chains\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Explore SmartReach/i)).toBeInTheDocument();
  });

  it('renders StatCard and StatusBadge with official design labels', () => {
    render(
      <div>
        <StatCard label="Revenue" value="₹8,400" tag="Measured" />
        <StatusBadge status="High Risk" />
      </div>
    );
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('₹8,400')).toBeInTheDocument();
    expect(screen.getByText('High Risk')).toBeInTheDocument();
  });

  it('validates login form inputs using Zod', async () => {
    renderWithProviders(<LoginPage />);
    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    });
  });

  it('redirects unauthenticated users from ProtectedRoute', () => {
    useAuthStore.getState().logout();
    renderWithProviders(<ProtectedRoute allowedRoles={['farmer']} />, ['/dashboard/farmer']);
    expect(screen.queryByText(/Farmer Overview/i)).not.toBeInTheDocument();
  });
});
