import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock, KeyRound, Loader2, Trash2, UserPlus } from 'lucide-react';
import {
  createTempAccount,
  deleteTempAccount,
  fetchTempAccounts,
  type TempAccountSummary,
  type TempRole,
} from '../../lib/storeApi.ts';

interface TempLoginsPanelProps {
  sessionToken?: string | null;
  tempSessionToken?: string | null;
}

function formatExpiry(expiresAt: number | null): string {
  if (expiresAt === null) return 'Managed via Secrets';
  const diffMs = expiresAt - Date.now();
  if (diffMs <= 0) return 'Expired';
  const mins = Math.ceil(diffMs / 60_000);
  if (mins < 60) return `Expires in ${mins}m`;
  const hrs = Math.ceil(mins / 60);
  return `Expires in ${hrs}h`;
}

export function TempLoginsPanel({ sessionToken, tempSessionToken }: TempLoginsPanelProps) {
  const [accounts, setAccounts] = useState<TempAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<TempRole>('temp-staff');
  const [expiryHours, setExpiryHours] = useState(24);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchTempAccounts({ sessionToken, tempSessionToken });
      setAccounts(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load temporary logins.');
    } finally {
      setLoading(false);
    }
  }, [sessionToken, tempSessionToken]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setCreating(true);
    try {
      const created = await createTempAccount(
        { sessionToken, tempSessionToken },
        {
          username: username.trim(),
          displayName: displayName.trim() || username.trim(),
          password,
          role,
          expiryHours,
        }
      );
      setAccounts((prev) => [...prev, created]);
      setUsername('');
      setDisplayName('');
      setPassword('');
      setNotice(`Temporary login "${created.username}" created.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create temporary login.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, uname: string) => {
    setError(null);
    setNotice(null);
    try {
      await deleteTempAccount({ sessionToken, tempSessionToken }, id);
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      setNotice(`Temporary login "${uname}" revoked.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove temporary login.');
    }
  };

  return (
    <div className="bg-surface border border-rule p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-ink inline-flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-signal" />
            Temporary Admin Logins
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Create expiring usernames &amp; passwords for testing or temporary staff preview sessions. Temporary logins do not grant access to live Firestore customer orders or database writes.
          </p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. staff_demo"
            className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-xs font-mono focus:outline-none focus:border-ink"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Display Name</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Store Staff"
            className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 6 chars"
            className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as TempRole)}
              className="w-full h-10 px-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
            >
              <option value="temp-staff">Staff</option>
              <option value="temp-owner">Owner</option>
            </select>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Expiry</label>
            <select
              value={expiryHours}
              onChange={(e) => setExpiryHours(Number(e.target.value))}
              className="w-full h-10 px-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
            >
              <option value={1}>1h</option>
              <option value={6}>6h</option>
              <option value={24}>24h</option>
              <option value={72}>72h</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="h-10 px-4 bg-obsidian hover:bg-signal text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
          Add Login
        </button>
      </form>

      {error && <p className="text-xs font-medium text-signal bg-signal-soft border border-signal/30 px-3 py-2">{error}</p>}
      {notice && <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2">{notice}</p>}

      {loading ? (
        <div className="py-6 flex justify-center text-ink-subtle">
          <Loader2 className="w-5 h-5 animate-spin text-signal" />
        </div>
      ) : accounts.length === 0 ? (
        <p className="text-xs text-ink-muted">No active temporary logins.</p>
      ) : (
        <div className="divide-y divide-rule border border-rule">
          {accounts.map((acct) => (
            <div key={acct.id} className="px-4 py-3 flex items-center justify-between gap-3 bg-surface">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold font-mono text-ink">{acct.username}</span>
                  <span className="text-xs text-ink-muted">{acct.displayName}</span>
                  <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 ${
                    acct.role === 'temp-owner' ? 'bg-signal-soft text-signal' : 'bg-stone text-ink-muted'
                  }`}>
                    {acct.role === 'temp-owner' ? 'Owner' : 'Staff'}
                  </span>
                </div>
                <p className="text-[11px] text-ink-subtle inline-flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" />
                  {formatExpiry(acct.expiresAt)}
                </p>
              </div>
              {acct.source === 'temporary' && (
                <button
                  type="button"
                  onClick={() => void handleDelete(acct.id, acct.username)}
                  className="h-8 px-2.5 border border-signal/30 text-signal hover:bg-signal-soft font-mono text-[10px] uppercase tracking-wider font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
