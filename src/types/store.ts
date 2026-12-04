import { CardPersonalization, FinishId, FormFactorId } from '../three/types';

export interface CartItem {
  cartItemId: string;
  productId: string;
  title: string;
  sku: string;
  finish: FinishId;
  formFactor: FormFactorId;
  packLabel: string;
  packMultiplier: number;
  unitPrice: number;
  quantity: number;
  personalization: CardPersonalization;
  image?: string;
}

export interface ConfirmedOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: 'card' | 'cod';
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: string;
}

export interface TestimonialItem {
  id: string;
  author: string;
  role: string;
  business: string;
  quote: string;
  rating: number;
  hardwareUsed: string;
  metric?: string;
  beforeAfter?: string;
  createdAt: string;
  source?: 'cloud' | 'local' | 'featured';
}

export interface TestimonialDraft {
  author: string;
  role: string;
  business: string;
  quote: string;
  rating: number;
  hardwareUsed: string;
  metric?: string;
}

export type ContactStatus = 'new' | 'in_progress' | 'resolved';

export interface ContactSubmissionRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  message: string;
  status: ContactStatus;
  adminNotes?: string;
  createdAt: string;
  source?: 'cloud' | 'local';
}

export interface CustomConfigRecord {
  id: string;
  userId: string;
  userEmail: string;
  productTitle: string;
  sku: string;
  formFactor: FormFactorId;
  materialType: string;
  finishId: FinishId;
  businessName: string;
  businessCategory: string;
  googleReviewLink: string;
  headerColorCode: string;
  baseColorCode: string;
  languageCode: string;
  languageLabel: string;
  packLabel: string;
  packQuantity: number;
  unitPriceInr: number;
  createdAt: string;
  source?: 'cloud' | 'local';
}

export interface AdminOrderRecord extends ConfirmedOrder {
  id: string;
  userId: string;
  source?: 'cloud' | 'local';
}
