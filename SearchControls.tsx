import { useState } from 'react';
import { MapPin, Star, Search, Calendar, Users, SlidersHorizontal } from 'lucide-react';
import type { Hotel } from '@/lib/supabase';
import { inr } from '@/components/HotelCard';

export interface SearchState {
  destination: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  minStars: number;
  maxPrice: number;
  minRating: number;
  freeCancellation: boolean;
  breakfastIncluded: boolean;
  sortBy: 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'stars';
}

export const defaultSearch: SearchState = {
  destination: '',
  checkIn: '',
  checkOut: '',
  guests: 2,
  minStars: 0,
  maxPrice: 1000,
  minRating: 0,
  freeCancellation: false,
  breakfastIncluded: false,
  sortBy: 'recommended',
};

const inputCls =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

export function SearchBar({
  search,
  onChange,
  onSearch,
}: {
  search: SearchState;
  onChange: (s: SearchState) => void;
  onSearch: () => void;
}) {
  const [dates, setDates] = useState({ checkIn: search.checkIn, checkOut: search.checkOut });

  const set = (patch: Partial<SearchState>) => onChange({ ...search, ...patch });

  return (
    <div className="grid gap-3 rounded-2xl bg-white/95 p-4 shadow-xl shadow-stone-900/10 backdrop-blur md:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto] md:items-end">
      <label className="block">
        <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
          <MapPin className="h-3.5 w-3.5" /> Destination
        </span>
        <input
          className={inputCls}
          placeholder="City, town or hostel name in Telangana"
          value={search.destination}
          onChange={(e) => set({ destination: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
        />
      </label>
      <label className="block">
        <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
          <Calendar className="h-3.5 w-3.5" /> Check-in
        </span>
        <input
          type="date"
          className={inputCls}
          value={dates.checkIn}
          onChange={(e) => setDates({ ...dates, checkIn: e.target.value })}
          onBlur={() => set(dates)}
        />
      </label>
      <label className="block">
        <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
          <Calendar className="h-3.5 w-3.5" /> Check-out
        </span>
        <input
          type="date"
          className={inputCls}
          value={dates.checkOut}
          onChange={(e) => setDates({ ...dates, checkOut: e.target.value })}
          onBlur={() => set(dates)}
        />
      </label>
      <label className="block">
        <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
          <Users className="h-3.5 w-3.5" /> Guests
        </span>
        <select
          className={inputCls}
          value={search.guests}
          onChange={(e) => set({ guests: Number(e.target.value) })}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'guest' : 'guests'}
            </option>
          ))}
        </select>
      </label>
      <button
        onClick={onSearch}
        className="flex h-[42px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 text-sm font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98]"
      >
        <Search className="h-4 w-4" /> Search
      </button>
    </div>
  );
}

export function FilterPanel({
  search,
  onChange,
}: {
  search: SearchState;
  onChange: (s: SearchState) => void;
}) {
  const set = (patch: Partial<SearchState>) => onChange({ ...search, ...patch });

  return (
    <aside className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 lg:sticky lg:top-24">
      <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
        <SlidersHorizontal className="h-4 w-4 text-teal-700" />
        <h2 className="text-sm font-semibold text-stone-900">Filters</h2>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Price per night</p>
        <input
          type="range"
          min={0}
          max={1000}
          step={50}
          value={search.maxPrice}
          onChange={(e) => set({ maxPrice: Number(e.target.value) })}
          className="w-full accent-teal-700"
        />
        <p className="mt-1 text-sm text-stone-600">
          Up to <span className="font-semibold text-stone-900">{inr(search.maxPrice)}</span>
          {search.maxPrice >= 1000 && ' (no limit)'}
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Star rating</p>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2].map((s) => (
            <button
              key={s}
              onClick={() => set({ minStars: s })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                search.minStars === s
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-stone-200 text-stone-600 hover:border-stone-400'
              }`}
            >
              {s === 0 ? 'Any' : `${s}+ stars`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Guest rating</p>
        <div className="flex flex-wrap gap-2">
          {[
            { v: 0, label: 'Any' },
            { v: 8, label: '8+' },
            { v: 8.5, label: '8.5+' },
            { v: 9, label: '9+' },
          ].map(({ v, label }) => (
            <button
              key={v}
              onClick={() => set({ minRating: v })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                search.minRating === v
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-stone-200 text-stone-600 hover:border-stone-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-stone-100 pt-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={search.freeCancellation}
            onChange={(e) => set({ freeCancellation: e.target.checked })}
            className="h-4 w-4 rounded accent-teal-700"
          />
          Free cancellation
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={search.breakfastIncluded}
            onChange={(e) => set({ breakfastIncluded: e.target.checked })}
            className="h-4 w-4 rounded accent-teal-700"
          />
          Breakfast included
        </label>
      </div>
    </aside>
  );
}

export function SortSelect({
  value,
  onChange,
}: {
  value: SearchState['sortBy'];
  onChange: (v: SearchState['sortBy']) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as SearchState['sortBy'])}
      className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-700 outline-none focus:border-teal-600"
    >
      <option value="recommended">Recommended</option>
      <option value="price-asc">Price: low to high</option>
      <option value="price-desc">Price: high to low</option>
      <option value="rating">Guest rating</option>
      <option value="stars">Star rating</option>
    </select>
  );
}

export function Stars({ n, className = '' }: { n: number; className?: string }) {
  return (
    <span className={`flex items-center gap-0.5 ${className}`}>
      {Array.from({ length: n }).map((_, i) => (
        <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      ))}
    </span>
  );
}
