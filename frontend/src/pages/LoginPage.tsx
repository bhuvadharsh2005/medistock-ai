import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/MaterialIcon';
import { apiClient } from '../services/api';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('elena.vance@medistock.ai');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiClient.login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleDevDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await apiClient.devLogin();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-light-surface-container-lowest/95 backdrop-blur-xl rounded-lg border border-light-outline-variant/60 shadow-xl p-8 flex flex-col gap-6 ms-fade-up">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-md bg-light-primary text-light-on-primary inline-flex items-center justify-center shadow-sm">
            <MaterialIcon name="local_pharmacy" className="text-[24px]" />
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">MediStock AI</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Healthcare Supply Chain Command Center
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Work Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena.vance@medistock.ai"
              className="px-3.5 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="px-3.5 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-DEFAULT bg-light-error-container text-light-on-error-container text-body-sm flex items-center gap-2"
            >
              <MaterialIcon name="error" className="text-[18px] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg ms-btn"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="pt-4 border-t border-light-outline-variant/40 flex flex-col gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleDevDemoLogin}
              className="w-full py-2 rounded-full border border-light-outline-variant bg-light-surface-container/60 text-label-md text-light-on-surface ms-btn"
            >
              Quick Demo Sign-In (Development Only)
            </button>
            <p className="text-body-sm text-light-on-surface-variant text-center">
              Demo accounts: <code className="font-mono">elena.vance@medistock.ai</code> (approver),{' '}
              <code className="font-mono">marcus.chen@medistock.ai</code> (operator),{' '}
              <code className="font-mono">priya.patel@medistock.ai</code> (viewer)
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
