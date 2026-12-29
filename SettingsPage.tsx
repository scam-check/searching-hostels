import { useState } from 'react';
import { KeyRound, LogOut, ShieldCheck, CheckCircle2, Loader2, LifeBuoy, Phone, MessageCircle } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

const inputCls =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

const HELPLINE_NUMBER = '04012345678';

export default function SettingsPage({ user, onBack }: { user: User; onBack: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const changePassword = async () => {
    setMsg(null);
    if (password.length < 6) return setMsg({ ok: false, text: 'Password must be at least 6 characters.' });
    if (password !== confirm) return setMsg({ ok: false, text: 'Passwords do not match.' });
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setConfirm('');
      setMsg({ ok: true, text: 'Password updated successfully.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not update password.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <button onClick={onBack} className="mb-6 text-sm font-medium text-teal-700 hover:underline">
          ← Back to hostels
        </button>
        <h1 className="text-3xl font-bold text-stone-900">Settings</h1>
        <p className="mt-2 text-stone-600">Manage your account and security.</p>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Account</h2>
          <p className="mt-3 text-sm text-stone-600">
            Signed in as <span className="font-semibold text-stone-900">{user.email}</span>
          </p>
          <p className="mt-1 text-xs text-stone-400">
            Member since {new Date(user.created_at).toLocaleDateString('en-IN', { dateStyle: 'long' })}
          </p>
          <button
            onClick={() => supabase.auth.signOut()}
            className="mt-4 flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 transition hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </section>

        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
            <KeyRound className="h-4 w-4" /> Change password
          </h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-stone-500">New password</span>
              <input
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-stone-500">Confirm new password</span>
              <input
                type="password"
                className={inputCls}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            {msg && (
              <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {msg.text}
              </p>
            )}
            <button
              onClick={changePassword}
              disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Update password
            </button>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <LifeBuoy className="h-4 w-4" /> Website help line
          </h2>
          <p className="mt-2 text-sm text-amber-900">
            Facing a problem with the website — server down, page not loading, booking or payment not working? Call or
            message our support team and we'll fix it.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-3">
            <a
              href={`tel:${HELPLINE_NUMBER}`}
              className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
            >
              <Phone className="h-4 w-4" /> Call {HELPLINE_NUMBER}
            </a>
            <a
              href={`https://wa.me/91${HELPLINE_NUMBER.replace(/^0/, '')}?text=${encodeURIComponent('Hello, I need help with the Searching Hostels website.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg border border-amber-700 px-4 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-700 hover:text-white"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp support
            </a>
          </p>
          <p className="mt-3 text-xs text-amber-800">Support hours: 9 AM – 9 PM, every day.</p>
        </section>

        <section className="mt-6 rounded-2xl border border-teal-200 bg-teal-50 p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-teal-900">
            <ShieldCheck className="h-4 w-4" /> Security status
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-teal-900">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Password encrypted — never stored in plain text
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Your bookings visible only to you and your hostels
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Sessions expire automatically when you sign out
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
