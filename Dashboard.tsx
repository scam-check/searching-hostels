import { useEffect, useState } from 'react';
import { CalendarDays, Building2, IndianRupee, LogOut, Plus, Phone, Eye } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { supabase, fetchHostelViews, type HostelView } from '@/lib/supabase';
import { inr } from '@/components/HotelCard';

interface Booking {
  id: string;
  nights: number;
  total_price: number;
  check_in: string;
  check_out: string;
  stay_type: string;
  room_type: string;
  hotels: { name: string; city: string } | null;
}

interface Registration {
  id: string;
  hostel_name: string;
  city: string;
  status: string;
  total_beds: number;
  price_per_night: number;
  monthly_fee: number | null;
  created_at: string;
}

interface Reservation {
  booking_id: string;
  hostel_name: string;
  city: string;
  guest_name: string;
  guest_phone: string | null;
  guest_email: string;
  check_in: string;
  check_out: string;
  nights: number;
  room_type: string;
  stay_type: string;
  total_price: number;
  reserved_at: string;
}

const inputCls =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

function monthDays(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export default function Dashboard({ user, onBack }: { user: User; onBack: () => void }) {
  const [tab, setTab] = useState<'bookings' | 'reservations' | 'views' | 'monthly' | 'hostels'>('bookings');
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [registrations, setRegistrations] = useState<Registration[] | null>(null);
  const [reservations, setReservations] = useState<Reservation[] | null>(null);
  const [views, setViews] = useState<HostelView[] | null>(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [monthRent, setMonthRent] = useState('');
  const [monthNote, setMonthNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('bookings')
      .select('id, nights, total_price, check_in, check_out, stay_type, room_type, hotels(name, city)')
      .order('check_in', { ascending: false })
      .then(({ data, error: e }) => {
        if (e) setError('Could not load your bookings.');
        else setBookings((data ?? []) as unknown as Booking[]);
      });

    supabase
      .from('hostel_registrations')
      .select('id, hostel_name, city, status, total_beds, price_per_night, monthly_fee, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error: e }) => {
        if (e) setError('Could not load your hostels.');
        else setRegistrations((data ?? []) as Registration[]);
      });

    supabase
      .rpc('owner_reservations')
      .then(({ data, error: e }) => {
        if (e) setError('Could not load reservations for your hostels.');
        else setReservations((data ?? []) as unknown as Reservation[]);
      });

    fetchHostelViews()
      .then(setViews)
      .catch(() => {});
  }, []);

  const monthlyBookings = bookings?.filter((b) => b.stay_type === 'monthly') ?? [];
  const monthDays_ = monthDays(month);
  const monthlyRate = Number(monthRent) || 0;
  const perDay = monthDays_ > 0 ? monthlyRate / monthDays_ : 0;

  const addContentForMonth = async () => {
    setMonthNote(null);
    if (monthlyRate <= 0) {
      setMonthNote('Enter a monthly rent amount first.');
      return;
    }
    setMonthNote(
      `Saved: ${month} — ${inr(monthlyRate)} monthly rate works out to about ${inr(Math.round(perDay))} per day over ${monthDays_} days.`
    );
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-stone-900">Owner dashboard</p>
              <p className="text-xs text-stone-500">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onBack} className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:text-teal-700">
              Browse hostels
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-red-300 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {error && <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Total bookings', value: bookings?.length ?? '…', icon: CalendarDays },
            { label: 'Monthly stays', value: monthlyBookings.length, icon: IndianRupee },
            { label: 'Hostels listed', value: registrations?.filter((r) => r.status === 'published').length ?? '…', icon: Building2 },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-2xl font-bold text-stone-900">{value}</p>
              <p className="text-sm text-stone-500">{label}</p>
            </div>
          ))}
        </div>

        <div className="mb-6 flex gap-2">
          {([
            ['bookings', 'My bookings'],
            ['reservations', 'Reservations'],
            ['views', 'Who viewed'],
            ['monthly', 'Monthly content'],
            ['hostels', 'My hostels'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                tab === key ? 'bg-teal-700 text-white' : 'bg-white text-stone-600 hover:text-teal-700 border border-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'bookings' && (
          <section className="space-y-3">
            {bookings === null ? (
              <p className="text-sm text-stone-500">Loading…</p>
            ) : bookings.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                No bookings yet. Bookings made with your email will appear here.
              </p>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-stone-900">{b.hotels?.name ?? 'Hostel'}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.stay_type === 'monthly' ? 'bg-amber-100 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>
                      {b.stay_type === 'monthly' ? 'Monthly stay' : 'Nightly stay'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-stone-500">
                    {b.check_in} → {b.check_out} · {b.nights} nights · {b.room_type}
                  </p>
                  <p className="mt-2 text-lg font-bold text-stone-900">{inr(Number(b.total_price))}</p>
                </div>
              ))
            )}
          </section>
        )}

        {tab === 'reservations' && (
          <section className="space-y-3">
            {reservations === null ? (
              <p className="text-sm text-stone-500">Loading…</p>
            ) : reservations.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                No reservations yet for your hostels. When a guest reserves a bed, their name, phone, dates and time
                of booking appear here.
              </p>
            ) : (
              reservations.map((r) => (
                <div key={r.booking_id} className="rounded-2xl border border-stone-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-stone-900">
                      {r.guest_name} · <span className="font-normal text-stone-600">{r.hostel_name}, {r.city}</span>
                    </p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.stay_type === 'monthly' ? 'bg-amber-100 text-amber-800' : 'bg-teal-50 text-teal-800'}`}>
                      {r.stay_type === 'monthly' ? 'Monthly' : 'Nightly'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-stone-500">
                    {r.check_in} → {r.check_out} · {r.nights} nights · {r.room_type}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
                    <div className="text-sm text-stone-600">
                      <p>
                        <Phone className="mr-1 inline h-3.5 w-3.5" />
                        {r.guest_phone ? (
                          <a className="font-medium text-teal-700 hover:underline" href={`tel:+91${r.guest_phone}`}>
                            +91 {r.guest_phone}
                          </a>
                        ) : 'No phone provided'}
                        {' · '}
                        {r.guest_email}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        Booked on {new Date(r.reserved_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-stone-900">{inr(Number(r.total_price))}</p>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {tab === 'views' && (
          <section className="space-y-3">
            {views === null ? (
              <p className="text-sm text-stone-500">Loading…</p>
            ) : views.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                No hostel visits recorded yet. When a customer opens your hostel's page, you'll see who viewed it
                and when.
              </p>
            ) : (
              views.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
                  <div>
                    <p className="flex items-center gap-2 font-semibold text-stone-900">
                      <Eye className="h-4 w-4 text-teal-700" />
                      {v.viewer_email ?? 'A guest (not signed in)'}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-400">
                      Viewed on {new Date(v.viewed_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {tab === 'monthly' && (
          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-stone-900">Monthly content</h2>
            <p className="mt-1 text-sm text-stone-500">
              Set a monthly rate for a month and see what it works out to per day — useful for planning monthly-stay pricing.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Month</span>
                <input type="month" className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Monthly rate (₹)</span>
                <input type="number" min={0} className={inputCls} value={monthRent} onChange={(e) => setMonthRent(e.target.value)} placeholder="e.g. 6500" />
              </label>
            </div>
            <button
              onClick={addContentForMonth}
              className="mt-5 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Save for this month
            </button>
            {monthNote && <p className="mt-4 rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-900">{monthNote}</p>}
          </section>
        )}

        {tab === 'hostels' && (
          <section className="space-y-3">
            {registrations === null ? (
              <p className="text-sm text-stone-500">Loading…</p>
            ) : registrations.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                You haven't registered a hostel yet.
              </p>
            ) : (
              registrations.map((r) => (
                <div key={r.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-stone-900">{r.hostel_name}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      r.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {r.status === 'published' ? 'Live on site' : r.status === 'pending' ? 'Pending review' : r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-stone-500">
                    {r.city} · {r.total_beds} beds · {inr(Number(r.price_per_night))}/night
                    {Number(r.monthly_fee) > 0 ? ` · ${inr(Number(r.monthly_fee))}/month` : ''}
                  </p>
                </div>
              ))
            )}
            <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/50 p-5 text-center">
              <p className="text-sm text-stone-600">Have another hostel to list?</p>
              <button
                onClick={() => (window.location.hash = '#/register')}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                <Plus className="h-4 w-4" /> Register a new hostel
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
