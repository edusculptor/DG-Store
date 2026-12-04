import { User } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  LogOut,
  Palette,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import {
  BODY_COLOR_SWATCHES,
  BUSINESS_CATEGORIES,
  HEADER_COLOR_SWATCHES,
  PACK_TIERS,
  PackTier,
} from '../data/catalog';
import { FINISH_SPECS, LANGUAGE_PACKS } from '../three/textures';
import {
  CardPersonalization,
  FinishId,
  FormFactorId,
  LanguageId,
} from '../three/types';
import { formatInr } from '../utils/currency';

interface CustomizerSectionProps {
  user: User | null;
  finish: FinishId;
  formFactor: FormFactorId;
  personalization: CardPersonalization;
  selectedPack: PackTier;
  tapSuccessBanner: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onFinishChange: (finish: FinishId) => void;
  onFormFactorChange: (ff: FormFactorId) => void;
  onPersonalizationChange: (next: CardPersonalization) => void;
  onPackChange: (pack: PackTier) => void;
  onTriggerTap: () => void;
  onAddConfiguredToBag: () => void;
}

const LANGUAGE_IDS: LanguageId[] = ['en', 'es', 'fr', 'de', 'ja', 'hi'];

export function CustomizerSection({
  user,
  finish,
  formFactor,
  personalization,
  selectedPack,
  tapSuccessBanner,
  onOpenAuth,
  onSignOut,
  onFinishChange,
  onFormFactorChange,
  onPersonalizationChange,
  onPackChange,
  onTriggerTap,
  onAddConfiguredToBag,
}: CustomizerSectionProps) {
  const finishSpec = FINISH_SPECS[finish];
  const formFactorAddon = formFactor === 'stand' ? 500 : formFactor === 'combo' ? 1200 : 0;
  const totalPrice =
    selectedPack.price +
    (finishSpec.priceDelta + formFactorAddon) * selectedPack.multiplier;

  const perUnitPrice = Math.round(totalPrice / selectedPack.multiplier);

  const formFactorLabel =
    formFactor === 'card'
      ? 'Google Review NFC Card'
      : formFactor === 'stand'
      ? 'Upright Countertop NFC Standee'
      : 'Standee + Card Stack + Disc Bundle';

  return (
    <section id="customizer" className="py-14 px-6 border-b border-[#E4E4DF] bg-[#F7F7F5]">
      <div className="max-w-[1200px] mx-auto space-y-6">
        {/* Account Status & Sync Bar */}
        <div className="rounded-xl border border-[#E4E4DF] bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm">
            <UserCheck className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
            {user ? (
              <span className="text-[#111214]">
                Signed in as{' '}
                <strong className="font-semibold">
                  {user.displayName || user.email}
                </strong>{' '}
                <span className="text-[#52545C]">
                  · Custom card specs &amp; orders sync to Firebase
                </span>
              </span>
            ) : (
              <span className="text-[#52545C]">
                Sign in with your DG Store account to track custom NFC card orders and inquiries.
              </span>
            )}
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-medium text-[#111214] hover:bg-[#EFEFE9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-1.5 rounded-lg bg-[#111214] text-white text-xs font-semibold hover:bg-[#27292E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign In / Create Account
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Live 3D Card Personalization & Custom Colors */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-[#E4E4DF] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#52545C]">
                    Live Color, Print &amp; Laser Personalization
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#111214]">
                    Customize Your NFC Card Design
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onTriggerTap}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Smartphone className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Test Tap in 3D</span>
                </button>
              </div>

              {tapSuccessBanner && (
                <div
                  role="status"
                  className="mt-4 flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
                >
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>
                    NFC Tap Verified: Smartphone launched Google Review prompt for{' '}
                    <strong className="font-semibold">
                      {personalization.businessName || 'Your Business'}
                    </strong>{' '}
                    in 0.2s.
                  </span>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Business Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="biz-name"
                    className="block text-sm font-medium text-[#111214]"
                  >
                    Business Name (Printed on Card)
                  </label>
                  <input
                    id="biz-name"
                    type="text"
                    maxLength={32}
                    value={personalization.businessName}
                    onChange={(e) =>
                      onPersonalizationChange({
                        ...personalization,
                        businessName: e.target.value,
                      })
                    }
                    placeholder="e.g. Aura Roastery & Cafe"
                    className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] bg-white px-3.5 py-2.5 text-sm text-[#111214] placeholder:text-[#8E9099] focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {/* Business Category Dropdown + Conditional "Other" Input */}
                <div>
                  <label
                    htmlFor="biz-category"
                    className="block text-sm font-medium text-[#111214]"
                  >
                    Business Category
                  </label>
                  <select
                    id="biz-category"
                    value={personalization.category}
                    onChange={(e) =>
                      onPersonalizationChange({
                        ...personalization,
                        category: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] bg-white px-3.5 py-2.5 text-sm text-[#111214] focus:border-blue-600 focus:outline-none"
                  >
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Google Review Link / Place ID */}
                <div>
                  <label
                    htmlFor="review-url"
                    className="block text-sm font-medium text-[#111214]"
                  >
                    Google Review Link or Place ID
                  </label>
                  <div className="mt-1.5 relative">
                    <input
                      id="review-url"
                      type="text"
                      value={personalization.reviewUrl}
                      onChange={(e) =>
                        onPersonalizationChange({
                          ...personalization,
                          reviewUrl: e.target.value,
                        })
                      }
                      placeholder="g.page/r/your-business/review"
                      className="w-full rounded-lg border border-[#D8D7D0] bg-white pl-3.5 pr-9 py-2.5 font-mono text-xs text-[#111214] placeholder:text-[#8E9099] focus:border-blue-600 focus:outline-none"
                    />
                    <ExternalLink
                      className="w-3.5 h-3.5 text-[#73757E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Conditional Custom Category Box when "Other" is selected */}
                {personalization.category === 'Other' && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="custom-biz-category"
                      className="block text-sm font-medium text-[#111214]"
                    >
                      Enter Your Business Category
                    </label>
                    <input
                      id="custom-biz-category"
                      type="text"
                      maxLength={32}
                      value={personalization.customCategory}
                      onChange={(e) =>
                        onPersonalizationChange({
                          ...personalization,
                          customCategory: e.target.value,
                        })
                      }
                      placeholder="e.g. Boutique Real Estate, Veterinary Clinic, Pet Grooming"
                      className="mt-1.5 w-full rounded-lg border border-blue-600 bg-blue-50/30 px-3.5 py-2.5 text-sm text-[#111214] placeholder:text-[#8E9099] focus:outline-none"
                    />
                  </div>
                )}

                {/* Individual Color Customization: Header Color & Card Base Color */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#111214]">
                      Header Banner Color
                    </span>
                    <span className="font-mono text-xs uppercase text-[#52545C]">
                      {personalization.headerColor}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {HEADER_COLOR_SWATCHES.map((sw) => {
                      const active =
                        personalization.headerColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          onClick={() =>
                            onPersonalizationChange({
                              ...personalization,
                              headerColor: sw.hex,
                            })
                          }
                          title={sw.label}
                          aria-label={`Header color ${sw.label}`}
                          className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                            active
                              ? 'ring-2 ring-blue-600 ring-offset-2 border-[#111214] scale-105'
                              : 'border-[#C8C7BF] hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-medium text-[#111214] hover:bg-[#EFEFE9] cursor-pointer">
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Custom</span>
                      <input
                        type="color"
                        aria-label="Pick custom header color"
                        value={personalization.headerColor}
                        onChange={(e) =>
                          onPersonalizationChange({
                            ...personalization,
                            headerColor: e.target.value,
                          })
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#111214]">
                      Card Base Color
                    </span>
                    <span className="font-mono text-xs uppercase text-[#52545C]">
                      {personalization.bodyColor}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {BODY_COLOR_SWATCHES.map((sw) => {
                      const active =
                        personalization.bodyColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          onClick={() =>
                            onPersonalizationChange({
                              ...personalization,
                              bodyColor: sw.hex,
                            })
                          }
                          title={sw.label}
                          aria-label={`Card body color ${sw.label}`}
                          className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                            active
                              ? 'ring-2 ring-blue-600 ring-offset-2 border-[#111214] scale-105'
                              : 'border-[#C8C7BF] hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-medium text-[#111214] hover:bg-[#EFEFE9] cursor-pointer">
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Custom</span>
                      <input
                        type="color"
                        aria-label="Pick custom card body color"
                        value={personalization.bodyColor}
                        onChange={(e) =>
                          onPersonalizationChange({
                            ...personalization,
                            bodyColor: e.target.value,
                          })
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {/* Card Language Selector */}
                <div className="sm:col-span-2">
                  <span className="block text-sm font-medium text-[#111214]">
                    Card Engraving Language
                  </span>
                  <div className="mt-2 grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {LANGUAGE_IDS.map((langId) => {
                      const pack = LANGUAGE_PACKS[langId];
                      const active = personalization.language === langId;
                      return (
                        <button
                          key={langId}
                          type="button"
                          onClick={() =>
                            onPersonalizationChange({
                              ...personalization,
                              language: langId,
                            })
                          }
                          className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-[#E4E4DF] bg-[#F7F7F5] text-[#52545C] hover:text-[#111214]'
                          }`}
                        >
                          {pack.nativeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E4E4DF] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#52545C]">
              <span>NTAG215 Encoded Pre-Shipment</span>
              <span aria-hidden="true">·</span>
              <span>Dynamic QR Backup Included</span>
              <span aria-hidden="true">·</span>
              <span>No Monthly Fees</span>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E4E4DF] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#52545C]">
                    {finishSpec.name} · {finishSpec.materialLabel}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#111214]">
                    {formFactorLabel}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#111214]">
                    {formatInr(totalPrice)}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#52545C]">
                    {formatInr(perUnitPrice)} / unit
                  </p>
                </div>
              </div>

              {/* Hardware Format Selector */}
              <div className="mt-5">
                <span className="block text-xs font-medium text-[#52545C]">
                  Hardware Format
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'card', label: 'NFC Card' },
                      { id: 'stand', label: 'Standee' },
                      { id: 'combo', label: 'Pro Bundle' },
                    ] as const
                  ).map((ff) => (
                    <button
                      key={ff.id}
                      type="button"
                      onClick={() => onFormFactorChange(ff.id)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        formFactor === ff.id
                          ? 'border-[#111214] bg-[#111214] text-white'
                          : 'border-[#E4E4DF] bg-white text-[#52545C] hover:border-[#B8B7AF] hover:text-[#111214]'
                      }`}
                    >
                      {ff.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chassis Edge / Material Finish */}
              <div className="mt-4">
                <span className="block text-xs font-medium text-[#52545C]">
                  Material Type ({finishSpec.name})
                </span>
                <div className="mt-2 flex items-center gap-2.5">
                  {(Object.keys(FINISH_SPECS) as FinishId[]).map((fId) => {
                    const spec = FINISH_SPECS[fId];
                    const active = finish === fId;
                    return (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => onFinishChange(fId)}
                        aria-label={spec.name}
                        title={`${spec.name}${spec.priceDelta > 0 ? ` (+${formatInr(spec.priceDelta)}/unit)` : ''}`}
                        className={`w-8 h-8 rounded-full border cursor-pointer transition-transform ${
                          active
                            ? 'ring-2 ring-blue-600 ring-offset-2 border-[#111214] scale-105'
                            : 'border-[#C8C7BF] hover:scale-105'
                        }`}
                        style={{ backgroundColor: spec.swatchHex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Pack Size Tier Selector */}
              <div className="mt-5">
                <span className="block text-xs font-medium text-[#52545C]">
                  Select Pack Quantity
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {PACK_TIERS.map((tier) => {
                    const active = selectedPack.id === tier.id;
                    const tierTotal =
                      tier.price + (finishSpec.priceDelta + formFactorAddon) * tier.multiplier;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => onPackChange(tier)}
                        className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50/60'
                            : 'border-[#E4E4DF] bg-white hover:border-[#B8B7AF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111214]">
                            {tier.label}
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#111214]">
                            {formatInr(tierTotal)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#52545C]">
                          {tier.quantityLabel} · {tier.discountNote}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E4E4DF]">
              <button
                type="button"
                onClick={onAddConfiguredToBag}
                className="w-full py-3.5 px-5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Add Custom Hardware to Bag — {formatInr(totalPrice)}
              </button>
              <div className="mt-3 flex items-center justify-between text-xs text-[#52545C]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Lifetime NFC Chip Warranty
                </span>
                <span>Free Shipping ₹1,500+</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
