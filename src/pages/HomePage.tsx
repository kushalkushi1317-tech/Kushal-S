import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BadgeCheck,
  Box,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Scissors,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { ListingWithDetails, Rating, Seller } from '../shared/types';
import { ListingCard } from '../components/ListingCard';

gsap.registerPlugin(ScrollTrigger);

const LazyFishStudioViewport = lazy(() => import('../components/FishStudioViewport'));

export function HomePage() {
  const { location, realtimeTick } = useApp();
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive Hero 3D Fish preview state
  const [heroExplosion, setHeroExplosion] = useState(0.45);
  const [heroSliceTrigger, setHeroSliceTrigger] = useState(0);
  const [heroSelectedIds, setHeroSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ listings: ListingWithDetails[] }>('/api/listings'),
      apiFetch<{ sellers: Seller[]; reviews: Rating[] }>('/api/highlights'),
    ])
      .then(([listRes, highRes]) => {
        if (!active) return;
        setListings(listRes.listings ?? []);
        setSellers(highRes.sellers ?? []);
        setRatings(highRes.reviews ?? []);
      })
      .catch(() => {
        // handled gracefully
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [realtimeTick]);

  // GSAP entrance & subtle scroll choreography (transform/opacity only, respects reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.utils.toArray<HTMLElement>('.scroll-section').forEach((section) => {
        gsap.from(section, {
          y: 16,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 99%',
            once: true,
          },
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const heroFish = useMemo(() => {
    return listings.find((l) => l.id === 'listing-kingfish-1') ?? listings.find((l) => l.sizeType === 'big') ?? null;
  }, [listings]);

  const heroPieces = useMemo(() => {
    if (!heroFish) return [];
    return heroFish.pieces
      .filter((p) => p.cutMode === 'curry_cut')
      .sort((a, b) => a.pieceNumber - b.pieceNumber);
  }, [heroFish]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  };

  const toggleHeroPiece = (pieceId: string) => {
    setHeroSelectedIds((prev) =>
      prev.includes(pieceId) ? prev.filter((id) => id !== pieceId) : [pieceId],
    );
  };

  return (
    <div ref={pageRef} className="w-full text-slate-100">
      {/* 1. CINEMATIC HERO SECTION WITH LIVE 3D FISH */}
      <section className="relative border-b border-sky-200/10 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <div className="hero-reveal text-xs font-semibold text-teal-300 tracking-wide flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Mangalore, Karnataka · Bunder Harbour to Kitchen Direct</span>
            </div>

            <h1 className="hero-reveal font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
              Buy Exactly the Fish You Want.
            </h1>

            <p className="hero-reveal text-base sm:text-lg text-slate-300 leading-relaxed">
              Buy a Piece of the Catch – Fresh, Fair and Transparent. Inspect whole coastal catches in interactive 3D, slice cross-sectional steaks, and reserve your exact pieces straight from verified Mangalore fishermen.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="hero-reveal flex flex-wrap items-center gap-3">
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] font-bold text-sm transition-colors whitespace-nowrap"
                data-testid="hero-explore-fish-cta"
              >
                Explore Fish <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/fish/listing-kingfish-1"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-sky-200/15 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                data-testid="hero-3d-picker-cta"
              >
                <Box className="w-4 h-4 text-teal-300" /> Open Full 3D Cutter
              </Link>
            </div>

            {/* Quick Catch Search */}
            <form onSubmit={handleSearch} className="hero-reveal flex gap-2 max-w-md pt-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Surmai, Seer, Tuna, Pomfret, Bangude..."
                  className="w-full pl-10 pr-3 py-3 rounded-xl bg-[#071b30] border border-sky-200/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-teal-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-sky-200/15 text-white font-semibold text-sm cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            <div className="hero-reveal pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>10–14 True 3D Steak Meshes</span>
              <span aria-hidden="true">·</span>
              <span>Cut Only After Order</span>
              <span aria-hidden="true">·</span>
              <span>Live Weighing Proof</span>
            </div>
          </div>

          {/* Right Live Interactive 3D Fish Hero Showcase */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="rounded-2xl border border-sky-200/15 bg-[#051629] overflow-hidden flex flex-col h-full min-h-[390px]">
              {/* Live 3D Canvas Container (zero backdrop-filter over WebGL) */}
              <div className="relative flex-1 min-h-[320px] sm:min-h-[370px] bg-[#041221]">
                {heroFish && heroPieces.length > 0 ? (
                  <Suspense
                    fallback={
                      <div className="w-full h-full flex items-center justify-center bg-[#041221]">
                        <img
                          src="/src/assets/images/fish_kingfish_surmai_1797225829608.jpg"
                          alt="Fresh Mangalore Kingfish Surmai"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-80"
                        />
                      </div>
                    }
                  >
                    <LazyFishStudioViewport
                      species={heroFish.species}
                      pieces={heroPieces}
                      cutMode="curry_cut"
                      selectedPieceIds={heroSelectedIds}
                      currentUserId={null}
                      explosionAmount={heroExplosion}
                      sliceSweepTrigger={heroSliceTrigger}
                      compactHero
                      cameraPreset="hero"
                      cameraTrigger={0}
                      onTogglePiece={toggleHeroPiece}
                    />
                  </Suspense>
                ) : (
                  <img
                    src="/src/assets/images/fish_kingfish_surmai_1797225829608.jpg"
                    alt="Fresh Mangalore Kingfish Surmai"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Clean Solid Bottom Control Strip below WebGL Canvas */}
              <div className="px-4 py-3.5 bg-[#071c33] border-t border-sky-200/12 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-display font-bold text-white">
                    Live 3D Preview · 8 kg Mangalore Kingfish (Anjal)
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    Drag to rotate 360° · Click any horizontal steak to lift it
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHeroExplosion(0.7);
                      setHeroSliceTrigger((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Scissors className="w-3.5 h-3.5 text-teal-300" /> Animate Slice
                  </button>
                  <Link
                    to="/fish/listing-kingfish-1"
                    className="px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-xs font-bold whitespace-nowrap"
                  >
                    Pick & Buy Steaks
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED FRESH CATCHES */}
      <section className="scroll-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-teal-300 tracking-wide">
              Harbour Direct · Calculated from {location.areaName}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Featured Fresh Catches in Mangalore
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-300 hover:text-white"
          >
            View full marketplace <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#071c33]/70 border border-sky-200/10" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.slice(0, 6).map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                userLat={location.lat}
                userLng={location.lng}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. HOW FISHPICK WORKS */}
      <section className="scroll-section border-y border-sky-200/10 bg-[#051526]/70 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-teal-300 tracking-wide">Transparent Harbour-to-Home Flow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              How FishPick Works
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                title: 'Verified Catch Logged',
                desc: 'Mangalore boat owners record scale weight, catch location, and capture live eye, gill, and skin freshness photos.',
              },
              {
                num: '02',
                title: 'Slice & Pick in 3D',
                desc: 'Rotate big fish 360°, animate horizontal cross-section steaks, inspect flesh and bone, and lock exact slices.',
              },
              {
                num: '03',
                title: 'Cut Only After Order',
                desc: 'Your fisherman cuts, cleans, weighs on a digital scale, and uploads packing proof displaying your order code.',
              },
              {
                num: '04',
                title: 'Chilled Delivery & Proof',
                desc: 'Track pickup and delivery across Mangalore, confirm freshness at doorstep, or raise a 30-minute quality claim.',
              },
            ].map((step) => (
              <div key={step.num} className="glass-panel rounded-2xl p-6 space-y-2.5">
                <div className="font-mono-tabular text-sm font-extrabold text-teal-300">{step.num}</div>
                <h3 className="font-display font-bold text-base text-white">{step.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FRESHNESS & QUALITY + FISHERMAN BENEFITS */}
      <section className="scroll-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
            <ShieldCheck className="w-4 h-4" /> Freshness & Quality Transparency
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            Every Catch Graded & Visually Verified
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            No mystery cold-storage trays. Every listing discloses its exact landing timestamp, catch wharf, Grade A/B/C freshness evaluation, and live eye, gill, skin, and belly inspection photos.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Real-time atomic locking prevents two households from claiming the same 3D steak.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Calibrated piece weights reconciled against digital packing scale photos before dispatch.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <span>Honest AI disclosure: clearly labels when rule-based demo grading is active and makes no unsupported food-safety guarantees.</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6 glass-panel rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
              <BadgeCheck className="w-4 h-4" /> Built for Coastal Fishermen
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              Fair Harbour Pricing & Direct Household Demand
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Local boat owners at Bunder, Tannirbhavi, and Hoige Bazaar set their own per-kg rates and private minimum floor prices—splitting high-value 8–12 kg catches across multiple families without middleman auctions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {sellers.slice(0, 2).map((s) => (
                <div key={s.id} className="glass-panel-subtle rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                    <span className="truncate">{s.businessName}</span>
                    <span className="font-mono-tabular text-amber-300 inline-flex items-center gap-0.5 shrink-0">
                      <Star className="w-3 h-3 fill-amber-300 text-amber-300" /> {s.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {s.area} · Boat {s.boatRegistration}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/seller"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-sky-200/15 text-white text-sm font-semibold transition-colors"
            >
              Open Fisherman Dashboard <ArrowRight className="w-4 h-4 text-teal-300" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. CUSTOMER TESTIMONIALS */}
      <section className="scroll-section border-t border-sky-200/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold text-teal-300 tracking-wide">Verified Mangalore Households</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Customer Testimonials
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ratings.slice(0, 4).map((r) => (
              <div key={r.id} className="glass-panel rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-sm text-white">{r.buyerName}</div>
                  <div className="inline-flex items-center gap-1 font-mono-tabular text-xs font-bold text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                    {r.overallScore.toFixed(1)} / 5.0
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">&ldquo;{r.comment}&rdquo;</p>
                <div className="text-xs text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                  <span>Freshness {r.freshnessScore}/5</span>
                  <span>·</span>
                  <span>Weight Accuracy {r.weightAccuracyScore}/5</span>
                  <span>·</span>
                  <span>Packaging {r.packagingScore}/5</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FOOTER WITH CONTACT INFORMATION */}
      <footer className="bg-[#030d18] text-slate-300 border-t border-sky-200/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-2.5">
            <div className="font-display font-extrabold text-white text-lg">FISHPICK</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              &ldquo;Buy a Piece of the Catch – Fresh, Fair and Transparent.&rdquo; Starting in Mangalore and built for coastal Karnataka.
            </p>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">Explore</div>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link to="/marketplace" className="hover:text-teal-300">Fish Marketplace</Link>
              <Link to="/fish/listing-kingfish-1" className="hover:text-teal-300">3D Kingfish Steak Cutter</Link>
              <Link to="/fish/listing-tuna-3" className="hover:text-teal-300">3D Yellowfin Tuna Share</Link>
              <Link to="/cart" className="hover:text-teal-300">Shopping Cart & Checkout</Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">Dashboards</div>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link to="/auth" className="hover:text-teal-300">Sign In / Demo Accounts</Link>
              <Link to="/orders" className="hover:text-teal-300">Customer Dashboard</Link>
              <Link to="/seller" className="hover:text-teal-300">Fisherman Dashboard</Link>
              <Link to="/rider" className="hover:text-teal-300">Delivery Rider Portal</Link>
              <Link to="/admin" className="hover:text-teal-300">Admin Console</Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-white">Mangalore Harbour Contact</div>
            <div className="space-y-1.5 text-xs text-slate-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>Old Port Bunder Wharf Road, Mangalore, Karnataka 575001</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="font-mono-tabular">+91 824 242 8890</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>harbour@fishpick.in</span>
              </p>
            </div>
          </div>
        </div>
        <div className="border-t border-sky-200/8 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} FISHPICK Mangalore · Expanding across Udupi, Kundapura & Karwar
        </div>
      </footer>
    </div>
  );
}
