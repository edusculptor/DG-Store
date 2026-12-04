import { FinishId, FormFactorId } from '../three/types';

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: 'NFC Cards' | 'Counter Stands' | 'Bundles';
  tagline: string;
  price: number;
  material: string;
  chipSpec: string;
  image: string;
  formFactor: FormFactorId;
  defaultFinish: FinishId;
  defaultHeaderColor?: string;
  defaultBodyColor?: string;
  badge?: string;
  active?: boolean;
}

export interface PackTier {
  id: string;
  label: string;
  quantityLabel: string;
  multiplier: number;
  discountNote: string;
  price: number;
}

export const PACK_TIERS: PackTier[] = [
  {
    id: 'single',
    label: 'Single Unit',
    quantityLabel: '1 Hardware Unit',
    multiplier: 1,
    discountNote: 'Standard',
    price: 599,
  },
  {
    id: 'triple',
    label: '3-Pack Studio',
    quantityLabel: '3 Hardware Units',
    multiplier: 3,
    discountNote: 'Save 17%',
    price: 1499,
  },
  {
    id: 'business5',
    label: '5-Pack Business',
    quantityLabel: '5 Hardware Units',
    multiplier: 5,
    discountNote: 'Save 23%',
    price: 2299,
  },
  {
    id: 'franchise10',
    label: '10-Pack Multi-Site',
    quantityLabel: '10 Hardware Units',
    multiplier: 10,
    discountNote: 'Save 33%',
    price: 3999,
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 'dg-classic-blue-card',
    sku: 'DG-NFC-BLU1',
    name: 'Classic Google Blue & White Review Card',
    category: 'NFC Cards',
    tagline:
      'High-visibility curved banner NFC card with custom business name, 5-star prompt, and QR backup.',
    price: 599,
    material: 'Precision Matte Composite',
    chipSpec: 'NTAG215 · 504 Bytes',
    image: '/assets/aistudio/Contactless_Google_Review_Card_Showcase_870ee274.png',
    formFactor: 'card',
    defaultFinish: 'ceramic',
    defaultHeaderColor: '#1A73E8',
    defaultBodyColor: '#FFFFFF',
    badge: 'Most Popular',
  },
  {
    id: 'dg-obsidian-card',
    sku: 'DG-NFC-OBS1',
    name: 'Matte Obsidian Metal Review Card',
    category: 'NFC Cards',
    tagline:
      'Laser-etched anodized aluminum card with embedded NTAG215 coil and customizable accent band.',
    price: 899,
    material: 'Anodized Aluminum',
    chipSpec: 'NTAG215 · Anti-Metal Shield',
    image: '/src/assets/images/nfc_card_matte_black_1796123512812.jpg',
    formFactor: 'card',
    defaultFinish: 'obsidian',
    defaultHeaderColor: '#1E293B',
    defaultBodyColor: '#111318',
  },
  {
    id: 'dg-counter-stand',
    sku: 'DG-STD-ARC1',
    name: 'Upright Countertop NFC Standee',
    category: 'Counter Stands',
    tagline:
      'Sleek angled portrait countertop standee on a weighted aluminum pedestal—engineered for fast checkout taps.',
    price: 1199,
    material: 'Aluminum Base & Matte Plaque',
    chipSpec: 'Dual-Read High-Gain Coil',
    image: '/src/assets/images/nfc_counter_stand_1796123514165.jpg',
    formFactor: 'stand',
    defaultFinish: 'ceramic',
    defaultHeaderColor: '#1A73E8',
    defaultBodyColor: '#FFFFFF',
  },
  {
    id: 'dg-combo-kit',
    sku: 'DG-KIT-PRO1',
    name: 'Complete Counter Standee & Table Tap Bundle',
    category: 'Bundles',
    tagline:
      'Includes 1 Upright Counter Standee, 1 Stack of 5 NFC Review Cards, and 2 Adhesive Table Tap Discs.',
    price: 2199,
    material: 'Aluminum, Ceramic & Steel',
    chipSpec: '8x Encoded NTAG215 Units',
    image: '/src/assets/images/nfc_bundle_kit_1796123514192.jpg',
    formFactor: 'combo',
    defaultFinish: 'ceramic',
    defaultHeaderColor: '#1A73E8',
    defaultBodyColor: '#FFFFFF',
    badge: 'Best Value',
  },
];

export const BUSINESS_CATEGORIES = [
  'Specialty Coffee & Bakery',
  'Restaurant & Hospitality',
  'Hair Salon & Aesthetics',
  'Dental & Medical Clinic',
  'Auto Detailing & Service',
  'Boutique Fitness Studio',
  'Retail & Showroom',
  'Other',
];

export interface ColorSwatchOption {
  label: string;
  hex: string;
}

export const HEADER_COLOR_SWATCHES: ColorSwatchOption[] = [
  { label: 'Google Blue', hex: '#1A73E8' },
  { label: 'Obsidian', hex: '#14161B' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Crimson', hex: '#DC2626' },
  { label: 'Champagne Gold', hex: '#C6922C' },
  { label: 'Royal Violet', hex: '#6D28D9' },
];

export const BODY_COLOR_SWATCHES: ColorSwatchOption[] = [
  { label: 'Crisp White', hex: '#FFFFFF' },
  { label: 'Warm Ivory', hex: '#F6F4EE' },
  { label: 'Matte Charcoal', hex: '#181A20' },
  { label: 'Soft Slate', hex: '#E8ECF2' },
  { label: 'Deep Navy', hex: '#0F172A' },
];

import { TestimonialItem } from '../types/store';

export const HARDWARE_OPTIONS = [
  'Custom Google Review NFC Card',
  'Matte Obsidian Metal Card',
  'Upright Countertop NFC Standee',
  'Counter Standee & Table Tap Bundle',
];

export const MERCHANT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'seed-t1',
    quote:
      'Replacing paper receipt links with two DG Store countertop standees at our espresso bar tripled completed reviews in the first month.',
    beforeAfter: 'Moved from 4.3★ (68 reviews) to 4.9★ (240+ reviews) in 90 days',
    author: 'Elena Rostova',
    role: 'Founder',
    business: 'Kettler & Grain Roastery',
    metric: '+172 Verified Reviews',
    hardwareUsed: 'Upright Countertop NFC Standee',
    rating: 5,
    createdAt: '2026-11-18T10:00:00.000Z',
    source: 'featured',
  },
  {
    id: 'seed-t2',
    quote:
      'Our stylists carry a custom color-matched card right at their station. Clients tap before walking out and leave a review in seconds.',
    beforeAfter: 'Increased weekly Google review conversion from 4% to 38%',
    author: 'Marcus Vance',
    role: 'Managing Partner',
    business: 'Atelier Vance Salon',
    metric: '38% Tap Conversion',
    hardwareUsed: 'Custom Google Review NFC Card',
    rating: 5,
    createdAt: '2026-11-22T14:30:00.000Z',
    source: 'featured',
  },
  {
    id: 'seed-t3',
    quote:
      'Having Hindi and English cards for our patients eliminated friction at the front desk immediately.',
    beforeAfter: 'Ranked #1 in local map pack within 11 weeks of rollout',
    author: 'Dr. Priya Nair',
    role: 'Clinical Director',
    business: 'Harborview Dental Care',
    metric: '#1 Local Map Pack',
    hardwareUsed: 'Counter Standee & Table Tap Bundle',
    rating: 5,
    createdAt: '2026-11-28T09:15:00.000Z',
    source: 'featured',
  },
];
