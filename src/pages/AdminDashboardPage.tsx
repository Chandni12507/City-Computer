import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Tags,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  Database,
  Loader2,
  ExternalLink,
  Cpu,
  Lock,
  KeyRound,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  auth,
  isVerifiedOwnerEmail,
  logOut,
  signInWithGoogle,
} from '../lib/firebase.ts';
import {
  adminFetchInventoryLogs,
  adminFetchOrders,
  adminFetchPasscodeStatus,
  adminLockSession,
  adminSeedStarterCatalog,
  adminSetupPasscode,
  adminVerifyPasscode,
  fetchTempStatus,
  loginWithTempAccount,
  logoutTempAccount,
  setupFirstTempAccount,
  type PasscodeStatus,
  type TempSessionInfo,
  type TempStatus,
} from '../lib/storeApi.ts';
import {
  activateTempWorkspace,
  deactivateTempWorkspace,
  getTempWorkspaceSnapshot,
} from '../lib/tempAdminStore.ts';
import { useSeo } from '../lib/seo.ts';
import { useRouter } from '../components/RouterContext.tsx';
import { AdminOverview } from '../components/admin/AdminOverview.tsx';
import { AdminOrders } from '../components/admin/AdminOrders.tsx';
import { AdminProducts } from '../components/admin/AdminProducts.tsx';
import { AdminInventory } from '../components/admin/AdminInventory.tsx';
import { AdminTaxonomy } from '../components/admin/AdminTaxonomy.tsx';
import { AdminCustomers } from '../components/admin/AdminCustomers.tsx';
import { AdminSettings } from '../components/admin/AdminSettings.tsx';
import type {
  Brand,
  Category,
  InventoryLog,
  Order,
  Product,
  StoreSettings,
} from '../types/index.ts';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'taxonomy'
  | 'customers'
  | 'settings';

interface AdminDashboardPageProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings;
  isCatalogSeeded: boolean;
  onRefreshCatalog: () => Promise<void>;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'taxonomy', label: 'Categories & Brands', icon: Tags },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminDashboardPage({
  categories,
  brands,
  products,
  settings,
  isCatalogSeeded,
  onRefreshCatalog,
}: AdminDashboardPageProps) {
  const { navigate } = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // In-memory only owner session token (never stored in localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [passcodeStatus, setPasscodeStatus] = useState<PasscodeStatus | null>(null);
  const [checkingPasscode, setCheckingPasscode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeConfirm, setPasscodeConfirm] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [passcodeSubmitting, setPasscodeSubmitting] = useState(false);

  // In-memory only temporary login session (preview workspace — never touches Firestore)
  const [loginMode, setLoginMode] = useState<'temp' | 'google'>('temp');
  const [tempSessionToken, setTempSessionToken] = useState<string | null>(null);
  const [tempSession, setTempSession] = useState<TempSessionInfo | null>(null);
  const [tempStatus, setTempStatus] = useState<TempStatus | null>(null);
  const [tempChecking, setTempChecking] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [tempDisplayName, setTempDisplayName] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [tempConfirm, setTempConfirm] = useState('');
  const [tempExpiryHours, setTempExpiryHours] = useState(24);
  const [tempError, setTempError] = useState<string | null>(null);
  const [tempSubmitting, setTempSubmitting] = useState(false);
  const [tempCatalog, setTempCatalog] = useState<{
    categories: Category[];
    brands: Brand[];
    products: Product[];
    settings: StoreSettings;
  } | null>(null);

  useSeo({
    title: 'Admin Console – City Computer',
    description: 'Private owner management dashboard.',
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && !isVerifiedOwnerEmail(currentUser)) {
        setUser(null);
        setSessionToken(null);
        setPasscodeStatus(null);
        setOrders([]);
        setInventoryLogs([]);
        setAuthError(
          'This Google account is not authorized to access the admin console.'
        );
        setAuthReady(true);
        void logOut();
        return;
      }

      if (!currentUser) {
        setSessionToken(null);
        setPasscodeStatus(null);
        setOrders([]);
        setInventoryLogs([]);
      }

      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const authorized = isVerifiedOwnerEmail(user);
  const isTempActive = Boolean(tempSessionToken && tempSession);
  const unlocked = isTempActive || (authorized && Boolean(sessionToken));

  useEffect(() => {
    if (user || tempSessionToken || loginMode !== 'temp') return;
    let cancelled = false;
    setTempChecking(true);
    setTempError(null);
    fetchTempStatus()
      .then((status) => {
        if (!cancelled) setTempStatus(status);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTempError(
            err instanceof Error ? err.message : 'Could not check temporary login status.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setTempChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, tempSessionToken, loginMode]);

  useEffect(() => {
    if (!authorized || sessionToken) return;
    let cancelled = false;
    setCheckingPasscode(true);
    setPasscodeError(null);
    adminFetchPasscodeStatus()
      .then((status) => {
        if (!cancelled) {
          setPasscodeStatus(status);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setPasscodeError(
            err instanceof Error
              ? err.message
              : 'Could not verify owner passcode status.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingPasscode(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authorized, sessionToken]);

  const refreshAdminData = useCallback(async () => {
    if (!unlocked) return;
    if (isTempActive) {
      const snap = getTempWorkspaceSnapshot();
      setOrders(snap.orders);
      setInventoryLogs(snap.inventoryLogs);
      setTempCatalog({
        categories: snap.categories,
        brands: snap.brands,
        products: snap.products,
        settings: snap.settings || settings,
      });
      return;
    }
    setLoadingData(true);
    try {
      const [ordList, invLogs] = await Promise.all([
        adminFetchOrders(),
        adminFetchInventoryLogs(),
      ]);
      setOrders(ordList);
      setInventoryLogs(invLogs);
      await onRefreshCatalog();
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoadingData(false);
    }
  }, [unlocked, isTempActive, onRefreshCatalog, settings]);

  useEffect(() => {
    if (unlocked) {
      void refreshAdminData();
    }
  }, [unlocked, refreshAdminData]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Sign-in was cancelled or blocked. Please allow popups and try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasscodeSetup = async (e: FormEvent) => {
    e.preventDefault();
    setPasscodeError(null);
    const trimmed = passcodeInput.trim();
    if (trimmed.length < 6) {
      setPasscodeError('Passcode must be at least 6 characters.');
      return;
    }
    if (trimmed !== passcodeConfirm.trim()) {
      setPasscodeError('Passcodes do not match.');
      return;
    }
    setPasscodeSubmitting(true);
    try {
      const token = await adminSetupPasscode(trimmed);
      setSessionToken(token);
      setPasscodeInput('');
      setPasscodeConfirm('');
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : 'Failed to configure owner passcode.'
      );
    } finally {
      setPasscodeSubmitting(false);
    }
  };

  const handlePasscodeVerify = async (e: FormEvent) => {
    e.preventDefault();
    setPasscodeError(null);
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setPasscodeError('Enter your owner passcode.');
      return;
    }
    setPasscodeSubmitting(true);
    try {
      const token = await adminVerifyPasscode(trimmed);
      setSessionToken(token);
      setPasscodeInput('');
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : 'Incorrect owner passcode.'
      );
    } finally {
      setPasscodeSubmitting(false);
    }
  };

  const handleLockConsole = async () => {
    const token = sessionToken;
    setSessionToken(null);
    setPasscodeInput('');
    setPasscodeConfirm('');
    setPasscodeError(null);
    if (token) {
      await adminLockSession(token);
    }
  };

  const handleTempSetup = async (e: FormEvent) => {
    e.preventDefault();
    setTempError(null);
    const uname = tempUsername.trim();
    if (uname.length < 3) {
      setTempError('Username must be at least 3 characters.');
      return;
    }
    if (tempPassword.length < 6) {
      setTempError('Password must be at least 6 characters.');
      return;
    }
    if (tempPassword !== tempConfirm) {
      setTempError('Passwords do not match.');
      return;
    }
    setTempSubmitting(true);
    try {
      const result = await setupFirstTempAccount({
        username: uname,
        displayName: tempDisplayName.trim() || uname,
        password: tempPassword,
        expiryHours: tempExpiryHours,
      });
      activateTempWorkspace({
        actor: result.session.username,
        categories,
        brands,
        products,
        settings,
      });
      const snap = getTempWorkspaceSnapshot();
      setTempCatalog({
        categories: snap.categories,
        brands: snap.brands,
        products: snap.products,
        settings: snap.settings || settings,
      });
      setTempSessionToken(result.tempSessionToken);
      setTempSession(result.session);
      setTempPassword('');
      setTempConfirm('');
      setOrders([]);
      setInventoryLogs([]);
    } catch (err) {
      setTempError(
        err instanceof Error ? err.message : 'Could not create temporary login.'
      );
    } finally {
      setTempSubmitting(false);
    }
  };

  const handleTempLogin = async (e: FormEvent) => {
    e.preventDefault();
    setTempError(null);
    if (!tempUsername.trim() || !tempPassword) {
      setTempError('Enter both username and password.');
      return;
    }
    setTempSubmitting(true);
    try {
      const result = await loginWithTempAccount({
        username: tempUsername.trim(),
        password: tempPassword,
      });
      activateTempWorkspace({
        actor: result.session.username,
        categories,
        brands,
        products,
        settings,
      });
      const snap = getTempWorkspaceSnapshot();
      setTempCatalog({
        categories: snap.categories,
        brands: snap.brands,
        products: snap.products,
        settings: snap.settings || settings,
      });
      setTempSessionToken(result.tempSessionToken);
      setTempSession(result.session);
      setTempPassword('');
      setOrders([]);
      setInventoryLogs([]);
    } catch (err) {
      setTempError(
        err instanceof Error ? err.message : 'Invalid temporary username or password.'
      );
    } finally {
      setTempSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const token = sessionToken;
    const tToken = tempSessionToken;
    setSessionToken(null);
    setPasscodeStatus(null);
    setPasscodeInput('');
    setPasscodeConfirm('');
    setPasscodeError(null);
    setTempSessionToken(null);
    setTempSession(null);
    setTempCatalog(null);
    setTempPassword('');
    setTempConfirm('');
    setTempError(null);
    setOrders([]);
    setInventoryLogs([]);
    deactivateTempWorkspace();
    if (token) {
      await adminLockSession(token);
    }
    if (tToken) {
      await logoutTempAccount(tToken);
    }
    if (user) {
      await logOut();
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await adminSeedStarterCatalog();
      await refreshAdminData();
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-obsidian text-[#b8b4aa]">
        <Loader2 className="w-6 h-6 animate-spin text-signal" />
      </div>
    );
  }

  if (!user && !isTempActive) {
    const needsTempSetup = Boolean(tempStatus?.needsSetup);
    return (
      <div className="min-h-screen bg-obsidian flex items-center justify-center px-4 py-10">
        <div className="max-w-md w-full bg-surface p-8 sm:p-9 border border-obsidian-rule">
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-rule">
            <span className="w-9 h-9 bg-obsidian text-white flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold text-ink leading-tight tracking-tight">
                {settings.storeName}
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted mt-0.5">
                Owner Administration
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 border border-rule bg-stone p-0.5 mb-6">
            <button
              type="button"
              onClick={() => {
                setLoginMode('temp');
                setAuthError(null);
              }}
              className={`h-9 text-xs font-semibold transition-colors ${
                loginMode === 'temp'
                  ? 'bg-obsidian text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Temporary Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('google');
                setTempError(null);
              }}
              className={`h-9 text-xs font-semibold transition-colors ${
                loginMode === 'google'
                  ? 'bg-obsidian text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Owner Google
            </button>
          </div>

          {loginMode === 'temp' ? (
            tempChecking && !tempStatus ? (
              <div className="py-10 flex flex-col items-center gap-3 text-ink-muted text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-signal" />
                Checking temporary login status...
              </div>
            ) : needsTempSetup ? (
              <form onSubmit={handleTempSetup} className="space-y-4">
                <p className="text-xs text-ink-muted leading-relaxed">
                  Create your first temporary login to access the admin workspace immediately. Changes in temporary logins stay in a local preview workspace and do not affect live customer orders.
                </p>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Username
                  </label>
                  <input
                    value={tempUsername}
                    onChange={(e) => setTempUsername(e.target.value)}
                    placeholder="e.g. admin_temp"
                    autoComplete="username"
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm font-mono focus:outline-none focus:border-ink"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                      Display Name
                    </label>
                    <input
                      value={tempDisplayName}
                      onChange={(e) => setTempDisplayName(e.target.value)}
                      placeholder="e.g. Store Owner"
                      className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                      Expires After
                    </label>
                    <select
                      value={tempExpiryHours}
                      onChange={(e) => setTempExpiryHours(Number(e.target.value))}
                      className="w-full h-10 px-2.5 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                    >
                      <option value={1}>1 hour</option>
                      <option value={6}>6 hours</option>
                      <option value={24}>24 hours</option>
                      <option value={72}>72 hours</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={tempConfirm}
                    onChange={(e) => setTempConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                  />
                </div>

                {tempError && (
                  <div className="p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                    {tempError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={tempSubmitting}
                  className="w-full h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {tempSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserCheck className="w-4 h-4" />
                  )}
                  Create Temporary Login &amp; Enter
                </button>
              </form>
            ) : (
              <form onSubmit={handleTempLogin} className="space-y-4">
                <p className="text-xs text-ink-muted leading-relaxed">
                  Sign in with your temporary username and password. Temporary sessions open an isolated preview workspace and never expose live customer data.
                </p>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Username
                  </label>
                  <input
                    value={tempUsername}
                    onChange={(e) => setTempUsername(e.target.value)}
                    placeholder="Enter username"
                    autoComplete="username"
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm font-mono focus:outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                  />
                </div>

                {tempError && (
                  <div className="p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                    {tempError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={tempSubmitting}
                  className="w-full h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {tempSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserCheck className="w-4 h-4" />
                  )}
                  Sign in with Temporary Login
                </button>
              </form>
            )
          ) : (
            <div>
              <p className="text-sm text-ink-muted mb-5 leading-relaxed">
                Sign in with the verified store owner Google account for live database and customer order access. Public registration is disabled.
              </p>

              {authError && (
                <div className="mb-4 p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="w-full h-11 bg-obsidian hover:bg-signal text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                Sign in with Owner Google Account
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full mt-6 pt-4 border-t border-rule font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-ink transition-colors"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!isTempActive && !authorized) {
    return (
      <div className="min-h-screen bg-obsidian flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-surface border border-obsidian-rule p-8 text-center">
          <h1 className="font-display text-xl font-bold text-signal mb-2">
            Access Denied
          </h1>
          <p className="text-sm text-ink-muted mb-6">
            This account is not authorized to access the admin console.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="h-10 px-5 bg-obsidian hover:bg-signal text-white text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="h-10 px-5 border border-rule text-xs font-semibold uppercase tracking-wider text-ink hover:bg-stone transition-colors"
            >
              Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isTempActive && !sessionToken) {
    const needsSetup = Boolean(passcodeStatus?.needsSetup);
    return (
      <div className="min-h-screen bg-obsidian flex items-center justify-center px-4 py-10">
        <div className="max-w-md w-full bg-surface p-8 sm:p-9 border border-obsidian-rule">
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-rule">
            <span className="w-9 h-9 bg-obsidian text-white flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold text-ink leading-tight">
                {needsSetup ? 'Set Owner Passcode' : 'Owner Verification'}
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted mt-0.5">
                Step 2 of 2 · {settings.storeName}
              </p>
            </div>
          </div>

          {checkingPasscode && !passcodeStatus ? (
            <div className="py-10 flex flex-col items-center gap-3 text-ink-muted text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-signal" />
              Checking security status...
            </div>
          ) : needsSetup ? (
            <form onSubmit={handlePasscodeSetup} className="space-y-4">
              <p className="text-xs text-ink-muted leading-relaxed">
                Create a temporary owner passcode (at least 6 characters) to lock this console. For permanent persistence across restarts, set <span className="font-mono font-semibold text-ink">ADMIN_PASSCODE</span> in Settings &rarr; Secrets (it overrides this passcode).
              </p>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  New Owner Passcode
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  Confirm Passcode
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passcodeConfirm}
                  onChange={(e) => setPasscodeConfirm(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>

              {passcodeError && (
                <div className="p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                  {passcodeError}
                </div>
              )}

              <button
                type="submit"
                disabled={passcodeSubmitting}
                className="w-full h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {passcodeSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                Set Passcode &amp; Unlock
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasscodeVerify} className="space-y-4">
              <p className="text-xs text-ink-muted leading-relaxed">
                Google account verified (<span className="font-mono text-ink">{user?.email}</span>). Enter the owner passcode to unlock the dashboard.
              </p>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  Owner Passcode
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter owner passcode"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>

              {passcodeError && (
                <div className="p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                  {passcodeError}
                </div>
              )}

              <button
                type="submit"
                disabled={passcodeSubmitting}
                className="w-full h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {passcodeSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                Unlock Admin Console
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-rule flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-signal hover:text-signal-hover font-semibold"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-ink-muted hover:text-ink"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeCategories = isTempActive && tempCatalog ? tempCatalog.categories : categories;
  const activeBrands = isTempActive && tempCatalog ? tempCatalog.brands : brands;
  const activeProducts = isTempActive && tempCatalog ? tempCatalog.products : products;
  const activeSettings = isTempActive && tempCatalog ? tempCatalog.settings : settings;
  const activeUserLabel = isTempActive
    ? `${tempSession?.displayName || tempSession?.username} (${tempSession?.role === 'temp-owner' ? 'Temp Owner' : 'Temp Staff'})`
    : user?.email || '';
  const canManageTempLogins =
    Boolean(authorized && sessionToken) ||
    Boolean(isTempActive && tempSession?.role === 'temp-owner');

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 bg-obsidian text-[#b8b4aa] shrink-0 border-r border-obsidian-rule">
        <div className="h-16 px-5 border-b border-obsidian-rule flex items-center gap-3">
          <span className="w-8 h-8 bg-signal text-white flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate tracking-tight">
              {activeSettings.storeName}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#838077]">
              {isTempActive ? 'Temp Workspace' : 'Owner Console'}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-signal text-white'
                    : 'text-[#b8b4aa] hover:bg-obsidian-soft hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-obsidian-rule space-y-1">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-[#b8b4aa] hover:text-white hover:bg-obsidian-soft transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Storefront
          </a>
          {!isTempActive && (
            <button
              type="button"
              onClick={() => void handleLockConsole()}
              className="w-full flex items-center gap-2.5 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-amber-300 hover:bg-obsidian-soft transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock Console
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-[#e2806d] hover:text-white hover:bg-obsidian-soft transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-surface border-b border-rule px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 md:hidden overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${
                  activeTab === item.id ? 'bg-obsidian text-white' : 'text-ink-muted'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subtle">
            <span>Admin</span>
            <span>/</span>
            <span className="font-semibold text-ink">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!isTempActive && !isCatalogSeeded && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedCatalog}
                className="h-9 px-3.5 bg-obsidian hover:bg-signal text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                Initialize Catalog in DB
              </button>
            )}
            <span className="hidden sm:inline font-mono text-[11px] text-ink-muted">
              {activeUserLabel}
            </span>
            {!isTempActive ? (
              <button
                type="button"
                onClick={() => void handleLockConsole()}
                title="Lock Console"
                className="md:hidden h-8 px-2.5 border border-rule text-ink text-xs font-semibold inline-flex items-center gap-1"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="md:hidden h-8 px-2.5 border border-signal/40 text-signal text-xs font-semibold inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                Out
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isTempActive && (
            <div className="mb-6 p-4 bg-stone border border-rule text-xs text-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="inline-flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-signal shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold">Temporary login active</strong> (<span className="font-mono">{tempSession?.username}</span>). Edits stay in this temporary preview workspace and do not affect the live database or customer orders. Manage expiring logins in <strong>Settings</strong>, or sign in with the Owner Google account for live access.
                </span>
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="h-8 px-3.5 bg-obsidian hover:bg-signal text-white font-mono text-[10px] uppercase tracking-wider font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Exit Temp Session
              </button>
            </div>
          )}

          {!isTempActive && !isCatalogSeeded && (
            <div className="mb-6 p-4 bg-stone border border-rule text-xs text-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                The storefront is currently displaying the bundled starter catalog. Click{' '}
                <strong>Initialize Catalog in DB</strong> to save the 15 categories, 13 brands, 15 products, and Jaipur store settings into Firestore for live editing and atomic stock tracking.
              </span>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedCatalog}
                className="h-8 px-4 bg-signal hover:bg-signal-hover text-white font-mono text-[10px] uppercase tracking-wider font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {seeding ? 'Saving...' : 'Initialize Now'}
              </button>
            </div>
          )}

          {loadingData && orders.length === 0 ? (
            <div className="py-20 flex justify-center text-ink-subtle">
              <Loader2 className="w-6 h-6 animate-spin text-signal" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverview
                  orders={orders}
                  products={activeProducts}
                  settings={activeSettings}
                  onOpenOrder={(ord) => {
                    setSelectedOrder(ord);
                    setActiveTab('orders');
                  }}
                  onJumpInventory={() => setActiveTab('inventory')}
                />
              )}
              {activeTab === 'orders' && (
                <AdminOrders
                  orders={orders}
                  initialSelectedOrder={selectedOrder}
                  onRefresh={refreshAdminData}
                />
              )}
              {activeTab === 'products' && (
                <AdminProducts
                  products={activeProducts}
                  categories={activeCategories}
                  brands={activeBrands}
                  onRefresh={refreshAdminData}
                />
              )}
              {activeTab === 'inventory' && (
                <AdminInventory
                  products={activeProducts}
                  logs={inventoryLogs}
                  settings={activeSettings}
                  onRefresh={refreshAdminData}
                />
              )}
              {activeTab === 'taxonomy' && (
                <AdminTaxonomy
                  categories={activeCategories}
                  brands={activeBrands}
                  onRefresh={refreshAdminData}
                />
              )}
              {activeTab === 'customers' && <AdminCustomers orders={orders} />}
              {activeTab === 'settings' && (
                <AdminSettings
                  settings={activeSettings}
                  sessionToken={sessionToken}
                  tempSessionToken={tempSessionToken}
                  canManageTempLogins={canManageTempLogins}
                  onRefresh={refreshAdminData}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
