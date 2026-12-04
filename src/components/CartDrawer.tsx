import { useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { FINISH_SPECS, LANGUAGE_PACKS, resolveCategoryLabel } from '../three/textures';
import { CartItem, ConfirmedOrder } from '../types/store';
import { formatInr } from '../utils/currency';

interface CartDrawerProps {
  open: boolean;
  user: User | null;
  items: CartItem[];
  orders: ConfirmedOrder[];
  onClose: () => void;
  onOpenAuth: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onPlaceOrder: (orderData: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    paymentMethod: 'card' | 'cod';
    discount: number;
    shipping: number;
  }) => Promise<ConfirmedOrder>;
}

const FREE_SHIPPING_THRESHOLD_INR = 1500;
const FLAT_SHIPPING_INR = 99;

export function CartDrawer({
  open,
  user,
  items,
  orders,
  onClose,
  onOpenAuth,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}: CartDrawerProps) {
  const [tab, setTab] = useState<'bag' | 'orders'>('bag');
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [latestOrder, setLatestOrder] = useState<ConfirmedOrder | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [formError, setFormError] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const shipping =
    subtotal >= FREE_SHIPPING_THRESHOLD_INR || subtotal === 0 ? 0 : FLAT_SHIPPING_INR;
  const total = Math.max(0, subtotal - discount + shipping);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - subtotal);

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'DG10') {
      setPromoApplied(true);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !customerPhone.trim() ||
      !shippingAddress.trim()
    ) {
      setFormError('Please fill in your name, email, phone, and shipping address.');
      return;
    }
    setFormError('');
    setPlacingOrder(true);
    try {
      const confirmed = await onPlaceOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod,
        discount,
        shipping,
      });
      setLatestOrder(confirmed);
      setStep('confirmed');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to confirm order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="DG Store Shopping Bag"
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E4E4DF] shadow-xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#E4E4DF] flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFEFE9]">
            <button
              type="button"
              onClick={() => {
                setTab('bag');
                if (step === 'confirmed') setStep('cart');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'bag'
                  ? 'bg-white text-[#111214] shadow-xs'
                  : 'text-[#52545C] hover:text-[#111214]'
              }`}
            >
              Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'orders'
                  ? 'bg-white text-[#111214] shadow-xs'
                  : 'text-[#52545C] hover:text-[#111214]'
              }`}
            >
              Orders ({orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-lg text-[#52545C] hover:bg-[#F7F7F5] hover:text-[#111214] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'orders' ? (
            <div className="space-y-4">
              {!user && (
                <div className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-[#52545C]">
                    Sign in to sync your orders across devices via Firebase.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-3 py-1.5 rounded-lg bg-[#111214] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {orders.length === 0 ? (
                <p className="text-sm text-[#52545C] py-8 text-center">
                  No orders placed yet. Customize a card or choose a kit from the catalog.
                </p>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.orderNumber}
                    className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-[#111214]">
                        {order.orderNumber}
                      </span>
                      <span className="font-medium text-emerald-700">{order.status}</span>
                    </div>
                    <p className="text-xs text-[#52545C]">
                      {order.customerName} ·{' '}
                      {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card / UPI'}
                    </p>
                    <div className="pt-2 border-t border-[#E4E4DF] flex items-center justify-between text-xs font-semibold text-[#111214]">
                      <span>{order.items.length} line item(s)</span>
                      <span className="font-mono tabular-nums">{formatInr(order.total)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : step === 'confirmed' && latestOrder ? (
            <div className="py-6 space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold">
                    Order {latestOrder.orderNumber} Confirmed
                  </h3>
                </div>
                <p className="mt-2 text-sm text-emerald-800">
                  Preparing NTAG215 encoding &amp; custom color printing for{' '}
                  <strong>{latestOrder.customerName}</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4DF] p-4 space-y-2 text-xs text-[#52545C]">
                <div className="flex justify-between">
                  <span>Shipping to</span>
                  <span className="text-[#111214] font-medium text-right max-w-[200px]">
                    {latestOrder.shippingAddress}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Method</span>
                  <span className="text-[#111214] font-medium">
                    {latestOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card / UPI'}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#EFEFE9] flex justify-between text-sm font-semibold text-[#111214]">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatInr(latestOrder.total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('cart');
                  onClose();
                }}
                className="w-full py-3 rounded-lg bg-[#111214] text-white text-sm font-semibold hover:bg-[#27292E] transition-colors cursor-pointer"
              >
                Continue Exploring DG Store
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#111214]">
                  Shipping &amp; Payment
                </h3>
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Back to Bag
                </button>
              </div>

              {!user && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-blue-900">
                  <span>Sign in to link this order to your account.</span>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="font-semibold text-blue-700 hover:underline shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111214]">Full Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#111214]">Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="aarav@business.in"
                    className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111214]">Phone</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111214]">
                  Delivery Address &amp; PIN Code
                </label>
                <textarea
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="12th Main Rd, Indiranagar, Bengaluru 560038"
                  className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#111214]">
                  Payment Method
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-[#E4E4DF] text-[#52545C]'
                    }`}
                  >
                    UPI / Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-[#E4E4DF] text-[#52545C]'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                </div>
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="font-display text-base font-semibold text-[#111214]">
                Your DG Store Bag is Empty
              </p>
              <p className="text-sm text-[#52545C]">
                Personalize a 3D NFC Review Card or add a hardware bundle from the catalog.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#F7F7F5] border border-[#E4E4DF] px-3.5 py-2.5 text-xs text-[#52545C]">
                {freeShippingRemaining === 0
                  ? 'Free express shipping across India unlocked on your order.'
                  : `Add ${formatInr(freeShippingRemaining)} more for free express shipping.`}
              </div>

              {items.map((item) => {
                const finishName = FINISH_SPECS[item.finish]?.name || item.finish;
                const langName =
                  LANGUAGE_PACKS[item.personalization.language]?.nativeLabel || 'English';
                const catLabel = resolveCategoryLabel(item.personalization);

                return (
                  <div
                    key={item.cartItemId}
                    className="rounded-xl border border-[#E4E4DF] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h4 className="font-display text-sm font-semibold text-[#111214]">
                          {item.title}
                        </h4>
                        <p className="text-xs text-[#52545C]">
                          {finishName} · {item.packLabel}
                        </p>
                        <p className="text-xs text-[#111214]">
                          Business: <strong>{item.personalization.businessName}</strong> ·{' '}
                          {catLabel}
                        </p>
                        <p className="font-mono text-[11px] text-[#52545C] break-all">
                          {item.personalization.reviewUrl}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-[#52545C]">
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-2.5 h-2.5 rounded-xs border border-black/15 inline-block"
                              style={{ backgroundColor: item.personalization.headerColor }}
                            />
                            <span className="font-mono">{item.personalization.headerColor}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-2.5 h-2.5 rounded-xs border border-black/15 inline-block"
                              style={{ backgroundColor: item.personalization.bodyColor }}
                            />
                            <span className="font-mono">{item.personalization.bodyColor}</span>
                          </span>
                          <span>{langName}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartItemId)}
                        aria-label={`Remove ${item.title}`}
                        className="p-1.5 rounded text-[#73757E] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#EFEFE9]">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4DF] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartItemId, -1)}
                          aria-label="Decrease quantity"
                          className="p-0.5 text-[#52545C] hover:text-[#111214] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="font-mono text-xs font-medium tabular-nums w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartItemId, 1)}
                          aria-label="Increase quantity"
                          className="p-0.5 text-[#52545C] hover:text-[#111214] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-semibold tabular-nums text-[#111214]">
                        {formatInr(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                );
              })}

              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (try DG10)"
                  className="flex-1 rounded-lg border border-[#D8D7D0] px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer"
                >
                  {promoApplied ? 'Applied' : 'Apply'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {tab === 'bag' && items.length > 0 && step !== 'confirmed' && (
          <div className="px-6 py-5 border-t border-[#E4E4DF] bg-[#F7F7F5] space-y-3">
            <div className="space-y-1.5 text-xs text-[#52545C]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#111214]">
                  {formatInr(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo (DG10)</span>
                  <span className="font-mono tabular-nums">-{formatInr(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#111214]">
                  {shipping === 0 ? 'Free' : formatInr(shipping)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E4E4DF] flex justify-between text-sm font-bold text-[#111214]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatInr(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Proceed to Checkout — {formatInr(total)}
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={placingOrder}
                className="w-full py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {placingOrder ? 'Confirming...' : `Confirm Order — ${formatInr(total)}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
