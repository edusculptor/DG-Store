import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CatalogProduct } from '../data/catalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { FINISH_SPECS, LANGUAGE_PACKS, resolveCategoryLabel } from '../three/textures';
import {
  AdminOrderRecord,
  CartItem,
  ConfirmedOrder,
  ContactStatus,
  ContactSubmissionRecord,
  CustomConfigRecord,
  TestimonialDraft,
  TestimonialItem,
} from '../types/store';

function createDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export interface FirestoreActionResult {
  ok: boolean;
  error?: string;
}

async function withFirestoreTimeout<T>(promise: Promise<T>, timeoutMs = 3500): Promise<T> {
  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(new Error('Firestore request timed out (client offline or database not yet created).'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) window.clearTimeout(timerId);
  }
}

export interface ContactSubmissionPayload {
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  message: string;
}

export async function submitContactFormToFirestore(
  user: User | null,
  payload: ContactSubmissionPayload
): Promise<{ record: ContactSubmissionRecord; syncedToCloud: boolean }> {
  const docId = createDocId('contact');
  const path = `contactSubmissions/${docId}`;
  const cleanFullName = payload.fullName.trim().slice(0, 120);
  const cleanEmail = payload.email.trim().slice(0, 160);
  const cleanPhone = payload.phone.trim().slice(0, 32);
  const cleanBiz = payload.businessName.trim().slice(0, 120);
  const cleanMsg = payload.message.trim().slice(0, 2000);
  const nowIso = new Date().toISOString();

  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'contactSubmissions', docId), {
        userId: user?.uid ?? 'guest',
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        businessName: cleanBiz,
        message: cleanMsg,
        status: 'new',
        createdAt: serverTimestamp(),
      })
    );
    return {
      record: {
        id: docId,
        userId: user?.uid ?? 'guest',
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        businessName: cleanBiz,
        message: cleanMsg,
        status: 'new',
        createdAt: nowIso,
        source: 'cloud',
      },
      syncedToCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return {
      record: {
        id: docId,
        userId: user?.uid ?? 'guest',
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        businessName: cleanBiz,
        message: cleanMsg,
        status: 'new',
        createdAt: nowIso,
        source: 'local',
      },
      syncedToCloud: false,
    };
  }
}

export async function saveCustomCardConfigToFirestore(
  user: User | null,
  item: CartItem
): Promise<CustomConfigRecord> {
  const docId = createDocId('cfg');
  const path = `customCardConfigs/${docId}`;
  const finishSpec = FINISH_SPECS[item.finish];
  const langPack = LANGUAGE_PACKS[item.personalization.language];
  const nowIso = new Date().toISOString();

  const materialType = `${finishSpec?.name || item.finish} (${finishSpec?.materialLabel || 'Composite'})`.slice(0, 120);
  const businessCategory = resolveCategoryLabel(item.personalization).slice(0, 120);
  const languageLabel = (langPack?.label || item.personalization.language).slice(0, 40);

  const record: CustomConfigRecord = {
    id: docId,
    userId: user?.uid ?? 'guest',
    userEmail: user?.email ?? '',
    productTitle: item.title.slice(0, 160),
    sku: item.sku.slice(0, 64),
    formFactor: item.formFactor,
    materialType,
    finishId: item.finish,
    businessName: item.personalization.businessName.slice(0, 120),
    businessCategory,
    googleReviewLink: (item.personalization.reviewUrl || '').slice(0, 300),
    headerColorCode: item.personalization.headerColor.slice(0, 16),
    baseColorCode: item.personalization.bodyColor.slice(0, 16),
    languageCode: item.personalization.language.slice(0, 16),
    languageLabel,
    packLabel: item.packLabel.slice(0, 64),
    packQuantity: item.packMultiplier,
    unitPriceInr: item.unitPrice,
    createdAt: nowIso,
    source: 'local',
  };

  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'customCardConfigs', docId), {
        userId: record.userId,
        userEmail: record.userEmail,
        productTitle: record.productTitle,
        sku: record.sku,
        formFactor: record.formFactor,
        materialType: record.materialType,
        finishId: record.finishId,
        businessName: record.businessName,
        businessCategory: record.businessCategory,
        googleReviewLink: record.googleReviewLink,
        headerColorCode: record.headerColorCode,
        baseColorCode: record.baseColorCode,
        languageCode: record.languageCode,
        languageLabel: record.languageLabel,
        packLabel: record.packLabel,
        packQuantity: record.packQuantity,
        unitPriceInr: record.unitPriceInr,
        createdAt: serverTimestamp(),
      })
    );
    return { ...record, source: 'cloud' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return record;
  }
}

export async function saveOrderToFirestore(
  user: User | null,
  order: ConfirmedOrder
): Promise<{ id: string; syncedToCloud: boolean }> {
  const docId = createDocId('order');
  const path = `orders/${docId}`;

  const mappedItems = order.items.slice(0, 30).map((item) => {
    const finishSpec = FINISH_SPECS[item.finish];
    const langPack = LANGUAGE_PACKS[item.personalization.language];
    return {
      productId: item.productId,
      title: item.title,
      sku: item.sku,
      formFactor: item.formFactor,
      materialType: `${finishSpec?.name || item.finish} (${finishSpec?.materialLabel || 'Composite'})`,
      finishId: item.finish,
      packLabel: item.packLabel,
      quantity: item.quantity,
      unitPriceInr: item.unitPrice,
      businessName: item.personalization.businessName,
      businessCategory: resolveCategoryLabel(item.personalization),
      googleReviewLink: item.personalization.reviewUrl,
      headerColorCode: item.personalization.headerColor,
      baseColorCode: item.personalization.bodyColor,
      languageCode: item.personalization.language,
      languageLabel: langPack?.label || item.personalization.language,
    };
  });

  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'orders', docId), {
        orderNumber: order.orderNumber.slice(0, 32),
        userId: user?.uid ?? 'guest',
        customerName: order.customerName.slice(0, 120),
        customerEmail: order.customerEmail.slice(0, 160),
        customerPhone: order.customerPhone.slice(0, 32),
        shippingAddress: order.shippingAddress.slice(0, 400),
        paymentMethod: order.paymentMethod,
        currency: 'INR',
        subtotalInr: order.subtotal,
        discountInr: order.discount,
        shippingInr: order.shipping,
        totalInr: order.total,
        status: order.status.slice(0, 64),
        items: mappedItems,
        createdAt: serverTimestamp(),
      })
    );
    return { id: docId, syncedToCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return { id: docId, syncedToCloud: false };
  }
}

function mapDocToOrder(dId: string, data: Record<string, unknown>): AdminOrderRecord {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: CartItem[] = rawItems.map((it: Record<string, unknown>, idx: number) => ({
    cartItemId: `${dId}-${idx}`,
    productId: String(it.productId || 'custom'),
    title: String(it.title || 'NFC Hardware'),
    sku: String(it.sku || 'DG-NFC'),
    finish: (it.finishId as CartItem['finish']) || 'ceramic',
    formFactor: (it.formFactor as CartItem['formFactor']) || 'card',
    packLabel: String(it.packLabel || 'Single Unit'),
    packMultiplier: 1,
    unitPrice: Number(it.unitPriceInr || 0),
    quantity: Number(it.quantity || 1),
    personalization: {
      businessName: String(it.businessName || ''),
      category: String(it.businessCategory || ''),
      customCategory: '',
      reviewUrl: String(it.googleReviewLink || ''),
      language: (it.languageCode as CartItem['personalization']['language']) || 'en',
      headerColor: String(it.headerColorCode || '#1A73E8'),
      bodyColor: String(it.baseColorCode || '#FFFFFF'),
    },
  }));

  const createdRaw = data.createdAt as { toDate?: () => Date } | undefined;

  return {
    id: dId,
    userId: String(data.userId || 'guest'),
    orderNumber: String(data.orderNumber || '#DG'),
    createdAt:
      typeof createdRaw?.toDate === 'function'
        ? createdRaw.toDate().toISOString()
        : new Date().toISOString(),
    customerName: String(data.customerName || ''),
    customerEmail: String(data.customerEmail || ''),
    customerPhone: String(data.customerPhone || ''),
    shippingAddress: String(data.shippingAddress || ''),
    paymentMethod: data.paymentMethod === 'cod' ? 'cod' : 'card',
    items,
    subtotal: Number(data.subtotalInr || 0),
    discount: Number(data.discountInr || 0),
    shipping: Number(data.shippingInr || 0),
    total: Number(data.totalInr || 0),
    status: String(data.status || 'Confirmed'),
    source: 'cloud',
  };
}

export function subscribeUserOrders(
  user: User,
  onOrders: (orders: ConfirmedOrder[]) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), where('userId', '==', user.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map((d) => mapDocToOrder(d.id, d.data()));
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onOrders(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeAllOrders(
  onOrders: (orders: AdminOrderRecord[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map((d) => mapDocToOrder(d.id, d.data()));
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onOrders(mapped);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, 'orders');
      if (onError) onError(info.error);
    }
  );
}

export function subscribeAllContactSubmissions(
  onContacts: (items: ContactSubmissionRecord[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const q = query(collection(db, 'contactSubmissions'));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: ContactSubmissionRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdIso =
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: d.id,
          userId: String(data.userId || 'guest'),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          phone: String(data.phone || ''),
          businessName: String(data.businessName || ''),
          message: String(data.message || ''),
          status:
            data.status === 'in_progress' || data.status === 'resolved'
              ? data.status
              : 'new',
          adminNotes: data.adminNotes ? String(data.adminNotes) : undefined,
          createdAt: createdIso,
          source: 'cloud',
        };
      });
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onContacts(mapped);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, 'contactSubmissions');
      if (onError) onError(info.error);
    }
  );
}

export function subscribeAllCustomConfigs(
  onConfigs: (items: CustomConfigRecord[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const q = query(collection(db, 'customCardConfigs'));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: CustomConfigRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdIso =
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: d.id,
          userId: String(data.userId || 'guest'),
          userEmail: String(data.userEmail || ''),
          productTitle: String(data.productTitle || ''),
          sku: String(data.sku || ''),
          formFactor: (data.formFactor as CustomConfigRecord['formFactor']) || 'card',
          materialType: String(data.materialType || ''),
          finishId: (data.finishId as CustomConfigRecord['finishId']) || 'ceramic',
          businessName: String(data.businessName || ''),
          businessCategory: String(data.businessCategory || ''),
          googleReviewLink: String(data.googleReviewLink || ''),
          headerColorCode: String(data.headerColorCode || '#1A73E8'),
          baseColorCode: String(data.baseColorCode || '#FFFFFF'),
          languageCode: String(data.languageCode || 'en'),
          languageLabel: String(data.languageLabel || 'English'),
          packLabel: String(data.packLabel || 'Single Unit'),
          packQuantity: Number(data.packQuantity || 1),
          unitPriceInr: Number(data.unitPriceInr || 0),
          createdAt: createdIso,
          source: 'cloud',
        };
      });
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onConfigs(mapped);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, 'customCardConfigs');
      if (onError) onError(info.error);
    }
  );
}

export async function updateContactStatusInFirestore(
  id: string,
  status: ContactStatus,
  adminNotes?: string
): Promise<FirestoreActionResult> {
  const path = `contactSubmissions/${id}`;
  try {
    const payload: Record<string, string> = { status };
    if (typeof adminNotes === 'string') {
      payload.adminNotes = adminNotes.slice(0, 500);
    }
    await withFirestoreTimeout(updateDoc(doc(db, 'contactSubmissions', id), payload));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.UPDATE, path);
    return { ok: false, error: info.error };
  }
}

export async function deleteContactSubmissionFromFirestore(
  id: string
): Promise<FirestoreActionResult> {
  const docId = id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `contactSubmissions/${docId}`;
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'contactSubmissions', docId)));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.DELETE, path);
    return { ok: false, error: info.error };
  }
}

export async function updateOrderStatusInFirestore(
  id: string,
  status: string
): Promise<FirestoreActionResult> {
  if (id.startsWith('#') || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return { ok: true };
  }
  const path = `orders/${id}`;
  try {
    await withFirestoreTimeout(updateDoc(doc(db, 'orders', id), { status: status.slice(0, 64) }));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.UPDATE, path);
    return { ok: false, error: info.error };
  }
}

export async function deleteOrderFromFirestore(
  id: string
): Promise<FirestoreActionResult> {
  if (id.startsWith('#') || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return { ok: true };
  }
  const path = `orders/${id}`;
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'orders', id)));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.DELETE, path);
    return { ok: false, error: info.error };
  }
}

export async function submitTestimonialToFirestore(
  user: User | null,
  draft: TestimonialDraft
): Promise<{ item: TestimonialItem; syncedToCloud: boolean }> {
  const docId = createDocId('review');
  const path = `testimonials/${docId}`;
  const cleanAuthor = draft.author.trim().slice(0, 120);
  const cleanRole = draft.role.trim().slice(0, 80) || 'Verified Customer';
  const cleanBusiness = draft.business.trim().slice(0, 120);
  const cleanQuote = draft.quote.trim().slice(0, 800);
  const cleanHardware = draft.hardwareUsed.trim().slice(0, 80) || 'Custom Google Review NFC Card';
  const cleanMetric = (draft.metric || '').trim().slice(0, 80);
  const safeRating = Math.min(5, Math.max(1, Math.round(draft.rating)));
  const nowIso = new Date().toISOString();

  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'testimonials', docId), {
        userId: user?.uid ?? 'guest',
        author: cleanAuthor,
        role: cleanRole,
        business: cleanBusiness,
        quote: cleanQuote,
        hardwareUsed: cleanHardware,
        metric: cleanMetric || `${safeRating}.0 ★ Verified Customer Review`,
        rating: safeRating,
        createdAt: serverTimestamp(),
      })
    );
    return {
      item: {
        id: docId,
        author: cleanAuthor,
        role: cleanRole,
        business: cleanBusiness,
        quote: cleanQuote,
        hardwareUsed: cleanHardware,
        metric: cleanMetric || `${safeRating}.0 ★ Verified Customer Review`,
        rating: safeRating,
        createdAt: nowIso,
        source: 'cloud',
      },
      syncedToCloud: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return {
      item: {
        id: docId,
        author: cleanAuthor,
        role: cleanRole,
        business: cleanBusiness,
        quote: cleanQuote,
        hardwareUsed: cleanHardware,
        metric: cleanMetric || `${safeRating}.0 ★ Customer Review`,
        rating: safeRating,
        createdAt: nowIso,
        source: 'local',
      },
      syncedToCloud: false,
    };
  }
}

export async function deleteTestimonialFromFirestore(
  id: string
): Promise<FirestoreActionResult> {
  const docId = id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `testimonials/${docId}`;
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'testimonials', docId)));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.DELETE, path);
    return { ok: false, error: info.error };
  }
}

export function subscribeTestimonials(
  onTestimonials: (items: TestimonialItem[]) => void
): Unsubscribe {
  const q = query(collection(db, 'testimonials'));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: TestimonialItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdIso =
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
        return {
          id: d.id,
          author: String(data.author || 'Customer'),
          role: String(data.role || 'Business Owner'),
          business: String(data.business || 'DG Store Merchant'),
          quote: String(data.quote || ''),
          rating: Number(data.rating || 5),
          hardwareUsed: String(data.hardwareUsed || 'Custom Google Review NFC Card'),
          metric: data.metric ? String(data.metric) : undefined,
          createdAt: createdIso,
          source: 'cloud',
        };
      });
      mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onTestimonials(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'testimonials');
    }
  );
}

export function subscribeProducts(
  onProducts: (products: CatalogProduct[]) => void
): Unsubscribe {
  const q = query(collection(db, 'products'));
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: CatalogProduct[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sku: String(data.sku || 'DG-NFC'),
          name: String(data.name || 'DG Store Hardware'),
          category:
            data.category === 'Counter Stands' || data.category === 'Bundles'
              ? data.category
              : 'NFC Cards',
          tagline: String(data.tagline || ''),
          price: Number(data.price || 599),
          material: String(data.material || 'Precision Composite'),
          chipSpec: String(data.chipSpec || 'NTAG215'),
          image: String(
            data.image ||
              '/assets/aistudio/Contactless_Google_Review_Card_Showcase_870ee274.png'
          ),
          formFactor:
            data.formFactor === 'stand' || data.formFactor === 'combo'
              ? data.formFactor
              : 'card',
          defaultFinish: (data.defaultFinish as CatalogProduct['defaultFinish']) || 'ceramic',
          defaultHeaderColor: data.defaultHeaderColor
            ? String(data.defaultHeaderColor)
            : '#1A73E8',
          defaultBodyColor: data.defaultBodyColor
            ? String(data.defaultBodyColor)
            : '#FFFFFF',
          badge: data.badge ? String(data.badge) : undefined,
          active: data.active !== false,
        };
      });
      onProducts(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export async function saveProductToFirestore(
  product: CatalogProduct
): Promise<FirestoreActionResult> {
  const docId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `products/${docId}`;
  try {
    await withFirestoreTimeout(
      setDoc(doc(db, 'products', docId), {
        sku: product.sku.slice(0, 64),
        name: product.name.slice(0, 160),
        category: product.category,
        tagline: product.tagline.slice(0, 400),
        price: Math.max(0, Number(product.price)),
        material: product.material.slice(0, 120),
        chipSpec: product.chipSpec.slice(0, 120),
        image: product.image.slice(0, 300),
        formFactor: product.formFactor,
        defaultFinish: product.defaultFinish,
        defaultHeaderColor: (product.defaultHeaderColor || '#1A73E8').slice(0, 16),
        defaultBodyColor: (product.defaultBodyColor || '#FFFFFF').slice(0, 16),
        badge: (product.badge || '').slice(0, 40),
        active: product.active !== false,
        updatedAt: serverTimestamp(),
      })
    );
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.WRITE, path);
    return { ok: false, error: info.error };
  }
}

export async function deleteProductFromFirestore(
  productId: string
): Promise<FirestoreActionResult> {
  const docId = productId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `products/${docId}`;
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'products', docId)));
    return { ok: true };
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.DELETE, path);
    return { ok: false, error: info.error };
  }
}
