import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/MaterialIcon';
import { apiClient } from '../services/api';

// Public demo credentials for judges. This is intentionally NOT a secret.
// Rotate DEMO_USER_PASSWORD (or disable the seeded accounts) for real use.
const DEMO_PASSWORD = 'medistock-demo';
const DEMO_ACCOUNTS = [
  { email: 'elena.vance@medistock.ai', role: 'Approver', hint: 'full access + approvals' },
  { email: 'marcus.chen@medistock.ai', role: 'Operator', hint: 'can create / edit inventory' },
  { email: 'priya.patel@medistock.ai', role: 'Viewer', hint: 'read-only' },
  { email: 'admin@medistock.ai', role: 'Admin', hint: 'all permissions' },
] as const;
const DEMO_EMAIL = DEMO_ACCOUNTS[0].email;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      await apiClient.login(loginEmail.trim(), loginPassword);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signIn(email, password);
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await signIn(DEMO_EMAIL, DEMO_PASSWORD);
  };

  const fillAccount = (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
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
              placeholder={DEMO_EMAIL}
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

        <button
          type="button"
          disabled={loading}
          onClick={handleDemoLogin}
          className="w-full py-2.5 rounded-full border border-light-primary/40 bg-light-primary/10 text-label-lg text-light-primary font-label ms-btn"
        >
          <span className="inline-flex items-center gap-2">
            <MaterialIcon name="bolt" className="text-[18px]" />
            {loading ? 'Signing in...' : 'One-Click Demo Sign-In'}
          </span>
        </button>

        <div className="pt-4 border-t border-light-outline-variant/40 flex flex-col gap-2">
          <p className="font-label text-label-md text-light-on-surface flex items-center gap-1.5">
            <MaterialIcon name="groups" className="text-[18px]" />
            Demo accounts for judges
          </p>
          <p className="text-body-sm text-light-on-surface-variant">
            Password for every account: <code className="font-mono">medistock-demo</code>
          </p>
          <div className="flex flex-col gap-1">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                type="button"
                key={account.email}
                onClick={() => fillAccount(account.email)}
                title={account.hint}
                className="flex items-center justify-between gap-2 text-left px-2 py-1.5 rounded-DEFAULT hover:bg-light-surface-container/70 transition-colors"
              >
                <code className="font-mono text-body-sm text-light-on-surface truncate">{account.email}</code>
                <span className="shrink-0 text-label-sm font-label text-light-primary">{account.role}</span>
              </button>
            ))}
          </div>
          <p className="text-body-sm text-light-on-surface-variant">
            Click an account to fill the form, then press Sign In.
          </p>
        </div>
      </div>
    </div>
  );
};
