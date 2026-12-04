import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, UserPlus } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';

const registerSchema = z.object({
  role: z.enum(['farmer', 'retailer', 'transporter']),
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email required'),
  phone: z.string().min(7, 'Phone number is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  // Farmer fields
  farmName: z.string().optional(),
  farmLocation: z.string().optional(),
  farmSizeAcres: z.string().optional(),
  address: z.string().optional(),
  // Retailer fields
  businessName: z.string().optional(),
  businessLocation: z.string().optional(),
  businessType: z.string().optional(),
  // Transporter fields
  companyName: z.string().optional(),
  vehicleType: z.string().optional(),
  vehicleCapacityKg: z.string().optional(),
  operatingLocations: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get('role') as 'farmer' | 'retailer' | 'transporter') || 'farmer';
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: ['farmer', 'retailer', 'transporter'].includes(initialRole) ? initialRole : 'farmer',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      const payload: Record<string, any> = {
        role: values.role,
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      };
      if (values.role === 'farmer') {
        payload.profile = {
          farmName: values.farmName || `${values.name} Farm`,
          farmLocation: values.farmLocation || 'Nashik, Maharashtra',
          farmSizeAcres: values.farmSizeAcres ? Number(values.farmSizeAcres) : undefined,
          address: values.address || values.farmLocation || 'Central Corridor',
        };
      } else if (values.role === 'retailer') {
        payload.profile = {
          businessName: values.businessName || `${values.name} Market`,
          businessLocation: values.businessLocation || 'Mumbai, Maharashtra',
          businessType: values.businessType || 'Retailer',
        };
      } else if (values.role === 'transporter') {
        payload.profile = {
          companyName: values.companyName || values.name,
          vehicleType: values.vehicleType || 'Refrigerated Van',
          vehicleCapacityKg: Number(values.vehicleCapacityKg || 2000),
          operatingLocations: (values.operatingLocations || 'Nashik, Pune, Mumbai')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        };
      }

      const res = await api.post('/auth/register', payload);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      navigate(`/dashboard/${user.role}`);
    } catch (err: any) {
      setServerError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl bg-white rounded-2xl border border-light-border p-8 shadow-card space-y-6">
          <div>
            <h1 className="text-2xl font-heading font-bold text-dark-olive">
              Create Your SmartReach Account
            </h1>
            <p className="text-sm text-muted-text mt-1">
              Select your stakeholder role to configure your logistics portal.
            </p>
          </div>

          {serverError && (
            <div className="p-3 rounded-lg bg-[#F8E2DF] border border-[#E7B7B0] text-xs font-medium text-[#7A271A]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-dark-olive mb-1.5">Select Role</label>
              <div className="grid grid-cols-3 gap-2">
                {(['farmer', 'retailer', 'transporter'] as const).map((r) => (
                  <label
                    key={r}
                    className={`cursor-pointer text-center px-3 py-2.5 rounded-lg border text-xs font-semibold capitalize transition-colors ${
                      selectedRole === r
                        ? 'bg-primary-olive text-white border-primary-olive'
                        : 'bg-light-surface text-dark-olive border-light-border hover:bg-soft-yellow/40'
                    }`}
                  >
                    <input type="radio" value={r} {...register('role')} className="sr-only" />
                    {r}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Full Name</label>
                <input
                  {...register('name')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                  placeholder="Aarav Patel"
                />
                {errors.name && <p className="text-xs text-[#8C3325] mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Phone</label>
                <input
                  {...register('phone')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                  placeholder="+91 98765 43210"
                />
                {errors.phone && <p className="text-xs text-[#8C3325] mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Email</label>
                <input
                  type="email"
                  {...register('email')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                  placeholder="name@domain.com"
                />
                {errors.email && <p className="text-xs text-[#8C3325] mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Password</label>
                <input
                  type="password"
                  {...register('password')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface"
                  placeholder="Min. 8 characters"
                />
                {errors.password && (
                  <p className="text-xs text-[#8C3325] mt-1">{errors.password.message}</p>
                )}
              </div>
            </div>

            {/* Role-Specific Fields */}
            {selectedRole === 'farmer' && (
              <div className="p-4 rounded-xl bg-light-surface border border-light-border space-y-3">
                <p className="text-xs font-semibold text-deep-forest uppercase tracking-wider">
                  Farmer Details
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    {...register('farmName')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Farm Name (e.g., GreenValley Farms)"
                  />
                  <input
                    {...register('farmLocation')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Farm Location (City, State)"
                  />
                  <input
                    {...register('farmSizeAcres')}
                    type="number"
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Farm Size in Acres (optional)"
                  />
                  <input
                    {...register('address')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Pickup Address"
                  />
                </div>
              </div>
            )}

            {selectedRole === 'retailer' && (
              <div className="p-4 rounded-xl bg-light-surface border border-light-border space-y-3">
                <p className="text-xs font-semibold text-deep-forest uppercase tracking-wider">
                  Retailer / Buyer Details
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    {...register('businessName')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Business Name"
                  />
                  <input
                    {...register('businessLocation')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Business City"
                  />
                  <select
                    {...register('businessType')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                  >
                    <option value="Retailer">Retailer</option>
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Supermarket">Supermarket</option>
                    <option value="Distributor">Distributor</option>
                  </select>
                </div>
              </div>
            )}

            {selectedRole === 'transporter' && (
              <div className="p-4 rounded-xl bg-light-surface border border-light-border space-y-3">
                <p className="text-xs font-semibold text-deep-forest uppercase tracking-wider">
                  Transporter & Fleet Details
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    {...register('companyName')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Company or Driver Name"
                  />
                  <input
                    {...register('vehicleType')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Vehicle Type (e.g., Refrigerated Truck)"
                  />
                  <input
                    {...register('vehicleCapacityKg')}
                    type="number"
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Capacity (kg)"
                  />
                  <input
                    {...register('operatingLocations')}
                    className="px-3 py-2 text-sm rounded-lg border border-light-border bg-white"
                    placeholder="Operating Cities (comma separated)"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>Register Account</span>
            </button>
          </form>

          <p className="text-xs text-center text-muted-text">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-primary-olive hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};
