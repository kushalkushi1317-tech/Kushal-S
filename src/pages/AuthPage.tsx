import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Anchor, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { MANGALORE_AREAS } from '../shared/geo';
import type { UserRole } from '../shared/types';

interface DemoAccountInfo {
  email: string;
  role: UserRole;
  fullName: string;
  label: string;
}

export function AuthPage() {
  const { login, register, profile, authLoading, notify } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountInfo[]>([]);
  const [demoPassword, setDemoPassword] = useState('fishpick123');

  const [email, setEmail] = useState('buyer@fishpick.in');
  const [password, setPassword] = useState('fishpick123');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'buyer' | 'seller' | 'rider'>('buyer');
  const [regBusiness, setRegBusiness] = useState('');
  const [regArea, setRegArea] = useState('Bunder Harbour');
  const [regAddress, setRegAddress] = useState('');
  const [regDetails, setRegDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ accounts: DemoAccountInfo[]; demoPassword: string }>('/api/auth/demo-accounts')
      .then((res) => {
        setDemoAccounts(res.accounts);
        setDemoPassword(res.demoPassword);
      })
      .catch(() => {});
  }, []);

  const redirectByRole = (role: UserRole) => {
    if (role === 'seller') navigate('/seller');
    else if (role === 'rider') navigate('/rider');
    else if (role === 'admin') navigate('/admin');
    else navigate('/marketplace');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const p = await login(email, password);
      redirectByRole(p.role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleQuickDemoLogin = async (acct: DemoAccountInfo) => {
    setErrorMsg(null);
    try {
      const p = await login(acct.email, demoPassword);
      redirectByRole(p.role);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Demo login failed.', 'error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const p = await register({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        role: regRole,
        businessName: regRole === 'seller' ? regBusiness : undefined,
        area: regArea,
        address: regAddress,
        fishermanDetails: regDetails,
      });
      redirectByRole(p.role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Auth Form */}
      <div className="lg:col-span-7 glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#0D9488] text-[#04111f] flex items-center justify-center">
            <Anchor className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              {tab === 'login' ? 'Sign In to FISHPICK' : 'Create Your FISHPICK Account'}
            </h1>
            <p className="text-xs text-slate-400">
              Role-based access for Mangalore Customers, Fishermen, Riders & Admins
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#04111f]/80 border border-sky-200/12">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              tab === 'login' ? 'bg-[#0D9488] text-[#04111f]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              tab === 'register' ? 'bg-[#0D9488] text-[#04111f]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-400/35 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] font-bold text-sm transition-colors cursor-pointer"
            >
              {authLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(['buyer', 'seller', 'rider'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegRole(r)}
                  className={`py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wide cursor-pointer ${
                    regRole === r
                      ? 'bg-[#0D9488] border-[#0D9488] text-[#04111f]'
                      : 'bg-[#04111f]/70 border-sky-200/15 text-slate-300'
                  }`}
                >
                  {r === 'seller' ? 'Fisherman' : r}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Kavya Shenoy"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Password (6+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
            </div>

            {regRole === 'seller' && (
              <div className="space-y-3 p-4 rounded-xl bg-[#04111f]/60 border border-sky-200/15">
                <div className="text-xs font-bold text-teal-300">Fisherman / Boat Details</div>
                <input
                  type="text"
                  required
                  value={regBusiness}
                  onChange={(e) => setRegBusiness(e.target.value)}
                  placeholder="Boat or Stall Name (e.g. Bunder Fresh Catch)"
                  className="w-full px-3 py-2 rounded-lg bg-[#04111f] border border-sky-200/15 text-white text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={regArea}
                    onChange={(e) => setRegArea(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#04111f] border border-sky-200/15 text-white text-sm"
                  >
                    {MANGALORE_AREAS.map((a) => (
                      <option key={a.name} value={a.name} className="bg-[#061a2e]">
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="Landing Jetty / Stall Address"
                    className="px-3 py-2 rounded-lg bg-[#04111f] border border-sky-200/15 text-white text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={regDetails}
                  onChange={(e) => setRegDetails(e.target.value)}
                  placeholder="Boat registration, fishing zone, morning landing time..."
                  className="w-full px-3 py-2 rounded-lg bg-[#04111f] border border-sky-200/15 text-white text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] font-bold text-sm cursor-pointer"
            >
              {authLoading ? 'Creating Account...' : `Register as ${regRole === 'seller' ? 'Fisherman' : regRole}`}
            </button>
          </form>
        )}
      </div>

      {/* Right: One-Click Demo Role Switcher */}
      <aside className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300">
            <ShieldCheck className="w-4 h-4" /> Seeded Mangalore Demo Accounts
          </div>
          <h2 className="font-display text-xl font-bold text-white">One-Click Role Testing</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Test the full end-to-end marketplace across Customer, Verified Fisherman, Rider, and Admin workflows. Default demo password:{' '}
            <code className="font-mono-tabular text-teal-300">{demoPassword}</code>.
          </p>
        </div>

        <div className="space-y-2.5">
          {demoAccounts.map((acct) => (
            <button
              key={acct.email}
              type="button"
              disabled={authLoading}
              onClick={() => handleQuickDemoLogin(acct)}
              data-testid={`demo-login-${acct.email.split('@')[0]}`}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                profile?.email === acct.email
                  ? 'bg-teal-500/20 border-teal-400 text-white'
                  : 'bg-[#04111f]/65 hover:bg-white/10 border-sky-200/12 text-white'
              }`}
            >
              <div>
                <div className="font-semibold text-sm flex items-center gap-2">
                  <span>{acct.fullName}</span>
                  <span className="text-[10px] uppercase tracking-wider text-teal-300 font-bold">
                    {acct.role}
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-0.5">{acct.label}</div>
                <div className="font-mono-tabular text-[11px] text-slate-400 mt-0.5">{acct.email}</div>
              </div>
              <UserCheck className="w-4 h-4 text-teal-300 shrink-0" />
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
