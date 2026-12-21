import type {
  CardAspect,
  CardLayout,
  CardTypography,
  OccasionTone,
  ThemePreset,
} from '../types/studio';
import { getContrastTextColor, mixHex } from './greetingCard';

export interface ShareableCardState {
  senderName: string;
  recipientName: string;
  occasion: OccasionTone;
  customHeadline: string;
  customMessage: string;
  quoteText: string;
  quoteAuthor: string;
  includeQuote: boolean;
  aspect: CardAspect;
  layout: CardLayout;
  typography: CardTypography;
  theme: ThemePreset;
}

interface CompactSharePayload {
  s?: string;
  r?: string;
  o?: string;
  h?: string;
  m?: string;
  qt?: string;
  qa?: string;
  iq?: 0 | 1;
  a?: 'l' | 'q' | 't';
  l?: 'e' | 'c' | 's';
  ty?: 'c' | 'e' | 'm';
  t?: string | [string, string, string, string];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

const ASPECT_TO_SHORT: Record<CardAspect, 'l' | 'q' | 't'> = {
  landscape: 'l',
  square: 'q',
  story: 't',
};

const SHORT_TO_ASPECT: Record<'l' | 'q' | 't', CardAspect> = {
  l: 'landscape',
  q: 'square',
  t: 'story',
};

const LAYOUT_TO_SHORT: Record<CardLayout, 'e' | 'c' | 's'> = {
  editorial: 'e',
  centered: 'c',
  split: 's',
};

const SHORT_TO_LAYOUT: Record<'e' | 'c' | 's', CardLayout> = {
  e: 'editorial',
  c: 'centered',
  s: 'split',
};

const TYPO_TO_SHORT: Record<CardTypography, 'c' | 'e' | 'm'> = {
  classic: 'c',
  editorial: 'e',
  mono: 'm',
};

const SHORT_TO_TYPO: Record<'c' | 'e' | 'm', CardTypography> = {
  c: 'classic',
  e: 'editorial',
  m: 'mono',
};

const VALID_OCCASIONS: OccasionTone[] = ['Welcome', 'Milestone', 'Thanks', 'Shoutout'];

export function buildShareableCardUrl(state: ShareableCardState): string {
  const compact: CompactSharePayload = {
    a: ASPECT_TO_SHORT[state.aspect],
    l: LAYOUT_TO_SHORT[state.layout],
    ty: TYPO_TO_SHORT[state.typography],
    iq: state.includeQuote ? 1 : 0,
  };

  if (state.senderName.trim()) compact.s = state.senderName.trim();
  if (state.recipientName.trim()) compact.r = state.recipientName.trim();
  if (state.occasion !== 'Welcome') compact.o = state.occasion;
  if (state.customHeadline.trim()) compact.h = state.customHeadline.trim();
  if (state.customMessage.trim()) compact.m = state.customMessage.trim();
  if (state.includeQuote && state.quoteText.trim()) {
    compact.qt = state.quoteText.trim();
    if (state.quoteAuthor.trim()) compact.qa = state.quoteAuthor.trim();
  }

  if (state.theme.isCustom) {
    compact.t = [
      state.theme.name,
      state.theme.gradientStart,
      state.theme.gradientEnd,
      state.theme.accent,
    ];
  } else {
    compact.t = state.theme.id;
  }

  const encoded = toBase64Url(JSON.stringify(compact));
  if (typeof window === 'undefined') {
    return `?c=${encoded}`;
  }
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('c', encoded);
  return url.toString();
}

export function parseShareableCardUrl(
  search: string,
  defaultThemes: ThemePreset[]
): Partial<ShareableCardState> | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('c');
    if (!raw) return null;

    const parsed = JSON.parse(fromBase64Url(raw)) as CompactSharePayload;
    if (!parsed || typeof parsed !== 'object') return null;

    const result: Partial<ShareableCardState> = {};

    if (typeof parsed.s === 'string') result.senderName = parsed.s;
    if (typeof parsed.r === 'string') result.recipientName = parsed.r;
    if (typeof parsed.o === 'string' && VALID_OCCASIONS.includes(parsed.o as OccasionTone)) {
      result.occasion = parsed.o as OccasionTone;
    }
    if (typeof parsed.h === 'string') result.customHeadline = parsed.h;
    if (typeof parsed.m === 'string') result.customMessage = parsed.m;
    if (typeof parsed.qt === 'string') result.quoteText = parsed.qt;
    if (typeof parsed.qa === 'string') result.quoteAuthor = parsed.qa;
    if (parsed.iq === 0 || parsed.iq === 1) result.includeQuote = parsed.iq === 1;
    if (parsed.a && parsed.a in SHORT_TO_ASPECT) result.aspect = SHORT_TO_ASPECT[parsed.a];
    if (parsed.l && parsed.l in SHORT_TO_LAYOUT) result.layout = SHORT_TO_LAYOUT[parsed.l];
    if (parsed.ty && parsed.ty in SHORT_TO_TYPO) result.typography = SHORT_TO_TYPO[parsed.ty];

    if (typeof parsed.t === 'string') {
      const matched = defaultThemes.find((t) => t.id === parsed.t);
      if (matched) result.theme = matched;
    } else if (Array.isArray(parsed.t) && parsed.t.length === 4) {
      const [name, gradientStart, gradientEnd, accent] = parsed.t;
      if (
        typeof name === 'string' &&
        typeof gradientStart === 'string' &&
        typeof gradientEnd === 'string' &&
        typeof accent === 'string'
      ) {
        result.theme = {
          id: `shared-${Date.now()}`,
          label: name.slice(0, 16) || 'Shared',
          name: name || 'Shared Theme',
          accent,
          onAccent: getContrastTextColor(accent),
          gradientStart,
          gradientMid: mixHex(gradientStart, gradientEnd, 0.5),
          gradientEnd,
          isCustom: true,
        };
      }
    }

    return result;
  } catch {
    return null;
  }
}
