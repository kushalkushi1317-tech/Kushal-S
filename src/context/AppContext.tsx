import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MANGALORE_DEFAULT_CENTER } from '../shared/geo';
import { LanguageCode, translate, translateTextToKannada } from '../shared/i18n';
import type { CartItemExpanded, Profile, Seller } from '../shared/types';
import { apiFetch, setAuthToken, subscribeRealtimeEvents, type SseEventMessage } from '../lib/api';
import { applyDomLanguage, disconnectDomLanguageObserver } from '../lib/domTranslator';

export interface UserLocation {
  lat: number;
  lng: number;
  areaName: string;
  source: 'default' | 'area_select' | 'browser_gps';
}

export interface ToastNotice {
  id: string;
  tone: 'info' | 'success' | 'error';
  message: string;
}

interface AppContextValue {
  profile: Profile | null;
  seller: Seller | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<Profile>;
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: 'buyer' | 'seller' | 'rider';
    businessName?: string;
    area?: string;
    address?: string;
    fishermanDetails?: string;
  }) => Promise<Profile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  location: UserLocation;
  setLocation: (loc: UserLocation) => void;
  detectBrowserLocation: () => Promise<void>;
  cartItems: CartItemExpanded[];
  refreshCart: () => Promise<void>;
  realtimeTick: number;
  lastRealtimeEvent: { type: string; payload?: Record<string, unknown>; timestamp: string } | null;
  subscribeRealtimeListener: (listener: (msg: SseEventMessage) => void) => () => void;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [seller, setSeller] = useState<Seller | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      return window.localStorage.getItem('fishpick_lang') === 'kn' ? 'kn' : 'en';
    } catch {
      return 'en';
    }
  });
  const languageRef = useRef<LanguageCode>(language);
  languageRef.current = language;

  const setLanguage = useCallback((nextLang: LanguageCode) => {
    setLanguageState(nextLang);
    try {
      window.localStorage.setItem('fishpick_lang', nextLang);
    } catch {
      // ignore storage quota/privacy restrictions
    }
  }, []);
  const [location, setLocation] = useState<UserLocation>({
    lat: MANGALORE_DEFAULT_CENTER.lat,
    lng: MANGALORE_DEFAULT_CENTER.lng,
    areaName: 'Kadri, Mangalore',
    source: 'default',
  });
  const [cartItems, setCartItems] = useState<CartItemExpanded[]>([]);
  const [realtimeTick, setRealtimeTick] = useState(0);
  const [lastRealtimeEvent, setLastRealtimeEvent] = useState<{
    type: string;
    payload?: Record<string, unknown>;
    timestamp: string;
  } | null>(null);
  const realtimeListenersRef = useRef<Set<(msg: SseEventMessage) => void>>(new Set());
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const subscribeRealtimeListener = useCallback((listener: (msg: SseEventMessage) => void) => {
    realtimeListenersRef.current.add(listener);
    return () => {
      realtimeListenersRef.current.delete(listener);
    };
  }, []);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const localizedMessage =
      languageRef.current === 'kn' ? translateTextToKannada(message) : message;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message: localizedMessage }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<{ items: CartItemExpanded[] }>('/api/cart');
      setCartItems(data.items);
    } catch {
      setCartItems([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await apiFetch<{ profile: Profile | null; seller: Seller | null }>('/api/auth/me');
      setProfile(data.profile);
      setSeller(data.seller);
    } catch {
      // session expired or unauthenticated
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<Profile> => {
      setAuthLoading(true);
      try {
        const res = await apiFetch<{ token: string; profile: Profile; seller: Seller | null }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          },
        );
        setAuthToken(res.token);
        setProfile(res.profile);
        setSeller(res.seller);
        await refreshCart();
        notify(`Signed in as ${res.profile.fullName} (${res.profile.role})`, 'success');
        return res.profile;
      } finally {
        setAuthLoading(false);
      }
    },
    [notify, refreshCart],
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      role: 'buyer' | 'seller' | 'rider';
      businessName?: string;
      area?: string;
      address?: string;
      fishermanDetails?: string;
    }): Promise<Profile> => {
      setAuthLoading(true);
      try {
        const res = await apiFetch<{ token: string; profile: Profile; seller: Seller | null }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
        );
        setAuthToken(res.token);
        setProfile(res.profile);
        setSeller(res.seller);
        await refreshCart();
        notify(`Welcome to FISHPICK, ${res.profile.fullName}!`, 'success');
        return res.profile;
      } finally {
        setAuthLoading(false);
      }
    },
    [notify, refreshCart],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setProfile(null);
    setSeller(null);
    setCartItems([]);
    notify('Signed out of FISHPICK.', 'info');
  }, [notify]);

  const detectBrowserLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      notify('Geolocation is unavailable in this browser. Pick your Mangalore area instead.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          areaName: `My GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
          source: 'browser_gps',
        });
        notify('Updated distance calculations using your current location.', 'success');
      },
      () => {
        notify('Location permission denied. Using Kadri, Mangalore as default.', 'info');
      },
      { timeout: 6000 },
    );
  }, [notify]);

  // Restore server HttpOnly session on mount (no client localStorage token)
  useEffect(() => {
    apiFetch<{ profile: Profile | null; seller: Seller | null }>('/api/auth/me')
      .then((data) => {
        if (!data.profile) return;
        setProfile(data.profile);
        setSeller(data.seller);
        return refreshCart();
      })
      .catch(() => {
        // guest visitor
      });
  }, [refreshCart]);

  // Global authenticated SSE real-time subscription — reconnects cleanly whenever signed-in user/seller changes
  useEffect(() => {
    const unsub = subscribeRealtimeEvents({
      onEvent: (ev) => {
        if (ev.type === 'connected') return;
        setLastRealtimeEvent({ type: ev.type, payload: ev.payload, timestamp: ev.timestamp });
        setRealtimeTick((n) => n + 1);
        for (const fn of realtimeListenersRef.current) {
          try {
            fn(ev);
          } catch {
            // isolate listener errors
          }
        }
      },
      onReconnect: () => {
        // Resync all views after network drop
        setRealtimeTick((n) => n + 1);
      },
    });
    return unsub;
  }, [profile?.id, seller?.id]);

  // Synchronize full-page DOM translation & <html lang> whenever language changes
  useEffect(() => {
    applyDomLanguage(language);
    return () => {
      disconnectDomLanguageObserver();
    };
  }, [language]);

  const t = useCallback((key: string) => translate(language, key), [language]);

  return (
    <AppContext.Provider
      value={{
        profile,
        seller,
        authLoading,
        login,
        register,
        logout,
        refreshProfile,
        language,
        setLanguage,
        t,
        location,
        setLocation,
        detectBrowserLocation,
        cartItems,
        refreshCart,
        realtimeTick,
        lastRealtimeEvent,
        subscribeRealtimeListener,
        notify,
      }}
    >
      {children}

      {/* Floating toast notification stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
          role="status"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
                toast.tone === 'error'
                  ? 'bg-[#2a0f14] text-rose-100 border-rose-500/40'
                  : toast.tone === 'success'
                    ? 'bg-[#072629] text-teal-100 border-teal-400/40'
                    : 'bg-[#081d33] text-slate-100 border-sky-300/30'
              }`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
