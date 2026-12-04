export type FinishId = 'obsidian' | 'titanium' | 'gold' | 'ceramic' | 'walnut';

export type FormFactorId = 'card' | 'stand' | 'combo';

export type CameraPresetId = 'hero' | 'angle45' | 'edge' | 'rear';

export type LanguageId = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'hi';

export interface CardPersonalization {
  businessName: string;
  category: string;
  customCategory: string;
  reviewUrl: string;
  language: LanguageId;
  headerColor: string;
  bodyColor: string;
}

export interface FinishSpec {
  id: FinishId;
  name: string;
  materialLabel: string;
  swatchHex: string;
  baseColor: number;
  accentColor: string;
  textColor: string;
  subtextColor: string;
  metalness: number;
  roughness: number;
  anisotropy: number;
  clearcoat: number;
  priceDelta: number;
}

export interface LanguagePack {
  id: LanguageId;
  label: string;
  nativeLabel: string;
  cardHeadline: string;
  cardSubline: string;
  scanLabel: string;
  phonePrompt: string;
}

export interface StudioSceneCallbacks {
  onTapComplete?: () => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}
