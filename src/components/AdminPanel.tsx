import { useMemo, useState } from 'react';
import { sendEmailVerification, signOut, User } from 'firebase/auth';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Layers,
  LogOut,
  MailCheck,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { CatalogProduct } from '../data/catalog';
import { auth } from '../firebase';
import { FINISH_SPECS, LANGUAGE_PACKS } from '../three/textures';
import { FinishId, FormFactorId } from '../three/types';
import {
  AdminOrderRecord,
  ContactStatus,
  ContactSubmissionRecord,
  CustomConfigRecord,
  TestimonialItem,
} from '../types/store';
import { formatInr } from '../utils/currency';

type AdminTab = 'orders' | 'requests' | 'testimonials' | 'products' | 'shopify';

interface AdminPanelProps {
  user: User;
  orders: AdminOrderRecord[];
  contacts: ContactSubmissionRecord[];
  customConfigs: CustomConfigRecord[];
  testimonials: TestimonialItem[];
  products: CatalogProduct[];
  firestoreError?: string;
  adminNotice?: { type: 'success' | 'warning'; message: string } | null;
  onDismissNotice?: () => void;
  onRefreshAuth?: () => Promise<void>;
  onExitAdmin: () => void;
  onUpdateOrderStatus: (orderId: string, status: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onUpdateContactStatus: (
    contactId: string,
    status: ContactStatus,
    adminNotes?: string
  ) => Promise<void>;
  onDeleteContact: (contactId: string) => Promise<void>;
  onDeleteTestimonial: (id: string) => Promise<void>;
  onSaveProduct: (product: CatalogProduct) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSyncSeedProducts: () => Promise<void>;
}

const ORDER_STATUS_OPTIONS = [
  'Preparing NFC Encoding',
  'Encoding Complete',
  'Printing & Quality Check',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

function downloadCsv(filename: string, rows: string[][]) {
  const escaped = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
  const blob = new Blob([escaped], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminPanel({
  user,
  orders,
  contacts,
  customConfigs,
  testimonials,
  products,
  firestoreError,
  adminNotice,
  onDismissNotice,
  onRefreshAuth,
  onExitAdmin,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateContactStatus,
  onDeleteContact,
  onDeleteTestimonial,
  onSaveProduct,
  onDeleteProduct,
  onSyncSeedProducts,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const [verificationSent, setVerificationSent] = useState(false);
  const [refreshingAuth, setRefreshingAuth] = useState(false);

  // Contact note drafting
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [productFormOpen, setProductFormOpen] = useState(false);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const openRequestsCount = useMemo(
    () => contacts.filter((c) => c.status !== 'resolved').length,
    [contacts]
  );

  const ratingStats = useMemo(() => {
    const count = testimonials.length;
    if (count === 0) {
      return {
        avg: '0.0',
        count: 0,
        breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, pct: 0 })),
      };
    }
    const sum = testimonials.reduce((acc, t) => acc + (t.rating || 5), 0);
    const breakdown = [5, 4, 3, 2, 1].map((stars) => {
      const c = testimonials.filter((t) => Math.round(t.rating || 5) === stars).length;
      return { stars, count: c, pct: Math.round((c / count) * 100) };
    });
    return {
      avg: (sum / count).toFixed(2),
      count,
      breakdown,
    };
  }, [testimonials]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.items.some((i) => i.personalization.businessName.toLowerCase().includes(q))
    );
  }, [orders, searchQuery]);

  const handleOpenNewProduct = () => {
    setEditingProduct({
      id: `dg-prod-${Date.now().toString(36)}`,
      sku: `DG-NFC-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'NFC Cards',
      tagline: '',
      price: 699,
      material: 'Precision Matte Composite',
      chipSpec: 'NTAG215 · 504 Bytes',
      image: '/assets/aistudio/Contactless_Google_Review_Card_Showcase_870ee274.png',
      formFactor: 'card',
      defaultFinish: 'ceramic',
      defaultHeaderColor: '#1A73E8',
      defaultBodyColor: '#FFFFFF',
      badge: '',
      active: true,
    });
    setProductFormOpen(true);
  };

  const handleProductFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    await onSaveProduct(editingProduct);
    setProductFormOpen(false);
    setEditingProduct(null);
  };

  const handleExportShopifyProductsCsv = () => {
    const headers = [
      'Handle',
      'Title',
      'Body (HTML)',
      'Vendor',
      'Product Category',
      'Type',
      'Published',
      'Variant SKU',
      'Variant Price',
      'Variant Inventory Tracker',
      'Variant Requires Shipping',
      'Status',
    ];
    const rows = products.map((p) => [
      p.id,
      p.name,
      `${p.tagline} (${p.material} | ${p.chipSpec})`,
      'DG Store',
      'Hardware > NFC Cards',
      p.category,
      p.active !== false ? 'TRUE' : 'FALSE',
      p.sku,
      String(p.price),
      'shopify',
      'TRUE',
      p.active !== false ? 'active' : 'draft',
    ]);
    downloadCsv('dg-store-shopify-products.csv', [headers, ...rows]);
  };

  const handleExportShopifyOrdersCsv = () => {
    const headers = [
      'Name',
      'Email',
      'Financial Status',
      'Fulfillment Status',
      'Currency',
      'Subtotal',
      'Shipping',
      'Taxes',
      'Total',
      'Discount Amount',
      'Lineitem quantity',
      'Lineitem name',
      'Lineitem price',
      'Lineitem sku',
      'Shipping Name',
      'Shipping Address1',
      'Shipping Phone',
      'Notes',
    ];
    const rows: string[][] = [];
    for (const o of orders) {
      for (const item of o.items) {
        const customNotes = `Biz: ${item.personalization.businessName} | Review: ${item.personalization.reviewUrl} | Header: ${item.personalization.headerColor} | Base: ${item.personalization.bodyColor} | Lang: ${item.personalization.language}`;
        rows.push([
          o.orderNumber,
          o.customerEmail,
          o.paymentMethod === 'cod' ? 'pending' : 'paid',
          o.status.toLowerCase().includes('delivered') ? 'fulfilled' : 'unfulfilled',
          'INR',
          String(o.subtotal),
          String(o.shipping),
          '0',
          String(o.total),
          String(o.discount),
          String(item.quantity),
          `${item.title} (${item.packLabel})`,
          String(item.unitPrice),
          item.sku,
          o.customerName,
          o.shippingAddress,
          o.customerPhone,
          customNotes,
        ]);
      }
    }
    downloadCsv('dg-store-shopify-orders.csv', [headers, ...rows]);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111214]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4E4DF]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Storefront</span>
            </button>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
              DG Store Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-[#52545C] font-mono">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#111214] hover:bg-[#F7F7F5] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-6 py-8 space-y-6">
        {/* Email verification notice if logged in via unverified email/password */}
        {!user.emailVerified && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs text-amber-950">
            <div>
              <strong>Verify your email to unlock full Firestore admin writes:</strong>{' '}
              Security rules require a verified email token (`email_verified == true`), or sign in
              via Google Gmail.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await sendEmailVerification(user);
                  setVerificationSent(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-900 text-white font-semibold cursor-pointer"
              >
                <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{verificationSent ? 'Email Sent' : 'Send Verification Link'}</span>
              </button>
              {onRefreshAuth && (
                <button
                  type="button"
                  disabled={refreshingAuth}
                  onClick={async () => {
                    setRefreshingAuth(true);
                    try {
                      await onRefreshAuth();
                    } finally {
                      setRefreshingAuth(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-950 font-semibold hover:bg-amber-100 cursor-pointer disabled:opacity-60"
                >
                  <span>{refreshingAuth ? 'Refreshing...' : 'Refresh Status'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {adminNotice && (
          <div
            role="status"
            className={`rounded-xl border px-5 py-3 flex items-center justify-between gap-4 text-xs ${
              adminNotice.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            }`}
          >
            <span className="font-medium leading-relaxed">{adminNotice.message}</span>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label="Dismiss notice"
                className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {firestoreError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900">
            <strong>Firestore Sync Notice:</strong>{' '}
            {firestoreError.includes('not enabled yet') ? (
              <span>
                The Cloud Firestore <span className="font-mono">(default)</span> database has not
                been created yet in Firebase project <span className="font-mono">dg-store-874a4</span>.
                Open Firebase Console → Firestore Database → <strong>Create database</strong>, then
                publish <span className="font-mono">firestore.rules</span>. Showing browser-saved
                records until then.
              </span>
            ) : (
              <span>
                Publish your updated <span className="font-mono">firestore.rules</span> in Firebase
                Console (<span className="font-mono">dg-store-874a4</span>) to stream cloud admin
                collections across all devices. Showing local &amp; cached records until synced.
              </span>
            )}
          </div>
        )}

        {/* Executive Overview KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#E4E4DF] bg-white p-5">
            <p className="text-xs font-medium text-[#52545C]">Total Orders &amp; Revenue</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111214]">
              {formatInr(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-[#52545C] tabular-nums">
              {orders.length} order(s) recorded
            </p>
          </div>

          <div className="rounded-xl border border-[#E4E4DF] bg-white p-5">
            <p className="text-xs font-medium text-[#52545C]">Customer Requests</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111214]">
              {contacts.length}
            </p>
            <p className="mt-1 text-xs text-[#52545C] tabular-nums">
              {openRequestsCount} open inquiry(s) · {customConfigs.length} saved card configs
            </p>
          </div>

          <div className="rounded-xl border border-[#E4E4DF] bg-white p-5">
            <p className="text-xs font-medium text-[#52545C]">
              Overall Card Rating (Platform)
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold tabular-nums text-[#111214]">
                {ratingStats.avg} ★
              </span>
              <span className="text-xs text-[#52545C] tabular-nums">
                / 5.00 ({ratingStats.count} reviews)
              </span>
            </div>
            <p className="mt-1 text-xs text-[#52545C]">Live average across NFC card reviews</p>
          </div>

          <div className="rounded-xl border border-[#E4E4DF] bg-white p-5">
            <p className="text-xs font-medium text-[#52545C]">Catalog Hardware</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111214]">
              {products.filter((p) => p.active !== false).length} / {products.length}
            </p>
            <p className="mt-1 text-xs text-[#52545C]">Active SKUs live on storefront</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4DF] pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
                {
                  id: 'requests',
                  label: `Requests & Specs (${contacts.length})`,
                  icon: MessageSquare,
                },
                {
                  id: 'testimonials',
                  label: `Testimonials (${testimonials.length})`,
                  icon: Star,
                },
                { id: 'products', label: `Products (${products.length})`, icon: Package },
                { id: 'shopify', label: 'Shopify Sync', icon: Store },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#111214] text-white'
                      : 'bg-white border border-[#E4E4DF] text-[#52545C] hover:text-[#111214]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'orders' && (
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order #, customer, business..."
                className="rounded-lg border border-[#D8D7D0] bg-white px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none w-56"
              />
              <button
                type="button"
                onClick={handleExportShopifyOrdersCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D7D0] bg-white text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Shopify Orders CSV</span>
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: ORDERS & CUSTOM NFC DETAILS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-[#E4E4DF] bg-white p-10 text-center text-sm text-[#52545C]">
                No orders match right now. Placed customer orders will appear here with full NFC
                encoding specifications.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const expanded = expandedOrderId === order.id;
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E4E4DF] bg-white overflow-hidden"
                  >
                    <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="font-mono font-bold text-sm text-[#111214]">
                            {order.orderNumber}
                          </span>
                          <span className="text-[#52545C]">·</span>
                          <span className="font-semibold text-[#111214]">
                            {order.customerName}
                          </span>
                          <span className="text-[#52545C]">·</span>
                          <span className="font-mono text-[#52545C]">{order.customerPhone}</span>
                          <span className="text-[#52545C]">·</span>
                          <span className="text-[#52545C]">{formatDateTime(order.createdAt)}</span>
                        </div>
                        <p className="text-xs text-[#52545C]">
                          {order.customerEmail} · {order.shippingAddress} ·{' '}
                          {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card / UPI'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <span className="font-mono text-base font-bold tabular-nums text-[#111214]">
                          {formatInr(order.total)}
                        </span>

                        <select
                          aria-label={`Order status for ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) => onUpdateOrderStatus(order.id, e.target.value)}
                          className="rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] px-3 py-1.5 text-xs font-medium text-[#111214] focus:border-blue-600 focus:outline-none"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(expanded ? '' : order.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-semibold text-[#111214] hover:bg-[#F7F7F5] cursor-pointer"
                        >
                          <span>{expanded ? 'Hide Details' : `Details (${order.items.length})`}</span>
                          {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteOrder(order.id)}
                          aria-label={`Delete order ${order.orderNumber}`}
                          className="p-2 rounded-lg text-[#73757E] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="px-5 pb-5 pt-4 border-t border-[#EFEFE9] bg-[#F7F7F5] space-y-3">
                        <p className="text-xs font-semibold text-[#111214]">
                          Custom NFC Production &amp; Encoding Specification
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {order.items.map((item) => {
                            const finishName = FINISH_SPECS[item.finish]?.name || item.finish;
                            const langLabel =
                              LANGUAGE_PACKS[item.personalization.language]?.label ||
                              item.personalization.language;
                            return (
                              <div
                                key={item.cartItemId}
                                className="rounded-lg border border-[#E4E4DF] bg-white p-4 text-xs space-y-1.5"
                              >
                                <div className="flex justify-between gap-2">
                                  <strong className="text-sm text-[#111214]">{item.title}</strong>
                                  <span className="font-mono font-semibold tabular-nums">
                                    Qty {item.quantity} × {formatInr(item.unitPrice)}
                                  </span>
                                </div>
                                <p className="text-[#52545C]">
                                  SKU: <span className="font-mono">{item.sku}</span> · Pack:{' '}
                                  {item.packLabel} · Finish: {finishName}
                                </p>
                                <p className="text-[#111214]">
                                  Business: <strong>{item.personalization.businessName}</strong> ·{' '}
                                  {item.personalization.customCategory ||
                                    item.personalization.category}
                                </p>
                                <p className="text-[#52545C]">
                                  Language: <strong className="text-[#111214]">{langLabel}</strong>
                                </p>
                                <p className="font-mono text-[11px] text-blue-700 break-all">
                                  Review URL: {item.personalization.reviewUrl}
                                </p>
                                <div className="flex items-center gap-4 pt-1">
                                  <span className="inline-flex items-center gap-1.5">
                                    <span
                                      className="w-3 h-3 rounded-xs border border-black/20"
                                      style={{ backgroundColor: item.personalization.headerColor }}
                                    />
                                    Header{' '}
                                    <span className="font-mono">
                                      {item.personalization.headerColor}
                                    </span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <span
                                      className="w-3 h-3 rounded-xs border border-black/20"
                                      style={{ backgroundColor: item.personalization.bodyColor }}
                                    />
                                    Base{' '}
                                    <span className="font-mono">
                                      {item.personalization.bodyColor}
                                    </span>
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: CUSTOMER REQUESTS & SAVED CONFIGS */}
        {activeTab === 'requests' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#111214]">
                Contact Us &amp; Bulk Order Requests ({contacts.length})
              </h2>

              {contacts.length === 0 ? (
                <div className="rounded-xl border border-[#E4E4DF] bg-white p-8 text-center text-sm text-[#52545C]">
                  No inquiries submitted yet. Contact Us &amp; bulk order requests appear here.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {contacts.map((c) => {
                    const noteValue = noteDrafts[c.id] ?? c.adminNotes ?? '';
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[#E4E4DF] bg-white p-5 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="text-sm font-bold text-[#111214]">
                                {c.fullName}
                              </span>
                              {c.businessName && (
                                <>
                                  <span className="text-[#52545C]">·</span>
                                  <span className="font-medium text-blue-700">
                                    {c.businessName}
                                  </span>
                                </>
                              )}
                              <span className="text-[#52545C]">·</span>
                              <span className="font-mono text-[#52545C]">
                                {formatDateTime(c.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#52545C]">
                              {c.email} · <span className="font-mono">{c.phone}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Request status for ${c.fullName}`}
                              value={c.status}
                              onChange={(e) =>
                                onUpdateContactStatus(
                                  c.id,
                                  e.target.value as ContactStatus,
                                  noteValue
                                )
                              }
                              className="rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] px-3 py-1.5 text-xs font-semibold text-[#111214] focus:border-blue-600 focus:outline-none"
                            >
                              <option value="new">New Request</option>
                              <option value="in_progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => onDeleteContact(c.id)}
                              aria-label={`Delete inquiry from ${c.fullName}`}
                              className="p-2 rounded-lg text-[#73757E] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <p className="rounded-lg bg-[#F7F7F5] border border-[#EFEFE9] p-3.5 text-sm text-[#111214]">
                          {c.message}
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                            }
                            placeholder="Internal admin follow-up note..."
                            className="flex-1 rounded-lg border border-[#D8D7D0] px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateContactStatus(c.id, c.status, noteValue)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#111214] text-white text-xs font-semibold hover:bg-[#27292E] cursor-pointer whitespace-nowrap"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Custom NFC Configurations Captured on Add to Bag */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#111214]">
                  Custom Card Configurations Queue ({customConfigs.length})
                </h2>
              </div>

              {customConfigs.length === 0 ? (
                <div className="rounded-xl border border-[#E4E4DF] bg-white p-6 text-sm text-[#52545C]">
                  Custom hardware builds added to bags appear here with full color, category, and
                  Google review link metadata.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customConfigs.map((cfg) => (
                    <div
                      key={cfg.id}
                      className="rounded-xl border border-[#E4E4DF] bg-white p-4 text-xs space-y-1.5"
                    >
                      <div className="flex justify-between gap-2">
                        <strong className="text-sm text-[#111214]">{cfg.businessName}</strong>
                        <span className="font-mono font-semibold text-[#111214]">
                          {formatInr(cfg.unitPriceInr)}
                        </span>
                      </div>
                      <p className="text-[#52545C]">
                        {cfg.productTitle} · {cfg.packLabel} · {cfg.materialType}
                      </p>
                      <p className="text-[#52545C]">
                        Category: <span className="text-[#111214]">{cfg.businessCategory}</span> ·
                        Language: <span className="text-[#111214]">{cfg.languageLabel}</span>
                      </p>
                      <p className="font-mono text-[11px] text-blue-700 break-all">
                        {cfg.googleReviewLink}
                      </p>
                      <div className="flex items-center gap-4 pt-1 text-[#52545C]">
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="w-3 h-3 rounded-xs border border-black/15"
                            style={{ backgroundColor: cfg.headerColorCode }}
                          />
                          Header {cfg.headerColorCode}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="w-3 h-3 rounded-xs border border-black/15"
                            style={{ backgroundColor: cfg.baseColorCode }}
                          />
                          Base {cfg.baseColorCode}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TESTIMONIALS MODERATION & AVERAGE PLATFORM RATING */}
        {activeTab === 'testimonials' && (
          <div className="space-y-6">
            {/* Platform Rating Summary Card */}
            <div className="rounded-xl border border-[#E4E4DF] bg-white p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 space-y-1">
                <p className="text-xs font-medium text-[#52545C]">
                  Overall Platform Card Rating
                </p>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-bold text-[#111214] tabular-nums">
                    {ratingStats.avg}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= Math.round(Number(ratingStats.avg))
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-[#D8D7D0]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#52545C] tabular-nums">
                  Calculated live across {ratingStats.count} published merchant reviews
                </p>
              </div>

              <div className="md:col-span-8 space-y-1.5">
                {ratingStats.breakdown.map((row) => (
                  <div key={row.stars} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-mono text-[#111214] tabular-nums">
                      {row.stars}★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#EFEFE9] overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-mono text-[#52545C] tabular-nums">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Review Moderation List */}
            <div className="space-y-3">
              {testimonials.length === 0 ? (
                <div className="rounded-xl border border-[#E4E4DF] bg-white p-8 text-center text-sm text-[#52545C]">
                  No testimonials active on the site.
                </div>
              ) : (
                testimonials.map((t, idx) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#E4E4DF] bg-white p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#111214]">
                          {idx === 0 ? 'Featured Latest' : `#${idx + 1}`}
                        </span>
                        <span className="text-[#52545C]">·</span>
                        <span className="font-semibold text-amber-600">{t.rating}.0 ★</span>
                        <span className="text-[#52545C]">·</span>
                        <span className="font-semibold text-[#111214]">{t.author}</span>
                        <span className="text-[#52545C]">
                          ({t.role}, {t.business})
                        </span>
                        <span className="text-[#52545C]">·</span>
                        <span className="text-[#52545C]">{t.hardwareUsed}</span>
                      </div>
                      <p className="text-sm text-[#111214] leading-relaxed">“{t.quote}”</p>
                      <p className="font-mono text-[11px] text-[#73757E]">
                        {formatDateTime(t.createdAt)} · Source: {t.source || 'featured'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteTestimonial(t.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Review</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PRODUCT CATALOG MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111214]">
                  Manage Storefront NFC Hardware Products
                </h2>
                <p className="text-xs text-[#52545C]">
                  Updates apply immediately to the live Storefront Catalog.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onSyncSeedProducts}
                  className="px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-white text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer"
                >
                  Sync Defaults to Firestore
                </button>
                <button
                  type="button"
                  onClick={handleExportShopifyProductsCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D7D0] bg-white text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Shopify Products CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNewProduct}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {productFormOpen && editingProduct && (
              <form
                onSubmit={handleProductFormSubmit}
                className="rounded-xl border border-[#D8D7D0] bg-white p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-[#111214]">
                  {products.some((p) => p.id === editingProduct.id)
                    ? `Edit ${editingProduct.name}`
                    : 'Create New Hardware Product'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111214]">Product Name</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      placeholder="Brushed Gold Steel NFC Card"
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">SKU</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.sku}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, sku: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">
                      Price (INR ₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={editingProduct.price}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          price: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">Category</label>
                    <select
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          category: e.target.value as CatalogProduct['category'],
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] bg-white px-3 py-2 text-sm"
                    >
                      <option value="NFC Cards">NFC Cards</option>
                      <option value="Counter Stands">Counter Stands</option>
                      <option value="Bundles">Bundles</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">
                      3D Form Factor
                    </label>
                    <select
                      value={editingProduct.formFactor}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          formFactor: e.target.value as FormFactorId,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] bg-white px-3 py-2 text-sm"
                    >
                      <option value="card">NFC Card</option>
                      <option value="stand">Countertop Standee</option>
                      <option value="combo">Standee + Card Bundle</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">
                      Default Material Finish
                    </label>
                    <select
                      value={editingProduct.defaultFinish}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          defaultFinish: e.target.value as FinishId,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] bg-white px-3 py-2 text-sm"
                    >
                      {(Object.keys(FINISH_SPECS) as FinishId[]).map((f) => (
                        <option key={f} value={f}>
                          {FINISH_SPECS[f].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">Material Spec</label>
                    <input
                      type="text"
                      value={editingProduct.material}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, material: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">Chip Spec</label>
                    <input
                      type="text"
                      value={editingProduct.chipSpec}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, chipSpec: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#111214]">
                      Highlight Label (Optional)
                    </label>
                    <input
                      type="text"
                      value={editingProduct.badge || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, badge: e.target.value })
                      }
                      placeholder="Most Popular / New Edition"
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-medium text-[#111214]">
                      Short Description / Tagline
                    </label>
                    <input
                      type="text"
                      value={editingProduct.tagline}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, tagline: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#111214] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.active !== false}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, active: e.target.checked })
                      }
                    />
                    <span>Visible on Storefront Catalog</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setProductFormOpen(false);
                        setEditingProduct(null);
                      }}
                      className="px-4 py-2 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#52545C] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                    >
                      Save Product
                    </button>
                  </div>
                </div>
              </form>
            )}

            {products.length === 0 ? (
              <div className="rounded-xl border border-[#E4E4DF] bg-white p-10 text-center space-y-3">
                <p className="text-sm text-[#52545C]">
                  No products are currently listed in the storefront catalog.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onSyncSeedProducts}
                    className="px-4 py-2 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer"
                  >
                    Restore Default Products
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenNewProduct}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map((prod) => (
                  <div
                    key={prod.id}
                    className="rounded-xl border border-[#E4E4DF] bg-white p-5 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#52545C]">
                        <span className="font-mono font-semibold text-[#111214]">{prod.sku}</span>
                        <span>·</span>
                        <span>{prod.category}</span>
                        <span>·</span>
                        <span
                          className={
                            prod.active !== false ? 'text-emerald-700 font-medium' : 'text-amber-700'
                          }
                        >
                          {prod.active !== false ? 'Live' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#111214]">
                        {prod.name}
                      </h3>
                      <p className="text-xs text-[#52545C]">{prod.tagline}</p>
                      <p className="font-mono text-sm font-bold tabular-nums text-[#111214] pt-1">
                        {formatInr(prod.price)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(prod);
                          setProductFormOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-semibold text-[#111214] hover:bg-[#F7F7F5] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveProduct({ ...prod, active: prod.active === false })
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#52545C] hover:text-[#111214] cursor-pointer"
                      >
                        {prod.active !== false ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingProduct?.id === prod.id) {
                            setProductFormOpen(false);
                            setEditingProduct(null);
                          }
                          void onDeleteProduct(prod.id);
                        }}
                        aria-label={`Delete ${prod.name}`}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SHOPIFY SYNC & MIGRATION WORKFLOW */}
        {activeTab === 'shopify' && (
          <div className="rounded-xl border border-[#E4E4DF] bg-white p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EFEFE9] pb-5">
              <div>
                <p className="text-xs font-medium text-[#52545C]">Shopify Fulfillment Bridge</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#111214]">
                  Manage DG Store Orders &amp; Catalog in Shopify
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportShopifyProductsCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D8D7D0] bg-[#F7F7F5] text-xs font-semibold text-[#111214] hover:bg-[#EFEFE9] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Products CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportShopifyOrdersCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111214] text-white text-xs font-semibold hover:bg-blue-600 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Orders CSV</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
              <div className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-5 space-y-2">
                <p className="font-display font-bold text-[#111214]">
                  01. Quick Start via CSV Export
                </p>
                <p className="text-xs text-[#52545C] leading-relaxed">
                  Download the Shopify-formatted Products &amp; Orders CSVs above and import them
                  into Shopify Admin under <strong>Products &gt; Import</strong> or{' '}
                  <strong>Orders</strong> to track dispatch &amp; courier labels immediately.
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-5 space-y-2">
                <p className="font-display font-bold text-[#111214]">
                  02. Live Checkout via Storefront API
                </p>
                <p className="text-xs text-[#52545C] leading-relaxed">
                  Keep this 3D configurator as your storefront frontend and create a Shopify Cart
                  via Storefront GraphQL passing <span className="font-mono">customAttributes</span>{' '}
                  (Business Name, Google Review Link, Hex Colors, Language, Material), then redirect
                  to Shopify Checkout for UPI/Razorpay/COD fulfillment.
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-5 space-y-2">
                <p className="font-display font-bold text-[#111214]">
                  03. Or Embed Inside Shopify Theme
                </p>
                <p className="text-xs text-[#52545C] leading-relaxed">
                  Create a Shopify Custom App &amp; Liquid section hosting the 3D configurator
                  directly on a Shopify product page, posting selections into Shopify{' '}
                  <span className="font-mono">/cart/add.js</span> as line-item properties.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#52545C]">
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Note: Storefront API checkout or Admin API order sync requires creating a Custom App
                in your Shopify Admin and storing the Shopify Admin access token safely in server-side
                secrets.
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
