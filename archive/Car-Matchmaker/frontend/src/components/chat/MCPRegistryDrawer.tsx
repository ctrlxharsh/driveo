import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { X, Server, ShieldCheck, Plus, Terminal, RefreshCw, Lock, KeyRound, Zap } from 'lucide-react';

interface MCPServerInfo {
  id: string;
  name: string;
  brand: string | null;
  command: string;
  tools: string[];
  status: 'CONNECTED' | 'DISCONNECTED';
  requires_auth?: boolean;
  latency_ms: number;
}

interface MCPRegistryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MCPRegistryDrawer: React.FC<MCPRegistryDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, sessionToken, openAuthModal } = useAuth();
  const [servers, setServers] = useState<MCPServerInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [newServerCommand, setNewServerCommand] = useState('');
  const [newAuthKey, setNewAuthKey] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [authenticatingId, setAuthenticatingId] = useState<string | null>(null);

  const fetchServers = async () => {
    setLoading(true);
    try {
      const token = sessionToken || localStorage.getItem('better_auth_token');
      const url = token
        ? `/api/mcp/servers?session_token=${encodeURIComponent(token)}`
        : '/api/mcp/servers';
      
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        setServers(data.servers || []);
      }
    } catch (e) {
      console.error('Failed to load MCP servers:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchServers();
    }
  }, [isOpen, sessionToken]);

  if (!isOpen) return null;

  const connectedCount = servers.filter((s) => s.status === 'CONNECTED').length;

  const handleConnectServer = async (serverId: string) => {
    setAuthenticatingId(serverId);
    try {
      const token = sessionToken || localStorage.getItem('better_auth_token');
      const res = await fetch(`/api/mcp/servers/${serverId}/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ session_token: token })
      });
      if (res.ok) {
        await fetchServers();
      }
    } catch (err) {
      console.error('Failed to connect server:', err);
    } finally {
      setAuthenticatingId(null);
    }
  };

  const handleConnectAll = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/mcp/servers/connect-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        await fetchServers();
      }
    } catch (err) {
      console.error('Failed to connect all servers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnectServer = async (serverId: string) => {
    try {
      const res = await fetch(`/api/mcp/servers/${serverId}/disconnect`, {
        method: 'POST',
      });
      if (res.ok) {
        await fetchServers();
      }
    } catch (err) {
      console.error('Failed to disconnect server:', err);
    }
  };

  const handleAddServer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServerName.trim() || !newServerCommand.trim()) return;

    try {
      const res = await fetch('/api/mcp/servers/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newServerName.trim(),
          command: newServerCommand.trim(),
          auth_key: newAuthKey.trim() || null,
          tools: ['custom_tool_query'],
        }),
      });
      if (res.ok) {
        setNewServerName('');
        setNewServerCommand('');
        setNewAuthKey('');
        setIsAdding(false);
        fetchServers();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                FastMCP Server Registry & Tools
                <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                  connectedCount > 0
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border-amber-200'
                }`}>
                  {connectedCount}/{servers.length} Connected
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Brand-scoped & payment FastMCP endpoints on Dealership
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Global Command Banner */}
        <div className="px-6 py-3 bg-slate-900 text-white border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Run all FastMCP Servers in 1 command:</span>
            </div>
            <div className="font-mono text-[11px] bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-emerald-400 selection:bg-emerald-900">
              python Dealership/run_all_mcp_servers.py
            </div>
          </div>
          <button
            onClick={handleConnectAll}
            className="btn-tactile px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 shadow-md shadow-emerald-600/20 flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Authenticate & Connect All</span>
          </button>
        </div>

        {/* Server List Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
              Active Protocol Endpoints
            </span>
            <button
              onClick={() => setIsAdding(!isAdding)}
              className="btn-tactile inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold hover:bg-blue-100"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom MCP Server</span>
            </button>
          </div>

          {/* Add Custom Form */}
          {isAdding && (
            <form onSubmit={handleAddServer} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-900 font-display">Register New FastMCP Process</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Server Name (e.g. Audi MCP Server)"
                  value={newServerName}
                  onChange={(e) => setNewServerName(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 font-sans focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="text"
                  placeholder="Command (e.g. python3 audi_server.py)"
                  value={newServerCommand}
                  onChange={(e) => setNewServerCommand(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Auth Key / Secret (Optional)"
                  value={newAuthKey}
                  onChange={(e) => setNewAuthKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold shadow-sm"
                >
                  Register Server
                </button>
              </div>
            </form>
          )}

          {/* Server Cards */}
          <div className="space-y-3">
            {servers.map((s) => {
              const isConnected = s.status === 'CONNECTED';
              return (
                <div
                  key={s.id}
                  className={`p-4 rounded-xl border transition-all shadow-xs space-y-2.5 ${
                    isConnected ? 'border-slate-200 bg-white hover:border-slate-300' : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  {/* Top Card Header Row: Title, Badge, Latency & Actions */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className="text-xs font-bold text-slate-900 font-display">{s.name}</span>
                      {isConnected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          CONNECTED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          DISCONNECTED (Auth Required)
                        </span>
                      )}
                      {isConnected && (
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          ~{s.latency_ms}ms ping
                        </span>
                      )}
                    </div>

                    {/* Actions / Status Controls */}
                    <div className="shrink-0 flex items-center gap-2 ml-auto">
                      {isConnected ? (
                        <>
                          <div className="flex items-center gap-1.5 mr-1">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-[11px] font-mono font-semibold text-emerald-700">Live StdIO</span>
                          </div>
                          <button
                            onClick={() => handleDisconnectServer(s.id)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 px-2 py-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            Disconnect
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleConnectServer(s.id)}
                          disabled={authenticatingId === s.id}
                          className="btn-tactile inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{authenticatingId === s.id ? 'Authenticating...' : 'Authenticate & Connect'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Command Path */}
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5 truncate max-w-full">
                    <Terminal className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{s.command}</span>
                  </div>

                  {/* Exposed Tools Pills */}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {s.tools.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        {t}()
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Connected via FastMCP Subprocess / Stdio Protocol</span>
          <button
            onClick={fetchServers}
            className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
};


