import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { X, User, ArrowRight, Lock, CheckCircle2, KeyRound } from 'lucide-react';

interface AuthModalProps {
  forced?: boolean; // When true, modal cannot be dismissed without signing in
}

export const AuthModal: React.FC<AuthModalProps> = ({ forced = false }) => {
  const { isAuthModalOpen, closeAuthModal, login, register, demoLogin, user } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('harsh.awasthik@gmail.com');
  const [password, setPassword] = useState('buyer123');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If forced and user is not authenticated, keep open
  const show = isAuthModalOpen || (forced && !user);
  if (!show) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (tab === 'login') {
        const targetEmail = email.trim();
        if (!targetEmail) {
          setError('Please enter a valid email address.');
          setIsSubmitting(false);
          return;
        }
        const ok = await login(targetEmail, password.trim());
        if (!ok) {
          setError('Authentication failed. Check your email and password (default buyer password: buyer123).');
        } else {
          closeAuthModal();
        }
      } else {
        const ok = await register(name.trim(), email.trim(), password.trim(), 'user');
        if (!ok) {
          setError('Could not create account with this email.');
        } else {
          closeAuthModal();
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickBuyerDemo = async () => {
    setEmail('harsh.awasthik@gmail.com');
    setPassword('buyer123');
    setError(null);
    setIsSubmitting(true);
    try {
      const ok = await demoLogin('user');
      if (ok) {
        closeAuthModal();
      } else {
        setError('Demo authentication failed.');
      }
    } catch (err: any) {
      setError(err.message || 'Demo authentication error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 border border-slate-200 text-left shadow-2xl overflow-hidden">
        
        {/* Top Accent Gradient */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />

        {/* Close Button */}
        {(!forced || user) && (
          <button
            onClick={closeAuthModal}
            className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5 mt-1">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-md shadow-blue-500/20 flex items-center justify-center text-white shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight font-display">
                Buyer Security Gateway
              </h3>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Better-Auth Protected
              </span>
            </div>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Sign in to unlock FastMCP vehicle purchasing & payment processing
            </p>
          </div>
        </div>

        {/* Tabs: Sign In vs Sign Up */}
        <div className="flex rounded-xl bg-slate-100 p-1 mb-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`w-1/2 py-2 rounded-lg transition-colors font-bold ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`w-1/2 py-2 rounded-lg transition-colors font-bold ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Sarah Chen"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
            <input
              type="email"
              required
              placeholder="harsh.awasthik@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white font-mono transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1 flex items-center justify-between">
              <span>Password</span>
              <span className="text-[10px] text-slate-400 font-mono font-normal">Default: buyer123</span>
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="Enter password (e.g. buyer123)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white font-mono transition-all"
              />
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-blue-500/20 cursor-pointer"
          >
            {isSubmitting ? (
              'Authenticating Session...'
            ) : (
              <>
                <span>{tab === 'login' ? 'Sign In as Buyer' : 'Create Buyer Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Pre-fill Options */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold">Quick Demo Account:</span>
          <button
            type="button"
            onClick={handleQuickBuyerDemo}
            disabled={isSubmitting}
            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-mono font-semibold transition-colors flex items-center gap-1.5"
          >
            <User className="w-3.5 h-3.5 text-blue-600" />
            <span>Buyer Demo (buyer123)</span>
          </button>
        </div>

        {/* Footer Security Badge */}
        <div className="mt-3 text-center text-[10px] text-slate-400 font-mono flex items-center justify-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          <span>Session encrypted & verified via Better-Auth Token</span>
        </div>
      </div>
    </div>
  );
};
