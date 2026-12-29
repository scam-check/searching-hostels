import { X, Check, Minus } from 'lucide-react';

export const HERO_IMAGE =
  'https://images.pexels.com/photos/28118422/pexels-photo-28118422.jpeg?auto=compress&cs=tinysrgb&w=1920';

export function AmenitiesList({
  amenities,
  missing,
  columns = 2,
}: {
  amenities: string[];
  missing?: string[];
  columns?: number;
}) {
  return (
    <ul
      className={`grid gap-x-6 gap-y-2 text-sm ${
        columns === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
      }`}
    >
      {amenities.map((a) => (
        <li key={a} className="flex items-center gap-2 text-stone-700">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={3} />
          {a}
        </li>
      ))}
      {missing?.map((a) => (
        <li key={a} className="flex items-center gap-2 text-stone-400 line-through">
          <Minus className="h-4 w-4 shrink-0" />
          {a}
        </li>
      ))}
    </ul>
  );
}

export function Modal({
  open,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`max-h-[90vh] w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} overflow-y-auto rounded-2xl bg-white shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      onClick={onClose}
      aria-label="Close"
      className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow transition hover:bg-white hover:text-stone-900"
    >
      <X className="h-5 w-5" />
    </button>
  );
}
