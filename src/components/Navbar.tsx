import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Anchor,
  LogOut,
  Menu,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { profile, logout, language, setLanguage, t, cartItems } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const roleDashboardLink =
    profile?.role === 'seller'
      ? { to: '/seller', label: t('nav.fishermanHub') }
      : profile?.role === 'rider'
        ? { to: '/rider', label: t('nav.rider') }
        : profile?.role === 'admin'
          ? { to: '/admin', label: t('nav.admin') }
          : null;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#04111f]/90 backdrop-blur-md text-white border-b border-sky-200/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Clean single-line Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap focus:outline-none"
          aria-label="FISHPICK Home"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0D9488] flex items-center justify-center text-white">
            <Anchor className="w-4 h-4" />
          </span>
          <span className="font-display font-extrabold tracking-tight text-lg text-white">
            FISHPICK
          </span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          <Link
            to="/marketplace"
            className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
              isActive('/marketplace')
                ? 'border-teal-400 text-white'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            {t('nav.marketplace')}
          </Link>
          <Link
            to="/fish/listing-kingfish-1"
            className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
              isActive('/fish/')
                ? 'border-teal-400 text-white'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            {t('nav.cutting3d')}
          </Link>
          <Link
            to="/orders"
            className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
              isActive('/orders') || isActive('/dashboard')
                ? 'border-teal-400 text-white'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            {t('nav.customerHub')}
          </Link>
          <Link
            to={roleDashboardLink?.to ?? '/seller'}
            className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors ${
              isActive(roleDashboardLink?.to ?? '/seller')
                ? 'border-teal-400 text-teal-300'
                : 'border-transparent text-slate-300 hover:text-teal-300'
            }`}
          >
            {roleDashboardLink?.label ?? t('nav.fishermanHub')}
          </Link>
        </nav>

        {/* Zone 3: Language, Cart & Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'kn' : 'en')}
            data-no-translate="true"
            data-testid="language-toggle-btn"
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 border border-sky-200/15 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            title={language === 'en' ? 'Switch to Kannada' : 'Switch to English'}
          >
            {language === 'en' ? 'ಕನ್ನಡ' : 'EN'}
          </button>

          <Link
            to="/cart"
            className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-white/8 hover:bg-white/15 border border-sky-200/12 text-white transition-colors whitespace-nowrap"
            data-testid="nav-cart-link"
          >
            <ShoppingCart className="w-4 h-4 text-teal-300" />
            <span className="hidden sm:inline">{t('nav.cart')}</span>
            <span className="font-mono-tabular text-xs font-bold text-teal-300">
              {cartItems.length}
            </span>
          </Link>

          {profile ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                to={roleDashboardLink?.to ?? '/orders'}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/15 border border-sky-200/12 text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                <User className="w-4 h-4 text-teal-300" />
                <span className="max-w-[100px] truncate">{profile.fullName.split(' ')[0]}</span>
                <span className="text-[11px] uppercase tracking-wider text-teal-300 font-semibold">
                  {profile.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-sm font-bold transition-colors whitespace-nowrap"
              data-testid="nav-signin-link"
            >
              {t('nav.login')}
            </Link>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#061a2e] border-t border-sky-200/12 px-4 py-4 space-y-1.5">
          <Link
            to="/marketplace"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-white hover:bg-white/10"
          >
            {t('nav.marketplace')}
          </Link>
          <Link
            to="/fish/listing-kingfish-1"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-white hover:bg-white/10"
          >
            {t('nav.cutting3d')}
          </Link>
          <Link
            to="/orders"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-white hover:bg-white/10"
          >
            {t('nav.customerHub')}
          </Link>
          <Link
            to={roleDashboardLink?.to ?? '/seller'}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-teal-300 hover:bg-white/10"
          >
            {roleDashboardLink?.label ?? t('nav.fishermanHub')}
          </Link>
          <div className="pt-2 border-t border-white/10">
            {profile ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div className="text-sm">
                  <div className="font-semibold text-white">{profile.fullName}</div>
                  <div className="text-xs text-teal-300 uppercase">{profile.role}</div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block text-center px-4 py-2.5 rounded-lg bg-[#0D9488] text-[#04111f] text-sm font-bold"
              >
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
