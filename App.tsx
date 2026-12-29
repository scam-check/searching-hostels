import { useEffect, useMemo, useState } from 'react';
import { Hotel as HotelIcon, Compass, ShieldCheck, CreditCard, Loader2 } from 'lucide-react';
import { fetchHotels, recordHostelView, type Hotel } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/lib/auth';
import { SearchBar, FilterPanel, SortSelect, defaultSearch, type SearchState } from '@/components/SearchControls';
import { HotelCard } from '@/components/HotelCard';
import { DetailModal, BookingModal } from '@/components/HotelModals';
import OwnerRegister from '@/pages/OwnerRegister';
import AuthPage from '@/pages/AuthPage';
import Dashboard from '@/pages/Dashboard';
import HelpPage from '@/pages/HelpPage';
import SettingsPage from '@/pages/SettingsPage';
import { HERO_IMAGE } from '@/components/ui';

function Home() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState<SearchState>(defaultSearch);
  const [applied, setApplied] = useState<SearchState>(defaultSearch);
  const [detail, setDetail] = useState<Hotel | null>(null);
  const [booking, setBooking] = useState<Hotel | null>(null);

  useEffect(() => {
    fetchHotels()
      .then(setHotels)
      .catch(() => setLoadError('We could not load hostels right now. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = applied.destination.trim().toLowerCase();
    const list = hotels.filter((h) => {
      if (q && ![h.name, h.city, h.country, h.address].join(' ').toLowerCase().includes(q)) return false;
      if (h.stars < applied.minStars) return false;
      if (Number(h.price_per_night) > applied.maxPrice) return false;
      if (Number(h.rating) < applied.minRating) return false;
      if (applied.freeCancellation && !h.free_cancellation) return false;
      if (applied.breakfastIncluded && !h.breakfast_included) return false;
      return true;
    });
    const byPrice = (h: Hotel) => Number(h.price_per_night);
    switch (applied.sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => byPrice(a) - byPrice(b));
      case 'price-desc':
        return [...list].sort((a, b) => byPrice(b) - byPrice(a));
      case 'rating':
        return [...list].sort((a, b) => Number(b.rating) - Number(a.rating));
      case 'stars':
        return [...list].sort((a, b) => b.stars - a.stars);
      default:
        return list;
    }
  }, [hotels, applied]);

  const cities = useMemo(() => [...new Set(hotels.map((h) => h.city))], [hotels]);

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <HotelIcon className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Searching <span className="text-teal-700">Hostels</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
            <a href="#search" className="transition hover:text-teal-700">Hostels</a>
            <a href="#destinations" className="transition hover:text-teal-700">Destinations</a>
            <a href="#/help" className="transition hover:text-teal-700">Help</a>
            <a
              href="#/register"
              className="rounded-full border border-teal-700 px-4 py-1.5 font-semibold text-teal-700 transition hover:bg-teal-700 hover:text-white"
            >
              List your hostel
            </a>
          </nav>
          <AuthNav />
        </div>
      </header>

      <section id="search" className="relative">
        <div className="absolute inset-0">
          <img src={HERO_IMAGE} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-stone-950/70 via-stone-950/40 to-stone-950/70" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-20 sm:px-6 sm:pt-28">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight text-white sm:text-5xl">
            Find your perfect hostel across Telangana
          </h1>
          <p className="mt-3 max-w-xl text-base text-stone-200 sm:text-lg">
            Budget dorms and backpacker stays in Hyderabad, Warangal and beyond — from ₹450 a night, with free cancellation on most beds.
          </p>
          <div className="mt-8">
            <SearchBar search={search} onChange={setSearch} onSearch={() => setApplied(search)} />
          </div>
        </div>
      </section>

      <section id="destinations" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h2 className="text-xl font-semibold text-stone-900">Popular destinations</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => {
                const next = { ...defaultSearch, destination: city };
                setSearch(next);
                setApplied(next);
              }}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                applied.destination === city
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-teal-600 hover:text-teal-700'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <FilterPanel
            search={search}
            onChange={(s) => {
              setSearch(s);
              setApplied(s);
            }}
          />
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-stone-600">
                {loading
                  ? 'Loading stays…'
                  : `${filtered.length} ${filtered.length === 1 ? 'hostel' : 'hostels'} found${
                      applied.destination ? ` in “${applied.destination}”` : ''
                    }`}
              </p>
              <SortSelect
                value={search.sortBy}
                onChange={(v) => {
                  const next = { ...search, sortBy: v };
                  setSearch(next);
                  setApplied(next);
                }}
              />
            </div>

            {loadError && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
            )}

            {!loading && !loadError && filtered.length === 0 && (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
                <p className="text-lg font-medium text-stone-900">No hostels match your filters</p>
                <p className="mt-1 text-sm text-stone-500">Try widening your price range or clearing filters.</p>
                <button
                  onClick={() => {
                    setSearch(defaultSearch);
                    setApplied(defaultSearch);
                  }}
                  className="mt-4 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:border-teal-600 hover:text-teal-700"
                >
                  Reset filters
                </button>
              </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((h) => (
                <HotelCard key={h.id} hotel={h} onView={setDetail} />
              ))}
            </div>
          </div>
        </div>
      </main>

      <section id="how" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-semibold text-stone-900">Why book with us</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {[
              {
                icon: Compass,
                title: 'Search made simple',
                text: 'One search compares every backpacker hostel across all of Telangana — dorms, capsules and private rooms.',
              },
              {
                icon: CreditCard,
                title: 'No hidden fees',
                text: 'The price you see is the price you pay in rupees. Taxes and charges shown up front, always.',
              },
              {
                icon: ShieldCheck,
                title: 'Free cancellation',
                text: 'Most rooms can be cancelled for free up to 48 hours before check-in. Plans change — we get it.',
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-stone-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-stone-900 py-10 text-stone-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm sm:flex-row sm:px-6">
          <p className="flex items-center gap-2">
            <HotelIcon className="h-4 w-4 text-teal-400" />
            Searching Hostels — compare backpacker stays across Telangana.
          </p>
          <p>© {new Date().getFullYear()} Searching Hostels. All rights reserved.</p>
        </div>
      </footer>

      <DetailModal
        hotel={detail}
        onClose={() => setDetail(null)}
        onBook={(h) => { setDetail(null); setBooking(h); }}
        onViewed={(h) => {
          recordHostelView(h.id, user?.email ?? null, user?.id ?? null).catch(() => {});
        }}
      />
      <BookingModal hotel={booking} onClose={() => setBooking(null)} />
    </div>
  );
}

function AuthNav() {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-9 w-20 animate-pulse rounded-lg bg-stone-100" />;
  if (user) {
    return (
      <div className="flex items-center gap-2">
        <a href="#/settings" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-stone-700 transition hover:text-teal-700 sm:block">
          Settings
        </a>
        <a
          href="#/dashboard"
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
        >
          Dashboard
        </a>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <a href="#/help" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-stone-700 transition hover:text-teal-700 sm:block">
        Help
      </a>
      <a href="#/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-stone-700 transition hover:text-teal-700">
        Sign in
      </a>
    </div>
  );
}

function Shell() {
  const { session, loading } = useAuth();
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onHash = () => {
      setHash(window.location.hash);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
      </div>
    );
  }

  if (hash === '#/login') {
    if (session) return <Redirect to="#/dashboard" />;
    return <AuthPage onBack={() => { window.location.hash = ''; }} />;
  }
  if (hash === '#/dashboard') {
    if (!session) return <Redirect to="#/login" />;
    return <Dashboard user={session.user} onBack={() => { window.location.hash = ''; }} />;
  }
  if (hash === '#/register') {
    return <OwnerRegister onBack={() => { window.location.hash = ''; }} />;
  }
  if (hash === '#/help') {
    return <HelpPage onBack={() => { window.location.hash = ''; }} />;
  }
  if (hash === '#/settings') {
    if (!session) return <Redirect to="#/login" />;
    return <SettingsPage user={session.user} onBack={() => { window.location.hash = ''; }} />;
  }
  return <Home />;
}

function Redirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.hash = to;
  }, [to]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
