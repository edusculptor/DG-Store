import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AboutAndContactSection } from './components/AboutAndContactSection';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { CatalogSection } from './components/CatalogSection';
import { CartDrawer } from './components/CartDrawer';
import { CustomizerSection } from './components/CustomizerSection';
import { FloatingTestimonialWidget } from './components/FloatingTestimonialWidget';
import { Header } from './components/Header';
import { NfcViewport } from './components/NfcViewport';
import { TestimonialsSection } from './components/TestimonialsSection';
import { WorkflowAndProofSection } from './components/WorkflowAndProofSection';
import {
  CATALOG_PRODUCTS,
  CatalogProduct,
  MERCHANT_TESTIMONIALS,
  PACK_TIERS,
  PackTier,
} from './data/catalog';
import { auth, isAdminAccount, testConnection } from './firebase';
import {
  deleteContactSubmissionFromFirestore,
  deleteOrderFromFirestore,
  deleteProductFromFirestore,
  deleteTestimonialFromFirestore,
  saveCustomCardConfigToFirestore,
  saveOrderToFirestore,
  saveProductToFirestore,
  submitTestimonialToFirestore,
  subscribeAllContactSubmissions,
  subscribeAllCustomConfigs,
  subscribeAllOrders,
  subscribeProducts,
  subscribeTestimonials,
  subscribeUserOrders,
  updateContactStatusInFirestore,
  updateOrderStatusInFirestore,
} from './services/firestoreService';
import { FINISH_SPECS } from './three/textures';
import {
  CameraPresetId,
  CardPersonalization,
  FinishId,
  FormFactorId,
} from './three/types';
import {
  AdminOrderRecord,
  CartItem,
  ConfirmedOrder,
  ContactStatus,
  ContactSubmissionRecord,
  CustomConfigRecord,
  TestimonialDraft,
  TestimonialItem,
} from './types/store';

const STORAGE_CART_KEY = 'dg_store_bag_v1';
const STORAGE_ORDERS_KEY = 'dg_store_orders_v1';
const STORAGE_CONTACTS_KEY = 'dg_store_contacts_v1';
const STORAGE_CONFIGS_KEY = 'dg_store_configs_v1';
const STORAGE_TESTIMONIALS_KEY = 'dg_store_testimonials_v1';
const STORAGE_DELETED_TESTIMONIALS_KEY = 'dg_store_deleted_testimonials_v1';
const STORAGE_PRODUCTS_KEY = 'dg_store_products_v1';
const STORAGE_DELETED_PRODUCTS_KEY = 'dg_store_deleted_products_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'store' | 'admin'>('store');

  const [finish, setFinish] = useState<FinishId>('ceramic');
  const [formFactor, setFormFactor] = useState<FormFactorId>('card');
  const [exploded, setExploded] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [tapSignal, setTapSignal] = useState<number>(0);
  const [tapSuccessBanner, setTapSuccessBanner] = useState<boolean>(false);

  const [personalization, setPersonalization] = useState<CardPersonalization>({
    businessName: 'Aura Roastery & Cafe',
    category: 'Specialty Coffee & Bakery',
    customCategory: '',
    reviewUrl: 'g.page/r/aura-roastery/review',
    language: 'en',
    headerColor: '#1A73E8',
    bodyColor: '#FFFFFF',
  });

  const [selectedPack, setSelectedPack] = useState<PackTier>(PACK_TIERS[1]);
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readJson<CartItem[]>(STORAGE_CART_KEY, [])
  );

  const [localOrders, setLocalOrders] = useState<ConfirmedOrder[]>(() =>
    readJson<ConfirmedOrder[]>(STORAGE_ORDERS_KEY, [])
  );
  const [userCloudOrders, setUserCloudOrders] = useState<ConfirmedOrder[]>([]);
  const [adminCloudOrders, setAdminCloudOrders] = useState<AdminOrderRecord[]>([]);

  const [localContacts, setLocalContacts] = useState<ContactSubmissionRecord[]>(() =>
    readJson<ContactSubmissionRecord[]>(STORAGE_CONTACTS_KEY, [])
  );
  const [adminCloudContacts, setAdminCloudContacts] = useState<ContactSubmissionRecord[]>([]);

  const [localConfigs, setLocalConfigs] = useState<CustomConfigRecord[]>(() =>
    readJson<CustomConfigRecord[]>(STORAGE_CONFIGS_KEY, [])
  );
  const [adminCloudConfigs, setAdminCloudConfigs] = useState<CustomConfigRecord[]>([]);

  const [localTestimonials, setLocalTestimonials] = useState<TestimonialItem[]>(() =>
    readJson<TestimonialItem[]>(STORAGE_TESTIMONIALS_KEY, [])
  );
  const [cloudTestimonials, setCloudTestimonials] = useState<TestimonialItem[]>([]);
  const [deletedTestimonialIds, setDeletedTestimonialIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_DELETED_TESTIMONIALS_KEY, [])
  );
  const [selectedTestimonialId, setSelectedTestimonialId] = useState<string>('');

  const [localProducts, setLocalProducts] = useState<CatalogProduct[]>(() =>
    readJson<CatalogProduct[]>(STORAGE_PRODUCTS_KEY, [])
  );
  const [cloudProducts, setCloudProducts] = useState<CatalogProduct[]>([]);
  const [deletedProductIds, setDeletedProductIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_DELETED_PRODUCTS_KEY, [])
  );

  const [adminFirestoreError, setAdminFirestoreError] = useState<string>('');
  const [adminNotice, setAdminNotice] = useState<{
    type: 'success' | 'warning';
    message: string;
  } | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState<number>(0);

  const allTestimonials = useMemo(() => {
    const deletedSet = new Set(deletedTestimonialIds);
    const byId = new Map<string, TestimonialItem>();
    for (const item of MERCHANT_TESTIMONIALS) {
      if (!deletedSet.has(item.id)) byId.set(item.id, item);
    }
    for (const item of localTestimonials) {
      if (!deletedSet.has(item.id)) byId.set(item.id, item);
    }
    for (const item of cloudTestimonials) {
      if (!deletedSet.has(item.id)) byId.set(item.id, item);
    }
    return Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localTestimonials, cloudTestimonials, deletedTestimonialIds]);

  const activeTestimonialId = useMemo(() => {
    if (
      selectedTestimonialId &&
      allTestimonials.some((t) => t.id === selectedTestimonialId)
    ) {
      return selectedTestimonialId;
    }
    return allTestimonials[0]?.id ?? '';
  }, [selectedTestimonialId, allTestimonials]);

  const managedProducts = useMemo(() => {
    const deletedSet = new Set(deletedProductIds);
    const byId = new Map<string, CatalogProduct>();
    for (const prod of CATALOG_PRODUCTS) {
      if (!deletedSet.has(prod.id)) byId.set(prod.id, { ...prod, active: true });
    }
    for (const prod of localProducts) {
      if (!deletedSet.has(prod.id)) byId.set(prod.id, prod);
    }
    for (const prod of cloudProducts) {
      if (!deletedSet.has(prod.id)) byId.set(prod.id, prod);
    }
    return Array.from(byId.values());
  }, [localProducts, cloudProducts, deletedProductIds]);

  const customerVisibleOrders = useMemo(() => {
    const byNum = new Map<string, ConfirmedOrder>();
    for (const o of localOrders) byNum.set(o.orderNumber, o);
    for (const o of userCloudOrders) byNum.set(o.orderNumber, o);
    return Array.from(byNum.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localOrders, userCloudOrders]);

  const adminOrders = useMemo(() => {
    const byNum = new Map<string, AdminOrderRecord>();
    for (const o of localOrders) {
      byNum.set(o.orderNumber, {
        ...o,
        id: o.orderNumber,
        userId: 'local',
        source: 'local',
      });
    }
    for (const o of adminCloudOrders) {
      byNum.set(o.orderNumber, o);
    }
    return Array.from(byNum.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localOrders, adminCloudOrders]);

  const adminContacts = useMemo(() => {
    const byId = new Map<string, ContactSubmissionRecord>();
    for (const c of localContacts) byId.set(c.id, c);
    for (const c of adminCloudContacts) byId.set(c.id, c);
    return Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localContacts, adminCloudContacts]);

  const adminConfigs = useMemo(() => {
    const byId = new Map<string, CustomConfigRecord>();
    for (const cfg of localConfigs) byId.set(cfg.id, cfg);
    for (const cfg of adminCloudConfigs) byId.set(cfg.id, cfg);
    return Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [localConfigs, adminCloudConfigs]);

  // Listen to Firebase Auth state and sync user + admin Firestore streams
  useEffect(() => {
    let unsubUserOrders: (() => void) | null = null;
    let unsubAdminOrders: (() => void) | null = null;
    let unsubAdminContacts: (() => void) | null = null;
    let unsubAdminConfigs: (() => void) | null = null;

    const cleanupStreams = () => {
      if (unsubUserOrders) {
        unsubUserOrders();
        unsubUserOrders = null;
      }
      if (unsubAdminOrders) {
        unsubAdminOrders();
        unsubAdminOrders = null;
      }
      if (unsubAdminContacts) {
        unsubAdminContacts();
        unsubAdminContacts = null;
      }
      if (unsubAdminConfigs) {
        unsubAdminConfigs();
        unsubAdminConfigs = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAdminFirestoreError('');
      cleanupStreams();

      if (!currentUser || !isAdminAccount(currentUser)) {
        setViewMode('store');
      }

      if (currentUser) {
        unsubUserOrders = subscribeUserOrders(currentUser, (cloudOrders) => {
          setUserCloudOrders(cloudOrders);
        });

        if (isAdminAccount(currentUser)) {
          unsubAdminOrders = subscribeAllOrders(
            (all) => setAdminCloudOrders(all),
            (err) => setAdminFirestoreError(err)
          );
          unsubAdminContacts = subscribeAllContactSubmissions(
            (all) => setAdminCloudContacts(all),
            (err) => setAdminFirestoreError(err)
          );
          unsubAdminConfigs = subscribeAllCustomConfigs(
            (all) => setAdminCloudConfigs(all),
            (err) => setAdminFirestoreError(err)
          );
        }
      } else {
        setUserCloudOrders([]);
        setAdminCloudOrders([]);
        setAdminCloudContacts([]);
        setAdminCloudConfigs([]);
      }
    });

    return () => {
      unsubAuth();
      cleanupStreams();
    };
  }, [authRefreshTick]);

  // Subscribe to public testimonials & catalog products and check Firestore health
  useEffect(() => {
    void testConnection().then((status) => {
      if (!status.connected && status.issue === 'database_missing_or_offline') {
        setAdminFirestoreError(
          'Firestore database (default) is not enabled yet for dg-store-874a4. Create the Firestore database in Firebase Console and publish firestore.rules to enable multi-device cloud sync.'
        );
      }
    });
    const unsubT = subscribeTestimonials((items) => setCloudTestimonials(items));
    const unsubP = subscribeProducts((items) => setCloudProducts(items));
    return () => {
      unsubT();
      unsubP();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(localOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [localOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONTACTS_KEY, JSON.stringify(localContacts));
    } catch {
      // Ignore storage quota errors
    }
  }, [localContacts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIGS_KEY, JSON.stringify(localConfigs));
    } catch {
      // Ignore storage quota errors
    }
  }, [localConfigs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TESTIMONIALS_KEY, JSON.stringify(localTestimonials));
    } catch {
      // Ignore storage quota errors
    }
  }, [localTestimonials]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_DELETED_TESTIMONIALS_KEY,
        JSON.stringify(deletedTestimonialIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [deletedTestimonialIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(localProducts));
    } catch {
      // Ignore storage quota errors
    }
  }, [localProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_DELETED_PRODUCTS_KEY,
        JSON.stringify(deletedProductIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [deletedProductIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  const handleSubmitTestimonial = async (draft: TestimonialDraft) => {
    const res = await submitTestimonialToFirestore(user, draft);
    setLocalTestimonials((prev) => [
      res.item,
      ...prev.filter((item) => item.id !== res.item.id),
    ]);
    setSelectedTestimonialId(res.item.id);
    setToastMessage(`Published review from ${res.item.business}`);
    return res;
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setToastMessage('Signed out of DG Store');
  };

  const handleTriggerTap = () => {
    setExploded(0);
    setCameraPreset('hero');
    setTapSuccessBanner(false);
    setTapSignal((s) => s + 1);
  };

  const handleAddConfiguredToBag = () => {
    const finishSpec = FINISH_SPECS[finish];
    const formFactorAddon = formFactor === 'stand' ? 500 : formFactor === 'combo' ? 1200 : 0;
    const unitPrice =
      selectedPack.price +
      (finishSpec.priceDelta + formFactorAddon) * selectedPack.multiplier;

    const title =
      formFactor === 'card'
        ? 'Custom Google Review NFC Card'
        : formFactor === 'stand'
        ? 'Upright Countertop NFC Standee'
        : 'Counter Standee & Table Tap Bundle';

    const cleanBiz = personalization.businessName.trim() || 'Your Business';
    const key = `${formFactor}-${finish}-${selectedPack.id}-${cleanBiz}-${personalization.language}-${personalization.headerColor}-${personalization.bodyColor}-${personalization.category}-${personalization.customCategory}`;

    const newItem: CartItem = {
      cartItemId: key,
      productId: `custom-${formFactor}`,
      title,
      sku: `DG-${formFactor.toUpperCase()}-${finish.toUpperCase()}`,
      finish,
      formFactor,
      packLabel: selectedPack.label,
      packMultiplier: selectedPack.multiplier,
      unitPrice,
      quantity: 1,
      personalization: { ...personalization, businessName: cleanBiz },
    };

    setCartItems((prev) => {
      const existing = prev.find((item) => item.cartItemId === key);
      if (existing) {
        return prev.map((item) =>
          item.cartItemId === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, newItem];
    });

    void saveCustomCardConfigToFirestore(user, newItem).then((record) => {
      setLocalConfigs((prev) => [record, ...prev.slice(0, 49)]);
    });

    setToastMessage(`Added ${selectedPack.label} (${finishSpec.name}) to bag`);
  };

  const handlePreviewIn3D = (product: CatalogProduct) => {
    setFormFactor(product.formFactor);
    setFinish(product.defaultFinish);
    if (product.defaultHeaderColor || product.defaultBodyColor) {
      setPersonalization((prev) => ({
        ...prev,
        headerColor: product.defaultHeaderColor ?? prev.headerColor,
        bodyColor: product.defaultBodyColor ?? prev.bodyColor,
      }));
    }
    setExploded(0);
    setCameraPreset('angle45');
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickAdd = (product: CatalogProduct) => {
    const cleanBiz = personalization.businessName.trim() || 'Your Business';
    const key = `${product.id}-${cleanBiz}-${personalization.language}-${personalization.headerColor}-${personalization.bodyColor}`;

    const newItem: CartItem = {
      cartItemId: key,
      productId: product.id,
      title: product.name,
      sku: product.sku,
      finish: product.defaultFinish,
      formFactor: product.formFactor,
      packLabel: 'Single Unit',
      packMultiplier: 1,
      unitPrice: product.price,
      quantity: 1,
      personalization: { ...personalization, businessName: cleanBiz },
      image: product.image,
    };

    setCartItems((prev) => {
      const existing = prev.find((item) => item.cartItemId === key);
      if (existing) {
        return prev.map((item) =>
          item.cartItemId === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, newItem];
    });

    void saveCustomCardConfigToFirestore(user, newItem).then((record) => {
      setLocalConfigs((prev) => [record, ...prev.slice(0, 49)]);
    });

    setToastMessage(`Added ${product.name} to bag`);
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const handlePlaceOrder = async (orderData: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    paymentMethod: 'card' | 'cod';
    discount: number;
    shipping: number;
  }): Promise<ConfirmedOrder> => {
    const subtotal = cartItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const total = Math.max(0, subtotal - orderData.discount + orderData.shipping);
    const num = Math.floor(1000 + Math.random() * 9000);

    const confirmed: ConfirmedOrder = {
      orderNumber: `#DG-${num}`,
      createdAt: new Date().toISOString(),
      customerName: orderData.customerName,
      customerEmail: orderData.customerEmail,
      customerPhone: orderData.customerPhone,
      shippingAddress: orderData.shippingAddress,
      paymentMethod: orderData.paymentMethod,
      items: [...cartItems],
      subtotal,
      discount: orderData.discount,
      shipping: orderData.shipping,
      total,
      status: 'Preparing NFC Encoding',
    };

    await saveOrderToFirestore(user, confirmed);

    setLocalOrders((prev) => [confirmed, ...prev]);
    setCartItems([]);
    return confirmed;
  };

  // Admin handlers
  const explainAdminSyncWarning = (actionLabel: string, err?: string) => {
    const cleanErr = (err || '').toLowerCase();
    if (cleanErr.includes('permission') || cleanErr.includes('insufficient')) {
      return `${actionLabel} on this browser, but Firestore denied cloud sync (insufficient permissions). Ensure your admin email is verified (or sign in via Google) and publish the updated firestore.rules in Firebase Console.`;
    }
    return `${actionLabel} locally, but cloud sync returned: ${err || 'network unavailable'}.`;
  };

  const handleRefreshAdminAuth = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    setAuthRefreshTick((n) => n + 1);
    setAdminNotice({
      type: auth.currentUser.emailVerified ? 'success' : 'warning',
      message: auth.currentUser.emailVerified
        ? 'Email verified! Admin Firestore permissions refreshed.'
        : 'Email still marked unverified by Firebase Auth. Check your inbox verification link or sign in with Google.',
    });
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    setLocalOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderId || `local-${o.orderNumber}` === orderId
          ? { ...o, status }
          : o
      )
    );
    setAdminCloudOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    const res = await updateOrderStatusInFirestore(orderId, status);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Order status updated', res.error),
      });
    } else {
      setAdminNotice({ type: 'success', message: `Order status updated to "${status}".` });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setLocalOrders((prev) => prev.filter((o) => o.orderNumber !== orderId));
    setAdminCloudOrders((prev) => prev.filter((o) => o.id !== orderId));
    const res = await deleteOrderFromFirestore(orderId);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Order removed', res.error),
      });
    } else {
      setAdminNotice({ type: 'success', message: 'Order deleted.' });
    }
  };

  const handleUpdateContactStatus = async (
    contactId: string,
    status: ContactStatus,
    adminNotes?: string
  ) => {
    setLocalContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, status, adminNotes } : c))
    );
    setAdminCloudContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, status, adminNotes } : c))
    );
    const res = await updateContactStatusInFirestore(contactId, status, adminNotes);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Inquiry updated', res.error),
      });
    } else {
      setAdminNotice({ type: 'success', message: 'Customer inquiry updated.' });
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    const isLocalOnly = !adminCloudContacts.some((c) => c.id === contactId);
    setLocalContacts((prev) => prev.filter((c) => c.id !== contactId));
    setAdminCloudContacts((prev) => prev.filter((c) => c.id !== contactId));
    if (isLocalOnly) {
      setAdminNotice({ type: 'success', message: 'Inquiry deleted.' });
      return;
    }
    const res = await deleteContactSubmissionFromFirestore(contactId);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Inquiry removed', res.error),
      });
    } else {
      setAdminNotice({ type: 'success', message: 'Inquiry deleted from Firestore.' });
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    const isCloudItem = cloudTestimonials.some((t) => t.id === id);
    const isLocalOrSeedOnly =
      !isCloudItem &&
      (id.startsWith('seed-') ||
        localTestimonials.find((t) => t.id === id)?.source === 'local');

    // Immediately remove from UI and persist tombstone so storefront & average rating update at once
    const nextDeleted = deletedTestimonialIds.includes(id)
      ? deletedTestimonialIds
      : [...deletedTestimonialIds, id];
    setDeletedTestimonialIds(nextDeleted);
    setLocalTestimonials((prev) => prev.filter((t) => t.id !== id));
    setCloudTestimonials((prev) => prev.filter((t) => t.id !== id));
    if (selectedTestimonialId === id) {
      setSelectedTestimonialId('');
    }
    try {
      localStorage.setItem(STORAGE_DELETED_TESTIMONIALS_KEY, JSON.stringify(nextDeleted));
    } catch {
      // Ignore storage quota errors
    }

    if (isLocalOrSeedOnly) {
      setAdminNotice({
        type: 'success',
        message: 'Testimonial deleted from storefront and average rating recalculated.',
      });
      return;
    }

    const res = await deleteTestimonialFromFirestore(id);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Testimonial removed', res.error),
      });
    } else {
      setAdminNotice({
        type: 'success',
        message: 'Testimonial deleted from Firestore and storefront.',
      });
    }
  };

  const handleSaveProduct = async (product: CatalogProduct) => {
    const nextDeleted = deletedProductIds.filter((id) => id !== product.id);
    setDeletedProductIds(nextDeleted);
    setLocalProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) return prev.map((p) => (p.id === product.id ? product : p));
      return [product, ...prev];
    });
    const res = await saveProductToFirestore(product);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning(`Saved "${product.name}"`, res.error),
      });
    } else {
      setAdminNotice({
        type: 'success',
        message: `Saved "${product.name}" to live catalog and Firestore.`,
      });
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const isCloudProduct = cloudProducts.some((p) => p.id === productId);
    const isSeedOnly = !isCloudProduct && CATALOG_PRODUCTS.some((p) => p.id === productId);

    // Immediately remove from UI and persist tombstone so catalog updates at once
    const nextDeleted = deletedProductIds.includes(productId)
      ? deletedProductIds
      : [...deletedProductIds, productId];
    setDeletedProductIds(nextDeleted);
    setLocalProducts((prev) => prev.filter((p) => p.id !== productId));
    setCloudProducts((prev) => prev.filter((p) => p.id !== productId));
    try {
      localStorage.setItem(STORAGE_DELETED_PRODUCTS_KEY, JSON.stringify(nextDeleted));
    } catch {
      // Ignore storage quota errors
    }

    if (isSeedOnly) {
      setAdminNotice({
        type: 'success',
        message: 'Product removed from the live storefront catalog.',
      });
      return;
    }

    const res = await deleteProductFromFirestore(productId);
    if (!res.ok) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Product removed', res.error),
      });
    } else {
      setAdminNotice({
        type: 'success',
        message: 'Product deleted from Firestore and storefront catalog.',
      });
    }
  };

  const handleSyncSeedProducts = async () => {
    const seedIds = new Set(CATALOG_PRODUCTS.map((p) => p.id));
    setDeletedProductIds((prev) => prev.filter((id) => !seedIds.has(id)));
    let failedError = '';
    for (const prod of CATALOG_PRODUCTS) {
      const res = await saveProductToFirestore({ ...prod, active: true });
      if (!res.ok && !failedError) {
        failedError = res.error || 'Sync error';
      }
    }
    if (failedError) {
      setAdminNotice({
        type: 'warning',
        message: explainAdminSyncWarning('Restored starter catalog', failedError),
      });
    } else {
      setAdminNotice({
        type: 'success',
        message: 'Default hardware lineup synced to Firestore.',
      });
    }
  };

  const isAdmin = isAdminAccount(user);

  if (viewMode === 'admin' && user && isAdmin) {
    return (
      <AdminPanel
        user={user}
        orders={adminOrders}
        contacts={adminContacts}
        customConfigs={adminConfigs}
        testimonials={allTestimonials}
        products={managedProducts}
        firestoreError={adminFirestoreError}
        adminNotice={adminNotice}
        onDismissNotice={() => setAdminNotice(null)}
        onRefreshAuth={handleRefreshAdminAuth}
        onExitAdmin={() => setViewMode('store')}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onDeleteOrder={handleDeleteOrder}
        onUpdateContactStatus={handleUpdateContactStatus}
        onDeleteContact={handleDeleteContact}
        onDeleteTestimonial={handleDeleteTestimonial}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onSyncSeedProducts={handleSyncSeedProducts}
      />
    );
  }

  const bagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#111214]">
      <Header
        bagCount={bagCount}
        isAdmin={isAdmin}
        onOpenBag={() => setBagOpen(true)}
        onOpenAdmin={() => setViewMode('admin')}
      />

      <main className="flex-1">
        <NfcViewport
          finish={finish}
          formFactor={formFactor}
          personalization={personalization}
          exploded={exploded}
          cameraPreset={cameraPreset}
          tapSignal={tapSignal}
          onFinishChange={setFinish}
          onFormFactorChange={setFormFactor}
          onPersonalizationChange={setPersonalization}
          onExplodedChange={setExploded}
          onCameraPresetChange={setCameraPreset}
          onTriggerTap={handleTriggerTap}
          onTapDetected={() => setTapSuccessBanner(true)}
        />

        <CustomizerSection
          user={user}
          finish={finish}
          formFactor={formFactor}
          personalization={personalization}
          selectedPack={selectedPack}
          tapSuccessBanner={tapSuccessBanner}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
          onFinishChange={setFinish}
          onFormFactorChange={setFormFactor}
          onPersonalizationChange={setPersonalization}
          onPackChange={setSelectedPack}
          onTriggerTap={handleTriggerTap}
          onAddConfiguredToBag={handleAddConfiguredToBag}
        />

        <CatalogSection
          products={managedProducts}
          onPreviewIn3D={handlePreviewIn3D}
          onQuickAdd={handleQuickAdd}
        />

        <WorkflowAndProofSection />

        <TestimonialsSection
          user={user}
          testimonials={allTestimonials}
          activeId={activeTestimonialId}
          onSelectActive={setSelectedTestimonialId}
          onSelectLatest={() => {
            if (allTestimonials[0]) {
              setSelectedTestimonialId(allTestimonials[0].id);
            }
          }}
          onSubmitTestimonial={handleSubmitTestimonial}
        />

        <AboutAndContactSection
          user={user}
          onContactSubmitted={(record) =>
            setLocalContacts((prev) => [record, ...prev.filter((c) => c.id !== record.id)])
          }
        />
      </main>

      <footer className="bg-white py-10 px-6 pb-20 sm:pb-10">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52545C]">
          <div>
            <span className="font-display font-bold text-[#111214]">DG Store</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Contactless Google Review NFC Hardware (INR)</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#studio" className="hover:text-[#111214]">3D Studio</a>
            <a href="#catalog" className="hover:text-[#111214]">Catalog</a>
            <a href="#reviews" className="hover:text-[#111214]">Reviews</a>
            <a href="#about" className="hover:text-[#111214]">About Us</a>
            <a href="#contact" className="hover:text-[#111214]">Contact Us</a>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewMode('admin')}
                className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Admin
              </button>
            )}
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hover:text-[#111214] cursor-pointer"
            >
              {user ? 'Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-16 right-5 z-40 rounded-lg bg-[#111214] text-white px-4 py-2.5 text-xs font-medium shadow-lg flex items-center gap-3"
        >
          <span>{toastMessage}</span>
          {toastMessage.toLowerCase().includes('bag') ? (
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
            >
              View Bag
            </button>
          ) : toastMessage.includes('Published review') ? (
            <button
              type="button"
              onClick={() =>
                document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
            >
              View Review
            </button>
          ) : null}
        </div>
      )}

      <FloatingTestimonialWidget
        user={user}
        onSubmitTestimonial={handleSubmitTestimonial}
      />

      <CartDrawer
        open={bagOpen}
        user={user}
        items={cartItems}
        orders={customerVisibleOrders}
        onClose={() => setBagOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(signedInUser) => {
          if (isAdminAccount(signedInUser)) {
            setViewMode('admin');
          }
        }}
      />
    </div>
  );
}
