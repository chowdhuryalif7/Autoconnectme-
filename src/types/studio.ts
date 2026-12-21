export type CardAspect = 'landscape' | 'square' | 'story';

export type CardLayout = 'editorial' | 'centered' | 'split';

export type CardTypography = 'classic' | 'editorial' | 'mono';

export type OccasionTone = 'Welcome' | 'Milestone' | 'Thanks' | 'Shoutout';

export interface ThemePreset {
  id: string;
  label: string;
  name: string;
  accent: string;
  onAccent: string;
  gradientStart: string;
  gradientMid: string;
  gradientEnd: string;
  isCustom?: boolean;
}

export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  isFavorite: boolean;
  isCustom?: boolean;
}

export interface SavedCardItem {
  id: string;
  createdAt: string;
  senderName: string;
  recipientName: string;
  occasion: OccasionTone;
  headline: string;
  customMessage: string;
  quoteText: string;
  quoteAuthor: string;
  includeQuote: boolean;
  includeQr?: boolean;
  aspect: CardAspect;
  layout: CardLayout;
  typography: CardTypography;
  theme: ThemePreset;
}
