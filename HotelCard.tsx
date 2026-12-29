import { MapPin } from 'lucide-react';
import type { Hotel } from '@/lib/supabase';
import { Stars } from '@/components/SearchControls';

export function inr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function HotelCard({ hotel, onView }: { hotel: Hotel; onView: (h: Hotel) => void }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={hotel.image}
          alt={hotel.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {hotel.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-teal-700/95 px-3 py-1 text-xs font-semibold text-white shadow">
            {hotel.badge}
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-lg bg-stone-900/80 px-2.5 py-1 text-sm font-bold text-white backdrop-blur">
          {Number(hotel.rating).toFixed(1)}
        </span>
      </div>
      <div className="p-5">
        <div className="mb-1 flex items-start justify-between gap-3">
          <div>
            <Stars n={hotel.stars} />
            <h3 className="mt-1 text-lg font-semibold leading-tight text-stone-900">{hotel.name}</h3>
          </div>
        </div>
        <p className="flex items-center gap-1 text-sm text-stone-500">
          <MapPin className="h-3.5 w-3.5" />
          {hotel.city}, {hotel.country} · {Number(hotel.distance_from_center_km)} km from center
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {hotel.amenities.slice(0, 3).map((a) => (
            <span key={a} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600">
              {a}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-stone-100 pt-4">
          <div>
            {hotel.free_cancellation && (
              <p className="text-xs font-medium text-emerald-700">Free cancellation</p>
            )}
            {hotel.breakfast_included && (
              <p className="text-xs font-medium text-emerald-700">Breakfast included</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-stone-900">
              {inr(Number(hotel.price_per_night))}
              <span className="text-sm font-normal text-stone-500"> /night</span>
            </p>
            {Number(hotel.monthly_fee) > 0 && (
              <p className="text-xs text-stone-500">
                or {inr(Number(hotel.monthly_fee))}/month
              </p>
            )}
            <button
              onClick={() => onView(hotel)}
              className="mt-1 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98]"
            >
              View details
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
