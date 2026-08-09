import React, { useState } from 'react';
import {
  Plus,
  MessageSquare,
  Trash2,
  Edit2,
  Check,
  X,
  Bot,
  Sparkles,
  ChevronLeft,
  Calendar,
  Cpu,
  Settings,
  CreditCard,
  ShieldCheck,
  User
} from 'lucide-react';
import { CopilotChatThread } from '../../lib/copilotThreads';
import { ApiKeyVault, VERIFIED_MODELS } from '../../lib/keystore';
import { PaymentVault } from '../../lib/paymentVault';

interface CopilotChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  threads: CopilotChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onDeleteThread: (threadId: string) => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
  // Vaults & Settings
  vault: ApiKeyVault;
  paymentVault: PaymentVault;
  user: any;
  onOpenSettings: () => void;
  onOpenPaymentVault: () => void;
  onOpenAuth: () => void;
  onSelectModel: (provider: any, model: string) => void;
}

export const CopilotChatSidebar: React.FC<CopilotChatSidebarProps> = ({
  isOpen,
  onClose,
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onRenameThread,
  vault,
  paymentVault,
  user,
  onOpenSettings,
  onOpenPaymentVault,
  onOpenAuth,
  onSelectModel
}) => {
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [editTitleInput, setEditTitleInput] = useState('');

  if (!isOpen) return null;

  const handleStartRename = (thread: CopilotChatThread, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingThreadId(thread.id);
    setEditTitleInput(thread.title);
  };

  const handleSaveRename = (threadId: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (editTitleInput.trim()) {
      onRenameThread(threadId, editTitleInput.trim());
    }
    setEditingThreadId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingThreadId(null);
  };

  const handleDelete = (threadId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this conversation thread?')) {
      onDeleteThread(threadId);
    }
  };

  const filteredModels = VERIFIED_MODELS.filter((m) => m.provider === vault.selectedProvider);
  const activeModel = VERIFIED_MODELS.find((m) => m.id === vault.selectedModel) || {
    name: vault.selectedModel,
    provider: vault.selectedProvider
  };

  const isAutoPayActive = paymentVault.autoPayEnabled && paymentVault.userConfirmationAgreed;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden transition-opacity"
      />

      {/* Sidebar Panel */}
      <aside className="fixed inset-y-0 left-0 z-50 md:static md:h-full w-72 md:w-80 shrink-0 bg-white text-slate-800 flex flex-col border-r border-slate-200/90 shadow-xl md:shadow-none font-sans overflow-hidden select-none transition-all duration-300">
      
      {/* Sidebar Header */}
      <div className="p-3.5 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/80 shrink-0">
        <div className="flex items-center space-x-2.5">
          <img
            src="/driveo-logo.png"
            alt="Driveo Logo"
            className="h-7 w-auto object-contain rounded-lg"
          />
          <div>
            <div className="flex items-center space-x-1.5">
              <h2 className="font-extrabold text-sm text-slate-900 font-['Outfit'] tracking-tight">Copilot Threads</h2>
              <span className="text-[9px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.2 rounded-full">
                v1.6
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Persistent Search History</p>
          </div>
        </div>
        
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          title="Minimize Sidebar"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* New Chat Action */}
      <div className="p-3 shrink-0">
        <button
          onClick={onNewThread}
          className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer btn-tactile"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat Thread</span>
        </button>
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1.5 custom-scrollbar">
        <div className="flex items-center space-x-1.5 px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          <Calendar className="w-3 h-3" />
          <span>Chat History ({threads.length})</span>
        </div>

        {threads.length === 0 ? (
          <div className="text-center py-8 px-4 text-slate-400 text-xs">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30 text-slate-400" />
            <p className="font-medium text-slate-600">No previous chats yet.</p>
            <p className="text-[11px] text-slate-400 mt-1">Start a vehicle search to save threads here!</p>
          </div>
        ) : (
          threads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            const isEditing = editingThreadId === thread.id;

            return (
              <div
                key={thread.id}
                onClick={() => onSelectThread(thread.id)}
                className={`group relative flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-blue-50/90 text-blue-900 border-blue-200 shadow-2xs font-semibold ring-1 ring-blue-400/30'
                    : 'bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900 shadow-2xs'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />

                  {isEditing ? (
                    <form onSubmit={(e) => handleSaveRename(thread.id, e)} className="flex items-center space-x-1 flex-1">
                      <input
                        type="text"
                        value={editTitleInput}
                        onChange={(e) => setEditTitleInput(e.target.value)}
                        autoFocus
                        className="w-full bg-white text-slate-900 text-xs px-2 py-1 rounded border border-blue-500 focus:outline-none shadow-inner"
                      />
                      <button type="submit" className="p-1 text-emerald-600 hover:bg-emerald-50 rounded">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={handleCancelRename} className="p-1 text-slate-400 hover:bg-slate-100 rounded">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs leading-snug font-medium">{thread.title}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {new Date(thread.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                        {new Date(thread.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                {!isEditing && (
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <button
                      onClick={(e) => handleStartRename(thread, e)}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                      title="Rename thread"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(thread.id, e)}
                      className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete thread"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Moved Settings & Vault Controls Section */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/80 space-y-2 shrink-0">
        <div className="px-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Configuration & Vaults
        </div>

        {/* LLM Provider & Model Selector */}
        <div className="bg-white border border-slate-200 rounded-xl p-2 shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center space-x-1 text-slate-600 font-medium text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Model:</span>
            </span>
            <select
              value={vault.selectedModel}
              onChange={(e) => onSelectModel(vault.selectedProvider, e.target.value)}
              className="bg-slate-100 text-slate-800 text-[11px] rounded-lg px-2 py-0.5 font-semibold focus:outline-none cursor-pointer max-w-[130px] truncate"
            >
              {filteredModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-all cursor-pointer"
          >
            <span className="flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-600" />
              <span className="truncate max-w-[140px] text-[11px]">{vault.selectedProvider.toUpperCase()} API Keys</span>
            </span>
            <Settings className="w-3.5 h-3.5 opacity-60" />
          </button>
        </div>

        {/* Payment Vault Button */}
        <button
          onClick={onOpenPaymentVault}
          className={`w-full flex items-center justify-between text-xs font-semibold p-2 rounded-xl border transition-all shadow-2xs btn-tactile cursor-pointer ${
            isAutoPayActive
              ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'
              : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            <CreditCard className={`w-4 h-4 ${isAutoPayActive ? 'text-emerald-600' : 'text-slate-500'}`} />
            <span className="text-[11px]">Payment Vault</span>
          </div>
          {isAutoPayActive ? (
            <span className="flex items-center gap-1 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono">
              <ShieldCheck className="w-2.5 h-2.5" />
              Auto-Pay
            </span>
          ) : (
            <span className="text-[9px] text-slate-400 font-mono">Manual</span>
          )}
        </button>

        {/* User Account / Auth Button */}
        <button
          onClick={onOpenAuth}
          className="w-full flex items-center justify-between text-xs font-semibold p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition-all shadow-2xs btn-tactile cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            {user?.image ? (
              <img src={user.image} alt={user.name} className="w-4 h-4 rounded-full object-cover ring-1 ring-blue-500" />
            ) : (
              <User className="w-4 h-4 text-blue-600" />
            )}
            <span className="text-[11px] truncate max-w-[140px]">{user?.name || 'Sign In Account'}</span>
          </div>
          <span className="text-[9px] text-slate-400 font-mono">Account</span>
        </button>

      </div>

      {/* Footer info */}
      <div className="p-2.5 border-t border-slate-200/80 bg-slate-100/60 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
        <span className="flex items-center gap-1 font-medium">
          <Bot className="w-3.5 h-3.5 text-blue-600" />
          CopilotKit Persistent Engine
        </span>
        <span className="font-mono text-[9px] bg-slate-200/80 text-slate-700 px-1.5 py-0.2 rounded-full font-bold">Memory Active</span>
      </div>

    </aside>
  </>
  );
};
