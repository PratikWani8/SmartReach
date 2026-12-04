import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, LogIn } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const res = await api.post('/auth/login', values);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      navigate(`/dashboard/${user.role}`);
    } catch (err: any) {
      setServerError(err.response?.data?.message || 'Invalid email or password.');
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'SmartReach@2026');
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-light-border p-8 shadow-card space-y-6">
          <div>
            <h1 className="text-2xl font-heading font-bold text-dark-olive">Sign In to SmartReach</h1>
            <p className="text-sm text-muted-text mt-1">
              Access your role-based supply chain dashboard.
            </p>
          </div>

          {serverError && (
            <div className="p-3 rounded-lg bg-[#F8E2DF] border border-[#E7B7B0] text-xs font-medium text-[#7A271A]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1">Email</label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="text-xs text-[#8C3325] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-dark-olive">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary-olive hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                {...register('password')}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="text-xs text-[#8C3325] mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              <span>Sign In</span>
            </button>
          </form>

          <div className="pt-4 border-t border-light-border space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-text">
              Quick Demo Credentials (Seeded DB)
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'Farmer', email: 'farmer@smartreach.org' },
                { label: 'Retailer', email: 'retailer@smartreach.org' },
                { label: 'Transporter', email: 'transporter@smartreach.org' },
                { label: 'Admin', email: 'admin@smartreach.org' },
              ].map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => fillDemo(d.email)}
                  className="px-2.5 py-1.5 rounded-md bg-light-surface hover:bg-soft-yellow/60 border border-light-border text-dark-olive font-medium text-left transition-colors"
                >
                  Use {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-center text-muted-text">
            New to SmartReach?{' '}
            <Link to="/register" className="font-semibold text-primary-olive hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};
