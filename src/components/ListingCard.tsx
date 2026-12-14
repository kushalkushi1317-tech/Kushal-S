import { Link } from 'react-router-dom';
import { BadgeCheck, Box, Clock, MapPin, Star } from 'lucide-react';
import type { ListingWithDetails } from '../shared/types';
import { computeFreshnessDecay, formatInr } from '../shared/pricing';
import { haversineDistanceKm } from '../shared/geo';

interface ListingCardProps {
  listing: ListingWithDetails;
  userLat: number;
  userLng: number;
}

export function ListingCard({ listing, userLat, userLng }: ListingCardProps) {
  const distanceKm = haversineDistanceKm(
    userLat,
    userLng,
    listing.seller.locationLat,
    listing.seller.locationLng,
  );
  const decay = computeFreshnessDecay({
    basePricePerKg: listing.basePricePerKg,
    minimumPricePerKg: listing.minimumPricePerKg,
    freshnessGrade: listing.freshnessGrade,
    catchTimeIso: listing.catchTime,
    freshnessWindowEndIso: listing.freshnessWindowEnd,
  });

  const activePieces = listing.pieces.filter((p) => p.cutMode === listing.defaultCutMode);
  const availPieces = activePieces.filter((p) => p.availabilityStatus === 'available').length;
  const totalPieces = activePieces.length;

  return (
    <article className="group glass-panel rounded-2xl overflow-hidden hover:border-teal-400/40 hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <Link to={`/fish/${listing.id}`} className="relative block aspect-[16/10] bg-[#041221] overflow-hidden">
        <img
          src={listing.imageUrl}
          alt={`${listing.fishName} fresh Mangalore catch`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04111f]/80 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 text-xs font-semibold text-white bg-[#04111f]/85 border border-sky-200/15 px-2.5 py-1 rounded-md">
          Grade {listing.freshnessGrade}
        </div>
        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-[#0D9488] text-[#04111f] text-xs font-bold inline-flex items-center gap-1.5">
          <Box className="w-3.5 h-3.5" /> 3D Cut & Inspect
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <Link
                to={`/fish/${listing.id}`}
                className="font-display font-bold text-lg text-white hover:text-teal-300 transition-colors leading-snug block"
              >
                {listing.fishName}
              </Link>
              <p className="text-xs text-slate-400 mt-0.5">
                {listing.localName} · {listing.species.replace('_', ' ')} · {listing.sizeType} catch
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono-tabular font-extrabold text-lg text-teal-300">
                {formatInr(decay.currentPricePerKg)}
                <span className="text-xs font-medium text-slate-400">/kg</span>
              </div>
              {decay.currentPricePerKg < listing.basePricePerKg && (
                <div className="font-mono-tabular text-xs text-slate-500 line-through">
                  {formatInr(listing.basePricePerKg)}/kg
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-sky-200/10 space-y-1.5 text-xs text-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-100 truncate">
                {listing.seller.verified && (
                  <BadgeCheck className="w-4 h-4 text-teal-400 shrink-0" />
                )}
                <span className="truncate">{listing.seller.businessName}</span>
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-amber-300 shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                {listing.seller.rating.toFixed(1)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                {listing.catchLocation.split(',')[0]} · {distanceKm.toFixed(1)} km
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {decay.ageLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-sky-200/10">
          <div className="text-xs text-slate-300 font-medium">
            {totalPieces > 0 ? (
              <span>
                <strong className="font-mono-tabular text-white">{availPieces}/{totalPieces}</strong> sections ·{' '}
                <span className="font-mono-tabular">{listing.confirmedWeightKg} kg</span>
              </span>
            ) : (
              <span>
                <strong className="font-mono-tabular text-white">
                  {listing.availableWeightKg.toFixed(1)} kg
                </strong>{' '}
                available
              </span>
            )}
          </div>

          <Link
            to={`/fish/${listing.id}`}
            className="px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-xs font-bold transition-colors shrink-0 whitespace-nowrap"
          >
            Inspect 3D Fish
          </Link>
        </div>
      </div>
    </article>
  );
}
