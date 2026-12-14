import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { MANGALORE_AREAS, haversineDistanceKm } from '../shared/geo';
import type { ListingWithDetails } from '../shared/types';
import { ListingCard } from '../components/ListingCard';

export function MarketplacePage() {
  const { location, setLocation, detectBrowserLocation, realtimeTick } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [species, setSpecies] = useState(searchParams.get('species') ?? 'all');
  const [sizeType, setSizeType] = useState(searchParams.get('size') ?? 'all');
  const [grade, setGrade] = useState(searchParams.get('grade') ?? 'all');
  const [cutType, setCutType] = useState('all');
  const [maxPrice, setMaxPrice] = useState(1400);
  const [maxDistanceKm, setMaxDistanceKm] = useState(15);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'distance' | 'price_asc' | 'freshness' | 'rating'>('distance');

  useEffect(() => {
    let active = true;
    apiFetch<{ listings: ListingWithDetails[] }>('/api/listings')
      .then((res) => {
        if (active) setListings(res.listings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [realtimeTick]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const withDist = listings.map((item) => ({
      item,
      distanceKm: haversineDistanceKm(
        location.lat,
        location.lng,
        item.seller.locationLat,
        item.seller.locationLng,
      ),
    }));

    const matched = withDist.filter(({ item, distanceKm }) => {
      if (q) {
        const hay = `${item.fishName} ${item.localName} ${item.species} ${item.seller.businessName} ${item.seller.area} ${item.catchLocation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (species !== 'all' && item.species !== species) return false;
      if (sizeType !== 'all' && item.sizeType !== sizeType) return false;
      if (grade !== 'all' && item.freshnessGrade !== grade) return false;
      if (cutType !== 'all' && !item.supportedCutModes.includes(cutType as 'curry_cut' | 'fry_cut')) {
        return false;
      }
      if (item.currentPricePerKg > maxPrice) return false;
      if (distanceKm > maxDistanceKm) return false;
      if (item.seller.rating < minRating) return false;
      return true;
    });

    matched.sort((a, b) => {
      if (sortBy === 'price_asc') return a.item.currentPricePerKg - b.item.currentPricePerKg;
      if (sortBy === 'rating') return b.item.seller.rating - a.item.seller.rating;
      if (sortBy === 'freshness') {
        return new Date(b.item.catchTime).getTime() - new Date(a.item.catchTime).getTime();
      }
      return a.distanceKm - b.distanceKm;
    });

    return matched;
  }, [listings, query, species, sizeType, grade, cutType, maxPrice, maxDistanceKm, minRating, sortBy, location]);

  const resetFilters = () => {
    setQuery('');
    setSpecies('all');
    setSizeType('all');
    setGrade('all');
    setCutType('all');
    setMaxPrice(1400);
    setMaxDistanceKm(15);
    setMinRating(0);
    setSortBy('distance');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Header & Location Bar */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-teal-300 tracking-wide">
            Mangalore Coastal Catch Marketplace
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Explore Fresh Fish Listings
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Harbour distances calculated live from <strong className="text-white">{location.areaName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-[#04111f]/70 border border-sky-200/15 rounded-xl px-3 py-2">
            <MapPin className="w-4 h-4 text-teal-300 shrink-0" />
            <select
              aria-label="Select Mangalore Area"
              value={location.areaName}
              onChange={(e) => {
                const area = MANGALORE_AREAS.find((a) => `${a.name}, Mangalore` === e.target.value);
                if (area) {
                  setLocation({
                    lat: area.lat,
                    lng: area.lng,
                    areaName: `${area.name}, Mangalore`,
                    source: 'area_select',
                  });
                }
              }}
              className="bg-transparent text-white text-sm font-medium focus:outline-none cursor-pointer"
            >
              {MANGALORE_AREAS.map((area) => (
                <option key={area.name} value={`${area.name}, Mangalore`} className="bg-[#061a2e] text-white">
                  {area.name}, Mangalore
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={detectBrowserLocation}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4" /> Use Browser GPS
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Filter className="w-4 h-4 text-teal-300" /> Search, Filter & Sort
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-teal-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search species, local name, wharf, fisherman..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-teal-400"
            />
          </div>

          <select
            aria-label="Filter by species"
            value={species}
            onChange={(e) => setSpecies(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          >
            <option value="all" className="bg-[#061a2e]">All Species</option>
            <option value="kingfish" className="bg-[#061a2e]">Kingfish (Surmai)</option>
            <option value="seer" className="bg-[#061a2e]">Seer Fish (Vanjaram)</option>
            <option value="tuna" className="bg-[#061a2e]">Yellowfin Tuna</option>
            <option value="rohu" className="bg-[#061a2e]">Coastal Rohu</option>
            <option value="pomfret" className="bg-[#061a2e]">Silver Pomfret</option>
            <option value="mackerel" className="bg-[#061a2e]">Indian Mackerel</option>
            <option value="sardine" className="bg-[#061a2e]">Oil Sardine</option>
            <option value="lady_fish" className="bg-[#061a2e]">Lady Fish (Kane)</option>
            <option value="prawns" className="bg-[#061a2e]">Wild Tiger Prawns</option>
          </select>

          <select
            aria-label="Filter by fish size"
            value={sizeType}
            onChange={(e) => setSizeType(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          >
            <option value="all" className="bg-[#061a2e]">All Sizes</option>
            <option value="big" className="bg-[#061a2e]">Big Fish (3D Cutting)</option>
            <option value="medium" className="bg-[#061a2e]">Medium Fish</option>
            <option value="small" className="bg-[#061a2e]">Small Fish</option>
          </select>

          <select
            aria-label="Filter by freshness grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          >
            <option value="all" className="bg-[#061a2e]">All Freshness Grades</option>
            <option value="A" className="bg-[#061a2e]">Grade A (Peak)</option>
            <option value="B" className="bg-[#061a2e]">Grade B (Fresh)</option>
            <option value="C" className="bg-[#061a2e]">Grade C (Standard)</option>
          </select>

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          >
            <option value="distance" className="bg-[#061a2e]">Nearest First</option>
            <option value="price_asc" className="bg-[#061a2e]">Price: Low to High</option>
            <option value="freshness" className="bg-[#061a2e]">Most Recently Caught</option>
            <option value="rating" className="bg-[#061a2e]">Highest Seller Rating</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-3 border-t border-sky-200/10 text-xs text-slate-300">
          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between font-medium">
              <span>Search Radius</span>
              <strong className="font-mono-tabular text-teal-300">Up to {maxDistanceKm} km</strong>
            </span>
            <input
              type="range"
              min={3}
              max={20}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="fishpick-slider"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between font-medium">
              <span>Max Price / kg</span>
              <strong className="font-mono-tabular text-teal-300">₹{maxPrice}</strong>
            </span>
            <input
              type="range"
              min={200}
              max={1500}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="fishpick-slider"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-medium">Cut Preference</span>
            <select
              value={cutType}
              onChange={(e) => setCutType(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#04111f]/80 border border-sky-200/15 text-xs text-white"
            >
              <option value="all" className="bg-[#061a2e]">Any Cut Style</option>
              <option value="curry_cut" className="bg-[#061a2e]">Curry Cut (10 Steaks)</option>
              <option value="fry_cut" className="bg-[#061a2e]">Fry Cut (14 Slices)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-medium">Minimum Seller Rating</span>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg bg-[#04111f]/80 border border-sky-200/15 text-xs text-white"
            >
              <option value={0} className="bg-[#061a2e]">Any Rating</option>
              <option value={4} className="bg-[#061a2e]">4.0+ Stars</option>
              <option value={4.5} className="bg-[#061a2e]">4.5+ Stars</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
        <span>
          Showing <strong className="font-mono-tabular text-white">{filtered.length}</strong> active Mangalore catches
        </span>
        <span className="text-xs text-slate-400">Live prices adjust automatically with catch age above seller floor</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-[#071c33]/70 border border-sky-200/10" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
          <p className="font-display font-bold text-lg text-white">
            No fresh listings match these filters
          </p>
          <p className="text-sm text-slate-400">
            Try expanding the distance radius or resetting species and freshness filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2.5 rounded-xl bg-[#0D9488] text-[#04111f] text-sm font-bold cursor-pointer"
          >
            Show All Mangalore Catch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="marketplace-grid">
          {filtered.map(({ item }) => (
            <ListingCard
              key={item.id}
              listing={item}
              userLat={location.lat}
              userLng={location.lng}
            />
          ))}
        </div>
      )}
    </div>
  );
}
