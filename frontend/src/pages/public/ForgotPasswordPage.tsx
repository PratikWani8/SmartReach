import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { api } from '../../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.data?.resetTokenPreview) {
        setResetToken(res.data.data.resetTokenPreview);
      }
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to request password reset.');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/reset-password', { token: resetToken, newPassword });
      setMessage(res.data.message);
      setStep('done');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Reset failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-light-border p-8 shadow-card space-y-5">
          <h1 className="text-2xl font-heading font-bold text-dark-olive">Password Recovery</h1>
          {message && (
            <div className="p-3 rounded-lg bg-soft-yellow/60 border border-[#DFDC7A] text-xs text-dark-olive">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-[#F8E2DF] border border-[#E7B7B0] text-xs text-[#7A271A]">
              {error}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">
                  Registered Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-light-border bg-light-surface"
                  placeholder="you@example.com"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
              >
                Generate Reset Token
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">Reset Token</label>
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-light-border bg-light-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dark-olive mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-light-border bg-light-surface"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white hover:bg-deep-forest"
              >
                Update Password
              </button>
            </form>
          )}

          {step === 'done' && (
            <Link
              to="/login"
              className="block w-full text-center py-2.5 rounded-lg text-sm font-semibold bg-primary-olive text-white"
            >
              Return to Sign In
            </Link>
          )}
        </div>
      </main>
    </div>
  );
};
