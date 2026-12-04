import { Shield, ShoppingBag } from 'lucide-react';

interface HeaderProps {
  bagCount: number;
  isAdmin?: boolean;
  onOpenBag: () => void;
  onOpenAdmin?: () => void;
}

export function Header({
  bagCount,
  isAdmin = false,
  onOpenBag,
  onOpenAdmin,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full bg-[#F7F7F5]/95 border-b border-[#E4E4DF]">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#studio"
          className="font-display text-lg font-bold tracking-tight text-[#111214] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
        >
          DG Store
        </a>

        {/* Zone 2: Concise single-line nav links (+ Admin beside Contact Us when authenticated as admin) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52545C]"
        >
          <a
            href="#studio"
            className="hover:text-[#111214] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Studio
          </a>
          <a
            href="#catalog"
            className="hover:text-[#111214] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Catalog
          </a>
          <a
            href="#reviews"
            className="hover:text-[#111214] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Reviews
          </a>
          <a
            href="#about"
            className="hover:text-[#111214] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            About Us
          </a>
          <a
            href="#contact"
            className="hover:text-[#111214] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Contact Us
          </a>
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Bag CTA (+ mobile compact Admin access strictly when authenticated as admin) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="md:hidden inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111214] text-white text-sm font-medium hover:bg-[#27292E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
