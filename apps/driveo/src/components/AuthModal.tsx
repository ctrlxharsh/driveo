import React, { useState, useEffect } from 'react';
import { X, UserCheck, LogOut, Check } from 'lucide-react';
import { setStoredUser, fetchRegisteredAccounts, loginOrRegisterUser, UserAccount } from '../lib/auth';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: UserAccount | null;
  onClose: () => void;
  onUserChange: (user: UserAccount | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onUserChange
}) => {
  const [name, setName] = useState('Sarah Chen');
  const [email, setEmail] = useState('harsh.awasthik@gmail.com');
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchRegisteredAccounts().then((list) => setAccounts(list));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectAccount = async (acc: UserAccount) => {
    setIsSubmitting(true);
    const user = await loginOrRegisterUser(acc.name, acc.email);
    setStoredUser(user);
    onUserChange(user);
    setIsSubmitting(false);
    onClose();
    // Refresh page as requested when user changes
    window.location.reload();
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const user = await loginOrRegisterUser(name, email);
    setStoredUser(user);
    onUserChange(user);
    setIsSubmitting(false);
    onClose();
    // Refresh page as requested when user changes
    window.location.reload();
  };

  const handleSignOut = () => {
    setStoredUser(null);
    onUserChange(null);
    onClose();
    // Refresh page as requested when user changes
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 relative shadow-2xl">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
            <UserCheck className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">Unified SQLite Authentication</span>
            <h3 className="text-base font-bold text-slate-900 font-['Outfit']">Better-Auth Single Sign-On</h3>
          </div>
        </div>

        {/* Registered Accounts List */}
        <div className="mb-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Shared Dealership Database Accounts
          </label>
          <div className="space-y-2">
            {accounts.map((acc) => {
              const isSelected = currentUser?.email === acc.email;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectAccount(acc)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 border-blue-500 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-blue-600/10 border border-blue-200 flex items-center justify-center text-blue-600 font-bold text-xs">
                      {acc.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                        <span>{acc.name}</span>
                        {acc.role === 'dealer' && (
                          <span className="px-1.5 py-0.2 text-[9px] bg-amber-100 text-amber-800 border border-amber-300 rounded font-bold">
                            Dealer
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-500">{acc.email}</p>
                    </div>
                  </div>
                  {isSelected ? (
                    <Check className="w-4 h-4 text-blue-600" />
                  ) : (
                    <span className="text-[11px] font-semibold text-blue-600">Switch</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Manual Input Form */}
        <div className="pt-3 border-t border-slate-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Or Sign In / Register Custom Email
          </label>
          <form onSubmit={handleCustomSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-md shadow-blue-500/20 btn-tactile cursor-pointer"
            >
              {isSubmitting ? 'Authenticating...' : 'Sign In with Custom Email'}
            </button>
          </form>
        </div>

        {currentUser && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={handleSignOut}
              className="w-full py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold flex items-center justify-center space-x-2 transition btn-tactile cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out Current Account ({currentUser.name})</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
