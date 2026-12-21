import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Link2,
  Palette,
  QrCode,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { GallerySection } from './components/GallerySection';
import { QuoteLibrarySection } from './components/QuoteLibrarySection';
import type {
  CardAspect,
  CardLayout,
  CardTypography,
  OccasionTone,
  QuoteItem,
  SavedCardItem,
  ThemePreset,
} from './types/studio';
import {
  buildThemeGradientCss,
  getCardDimensions,
  getContrastTextColor,
  mixHex,
  renderGreetingCard,
  type RenderedCard,
} from './utils/greetingCard';
import {
  buildShareableCardUrl,
  parseShareableCardUrl,
} from './utils/shareLink';

const DEFAULT_THEMES: ThemePreset[] = [
  {
    id: 'cosmic',
    label: 'Twilight',
    name: 'Cosmic Twilight',
    accent: '#6366F1',
    onAccent: '#FFFFFF',
    gradientStart: '#1E1B4B',
    gradientMid: '#261648',
    gradientEnd: '#311042',
  },
  {
    id: 'forest',
    label: 'Forest',
    name: 'Emerald Forest',
    accent: '#10B981',
    onAccent: '#022C22',
    gradientStart: '#022C22',
    gradientMid: '#043B2E',
    gradientEnd: '#064E3B',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    name: 'Amber Sunset',
    accent: '#F59E0B',
    onAccent: '#451A03',
    gradientStart: '#3D1704',
    gradientMid: '#592308',
    gradientEnd: '#78350F',
  },
];

const DEFAULT_QUOTES: QuoteItem[] = [
  {
    id: 'quote-alan-kay',
    text: 'The best way to predict the future is to invent it.',
    author: 'Alan Kay',
    isFavorite: true,
  },
  {
    id: 'quote-davinci',
    text: 'Simplicity is the ultimate sophistication.',
    author: 'Leonardo da Vinci',
    isFavorite: false,
  },
  {
    id: 'quote-cory-house',
    text: 'Code is like humor. When you have to explain it, it’s bad.',
    author: 'Cory House',
    isFavorite: false,
  },
  {
    id: 'quote-john-johnson',
    text: 'First, solve the problem. Then, write the code.',
    author: 'John Johnson',
    isFavorite: false,
  },
  {
    id: 'quote-kent-beck',
    text: 'Make it work, make it right, make it fast.',
    author: 'Kent Beck',
    isFavorite: true,
  },
];

const OCCASIONS: OccasionTone[] = ['Welcome', 'Milestone', 'Thanks', 'Shoutout'];

const STORAGE_KEYS = {
  sender: 'hello-android:sender',
  recipient: 'hello-android:recipient',
  occasion: 'hello-android:occasion',
  headline: 'hello-android:headline',
  message: 'hello-android:message',
  themeId: 'hello-android:theme-id',
  customThemes: 'hello-android:custom-themes',
  quotes: 'hello-android:quotes',
  activeQuoteId: 'hello-android:active-quote-id',
  savedCards: 'hello-android:saved-cards',
  aspect: 'hello-android:aspect',
  layout: 'hello-android:layout',
  typography: 'hello-android:typography',
  includeQuote: 'hello-android:include-quote',
  includeQr: 'hello-android:include-qr',
};

function readStorageString(key: string, fallback: string): string {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function defaultHeadlineFor(
  senderName: string,
  recipientName: string,
  occasion: OccasionTone
): string {
  const recipient = recipientName.trim();
  const sender = senderName.trim();
  if (recipient) {
    switch (occasion) {
      case 'Milestone':
        return `Way to go, ${recipient}!`;
      case 'Thanks':
        return `Thank you, ${recipient}!`;
      case 'Shoutout':
        return `Big cheers, ${recipient}!`;
      case 'Welcome':
      default:
        return `Hello, ${recipient}!`;
    }
  }
  if (sender) {
    return `Hello, ${sender}!`;
  }
  return 'Welcome, Developer!';
}

export default function App() {
  const [sharedInitial] = useState(() =>
    typeof window !== 'undefined'
      ? parseShareableCardUrl(window.location.search, DEFAULT_THEMES)
      : null
  );

  // Composer state
  const [senderName, setSenderName] = useState<string>(() =>
    sharedInitial?.senderName ??
    readStorageString(STORAGE_KEYS.sender, readStorageString('hello-android:name', ''))
  );
  const [recipientName, setRecipientName] = useState<string>(() =>
    sharedInitial?.recipientName ?? readStorageString(STORAGE_KEYS.recipient, '')
  );
  const [occasion, setOccasion] = useState<OccasionTone>(() => {
    if (sharedInitial?.occasion) return sharedInitial.occasion;
    const saved = readStorageString(STORAGE_KEYS.occasion, 'Welcome');
    return OCCASIONS.includes(saved as OccasionTone) ? (saved as OccasionTone) : 'Welcome';
  });
  const [customHeadline, setCustomHeadline] = useState<string>(() =>
    sharedInitial?.customHeadline ?? readStorageString(STORAGE_KEYS.headline, '')
  );
  const [customMessage, setCustomMessage] = useState<string>(() =>
    sharedInitial?.customMessage ??
    readStorageString(
      STORAGE_KEYS.message,
      'Wishing you an inspiring build session with clean craft and zero friction.'
    )
  );

  // Theme & custom color builder state
  const [customThemes, setCustomThemes] = useState<ThemePreset[]>(() => {
    const stored = readStorageJson<ThemePreset[]>(STORAGE_KEYS.customThemes, []);
    if (sharedInitial?.theme?.isCustom) {
      const exists = stored.some(
        (t) =>
          t.name === sharedInitial.theme?.name &&
          t.gradientStart === sharedInitial.theme?.gradientStart &&
          t.gradientEnd === sharedInitial.theme?.gradientEnd &&
          t.accent === sharedInitial.theme?.accent
      );
      if (!exists) {
        return [sharedInitial.theme, ...stored];
      }
    }
    return stored;
  });
  const [selectedThemeId, setSelectedThemeId] = useState<string>(() => {
    if (sharedInitial?.theme) {
      if (sharedInitial.theme.isCustom) {
        const stored = readStorageJson<ThemePreset[]>(STORAGE_KEYS.customThemes, []);
        const match = stored.find(
          (t) =>
            t.name === sharedInitial.theme?.name &&
            t.gradientStart === sharedInitial.theme?.gradientStart &&
            t.gradientEnd === sharedInitial.theme?.gradientEnd &&
            t.accent === sharedInitial.theme?.accent
        );
        return match ? match.id : sharedInitial.theme.id;
      }
      return sharedInitial.theme.id;
    }
    return readStorageString(
      STORAGE_KEYS.themeId,
      readStorageString('hello-android:vibe', 'cosmic')
    );
  });
  const [isCustomBuilderOpen, setIsCustomBuilderOpen] = useState<boolean>(false);
  const [draftThemeName, setDraftThemeName] = useState<string>('Midnight Slate');
  const [draftStart, setDraftStart] = useState<string>('#0F172A');
  const [draftEnd, setDraftEnd] = useState<string>('#1E293B');
  const [draftAccent, setDraftAccent] = useState<string>('#38BDF8');
  const [useLiveDraftTheme, setUseLiveDraftTheme] = useState<boolean>(false);

  // Card layout, aspect & typography state
  const [cardAspect, setCardAspect] = useState<CardAspect>(() => {
    if (sharedInitial?.aspect) return sharedInitial.aspect;
    const saved = readStorageString(STORAGE_KEYS.aspect, 'landscape');
    return saved === 'square' || saved === 'story' ? saved : 'landscape';
  });
  const [cardLayout, setCardLayout] = useState<CardLayout>(() => {
    if (sharedInitial?.layout) return sharedInitial.layout;
    const saved = readStorageString(STORAGE_KEYS.layout, 'editorial');
    return saved === 'centered' || saved === 'split' ? saved : 'editorial';
  });
  const [cardTypography, setCardTypography] = useState<CardTypography>(() => {
    if (sharedInitial?.typography) return sharedInitial.typography;
    const saved = readStorageString(STORAGE_KEYS.typography, 'classic');
    return saved === 'editorial' || saved === 'mono' ? saved : 'classic';
  });
  const [includeQuote, setIncludeQuote] = useState<boolean>(() =>
    sharedInitial?.includeQuote !== undefined
      ? sharedInitial.includeQuote
      : readStorageString(STORAGE_KEYS.includeQuote, 'true') !== 'false'
  );
  const [includeQr, setIncludeQr] = useState<boolean>(() =>
    readStorageString(STORAGE_KEYS.includeQr, 'true') !== 'false'
  );

  // Quotes & Saved Gallery
  const [quotes, setQuotes] = useState<QuoteItem[]>(() => {
    const stored = readStorageJson<QuoteItem[]>(STORAGE_KEYS.quotes, DEFAULT_QUOTES);
    if (sharedInitial?.quoteText) {
      const exists = stored.some((q) => q.text === sharedInitial.quoteText);
      if (!exists) {
        return [
          {
            id: 'quote-shared-link',
            text: sharedInitial.quoteText,
            author: sharedInitial.quoteAuthor || 'Shared Note',
            isFavorite: false,
            isCustom: true,
          },
          ...stored,
        ];
      }
    }
    return stored;
  });
  const [activeQuoteId, setActiveQuoteId] = useState<string>(() => {
    if (sharedInitial?.quoteText) {
      const stored = readStorageJson<QuoteItem[]>(STORAGE_KEYS.quotes, DEFAULT_QUOTES);
      const match = stored.find((q) => q.text === sharedInitial.quoteText);
      return match ? match.id : 'quote-shared-link';
    }
    return readStorageString(STORAGE_KEYS.activeQuoteId, DEFAULT_QUOTES[0].id);
  });
  const [savedCards, setSavedCards] = useState<SavedCardItem[]>(() =>
    readStorageJson<SavedCardItem[]>(STORAGE_KEYS.savedCards, [])
  );

  // Rendering & async feedback state
  const [renderedCard, setRenderedCard] = useState<RenderedCard | null>(null);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [downloadingCardId, setDownloadingCardId] = useState<string | null>(null);

  const allThemes = useMemo(
    () => [...DEFAULT_THEMES, ...customThemes],
    [customThemes]
  );

  const draftTheme: ThemePreset = useMemo(
    () => ({
      id: 'draft-custom',
      label: draftThemeName.trim() || 'Custom',
      name: draftThemeName.trim() || 'Custom Palette',
      accent: draftAccent,
      onAccent: getContrastTextColor(draftAccent),
      gradientStart: draftStart,
      gradientMid: mixHex(draftStart, draftEnd, 0.5),
      gradientEnd: draftEnd,
      isCustom: true,
    }),
    [draftAccent, draftEnd, draftStart, draftThemeName]
  );

  const activeTheme = useMemo(() => {
    if (useLiveDraftTheme) return draftTheme;
    return allThemes.find((t) => t.id === selectedThemeId) ?? DEFAULT_THEMES[0];
  }, [allThemes, draftTheme, selectedThemeId, useLiveDraftTheme]);

  const activeQuote = useMemo(
    () => quotes.find((q) => q.id === activeQuoteId) ?? quotes[0] ?? DEFAULT_QUOTES[0],
    [activeQuoteId, quotes]
  );

  const resolvedHeadline =
    customHeadline.trim() || defaultHeadlineFor(senderName, recipientName, occasion);

  const shareUrl = useMemo(
    () =>
      buildShareableCardUrl({
        senderName,
        recipientName,
        occasion,
        customHeadline,
        customMessage,
        quoteText: activeQuote.text,
        quoteAuthor: activeQuote.author,
        includeQuote,
        aspect: cardAspect,
        layout: cardLayout,
        typography: cardTypography,
        theme: activeTheme,
      }),
    [
      activeQuote.author,
      activeQuote.text,
      activeTheme,
      cardAspect,
      cardLayout,
      cardTypography,
      customHeadline,
      customMessage,
      includeQuote,
      occasion,
      recipientName,
      senderName,
    ]
  );

  // Persist workspace preferences cleanly
  useEffect(() => writeStorage(STORAGE_KEYS.sender, senderName), [senderName]);
  useEffect(() => writeStorage(STORAGE_KEYS.recipient, recipientName), [recipientName]);
  useEffect(() => writeStorage(STORAGE_KEYS.occasion, occasion), [occasion]);
  useEffect(() => writeStorage(STORAGE_KEYS.headline, customHeadline), [customHeadline]);
  useEffect(() => writeStorage(STORAGE_KEYS.message, customMessage), [customMessage]);
  useEffect(() => writeStorage(STORAGE_KEYS.themeId, selectedThemeId), [selectedThemeId]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.customThemes, JSON.stringify(customThemes)),
    [customThemes]
  );
  useEffect(() => writeStorage(STORAGE_KEYS.quotes, JSON.stringify(quotes)), [quotes]);
  useEffect(() => writeStorage(STORAGE_KEYS.activeQuoteId, activeQuoteId), [activeQuoteId]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.savedCards, JSON.stringify(savedCards)),
    [savedCards]
  );
  useEffect(() => writeStorage(STORAGE_KEYS.aspect, cardAspect), [cardAspect]);
  useEffect(() => writeStorage(STORAGE_KEYS.layout, cardLayout), [cardLayout]);
  useEffect(() => writeStorage(STORAGE_KEYS.typography, cardTypography), [cardTypography]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.includeQuote, String(includeQuote)),
    [includeQuote]
  );
  useEffect(() => writeStorage(STORAGE_KEYS.includeQr, String(includeQr)), [includeQr]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  // Debounced live PNG card rendering
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsRendering(true);
      try {
        const result = await renderGreetingCard({
          headline: resolvedHeadline,
          senderName,
          recipientName,
          occasion,
          customMessage,
          theme: activeTheme,
          aspect: cardAspect,
          layout: cardLayout,
          typography: cardTypography,
          includeQuote,
          includeQr,
          shareUrl,
          quoteText: activeQuote.text,
          quoteAuthor: activeQuote.author,
        });
        if (!cancelled) {
          setRenderedCard(result);
        }
      } catch {
        // Keep last rendered preview if an intermediate render fails
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    activeQuote.author,
    activeQuote.text,
    activeTheme,
    cardAspect,
    cardLayout,
    cardTypography,
    customMessage,
    includeQr,
    includeQuote,
    occasion,
    recipientName,
    resolvedHeadline,
    senderName,
    shareUrl,
  ]);

  const triggerDownload = (dataUrl: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadCurrent = () => {
    if (!renderedCard) return;
    triggerDownload(renderedCard.dataUrl, renderedCard.fileName);
    setStatusMessage(`Downloaded ${renderedCard.fileName}`);
  };

  const handleShareCurrent = async () => {
    if (!renderedCard) return;
    const file = new File([renderedCard.blob], renderedCard.fileName, {
      type: 'image/png',
    });

    const shareText = customMessage.trim()
      ? `${resolvedHeadline} — ${customMessage.trim()}`
      : resolvedHeadline;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: resolvedHeadline,
            text: shareText,
            files: [file],
          });
          setStatusMessage('Greeting card shared.');
          return;
        }
        await navigator.share({
          title: resolvedHeadline,
          text: shareText,
          url: shareUrl,
        });
        setStatusMessage('Greeting link shared.');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    await handleCopyImage();
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage('Copied shareable greeting URL.');
    } catch {
      setStatusMessage('Unable to access clipboard—QR code still holds the link.');
    }
  };

  const handleCopyImage = async () => {
    if (!renderedCard) return;
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': renderedCard.blob }),
        ]);
        setStatusMessage('Card image copied to clipboard.');
        return;
      }
      handleDownloadCurrent();
    } catch {
      handleDownloadCurrent();
    }
  };

  const handleSaveToGallery = () => {
    const snapshot: SavedCardItem = {
      id: `card-${Date.now()}`,
      createdAt: new Date().toISOString(),
      senderName,
      recipientName,
      occasion,
      headline: resolvedHeadline,
      customMessage,
      quoteText: activeQuote.text,
      quoteAuthor: activeQuote.author,
      includeQuote,
      includeQr,
      aspect: cardAspect,
      layout: cardLayout,
      typography: cardTypography,
      theme: activeTheme,
    };

    setSavedCards((prev) => [snapshot, ...prev]);
    setStatusMessage('Saved greeting card to gallery.');
  };

  const handleLoadSavedCard = (card: SavedCardItem) => {
    setSenderName(card.senderName);
    setRecipientName(card.recipientName);
    setOccasion(card.occasion);
    setCustomHeadline(card.headline);
    setCustomMessage(card.customMessage);
    setCardAspect(card.aspect);
    setCardLayout(card.layout);
    setCardTypography(card.typography);
    setIncludeQuote(card.includeQuote);
    if (card.includeQr !== undefined) {
      setIncludeQr(card.includeQr);
    }

    // Ensure theme exists or select it
    const knownTheme = allThemes.find((t) => t.id === card.theme.id);
    if (knownTheme) {
      setUseLiveDraftTheme(false);
      setSelectedThemeId(knownTheme.id);
    } else {
      setCustomThemes((prev) => [card.theme, ...prev]);
      setUseLiveDraftTheme(false);
      setSelectedThemeId(card.theme.id);
    }

    // Ensure quote exists or add it
    const existingQuote = quotes.find(
      (q) => q.text === card.quoteText && q.author === card.quoteAuthor
    );
    if (existingQuote) {
      setActiveQuoteId(existingQuote.id);
    } else if (card.quoteText.trim()) {
      const restoredQuote: QuoteItem = {
        id: `quote-${Date.now()}`,
        text: card.quoteText,
        author: card.quoteAuthor || 'Studio Note',
        isFavorite: false,
        isCustom: true,
      };
      setQuotes((prev) => [restoredQuote, ...prev]);
      setActiveQuoteId(restoredQuote.id);
    }

    setStatusMessage(`Loaded "${card.headline}" into studio.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadSavedCard = async (card: SavedCardItem) => {
    setDownloadingCardId(card.id);
    try {
      const savedUrl = buildShareableCardUrl({
        senderName: card.senderName,
        recipientName: card.recipientName,
        occasion: card.occasion,
        customHeadline: card.headline,
        customMessage: card.customMessage,
        quoteText: card.quoteText,
        quoteAuthor: card.quoteAuthor,
        includeQuote: card.includeQuote,
        aspect: card.aspect,
        layout: card.layout,
        typography: card.typography,
        theme: card.theme,
      });
      const rendered = await renderGreetingCard({
        headline: card.headline,
        senderName: card.senderName,
        recipientName: card.recipientName,
        occasion: card.occasion,
        customMessage: card.customMessage,
        theme: card.theme,
        aspect: card.aspect,
        layout: card.layout,
        typography: card.typography,
        includeQuote: card.includeQuote,
        includeQr: card.includeQr ?? true,
        shareUrl: savedUrl,
        quoteText: card.quoteText,
        quoteAuthor: card.quoteAuthor,
      });
      triggerDownload(rendered.dataUrl, rendered.fileName);
      setStatusMessage(`Downloaded ${rendered.fileName}`);
    } finally {
      setDownloadingCardId(null);
    }
  };

  const handleDeleteSavedCard = (id: string) => {
    setSavedCards((prev) => prev.filter((item) => item.id !== id));
    setStatusMessage('Removed card from gallery.');
  };

  const handleSaveCustomTheme = () => {
    const id = `custom-${Date.now()}`;
    const label = (draftThemeName.trim() || 'Custom').slice(0, 16);
    const saved: ThemePreset = {
      id,
      label,
      name: draftThemeName.trim() || 'Custom Palette',
      accent: draftAccent,
      onAccent: getContrastTextColor(draftAccent),
      gradientStart: draftStart,
      gradientMid: mixHex(draftStart, draftEnd, 0.5),
      gradientEnd: draftEnd,
      isCustom: true,
    };

    setCustomThemes((prev) => [...prev, saved]);
    setUseLiveDraftTheme(false);
    setSelectedThemeId(saved.id);
    setIsCustomBuilderOpen(false);
    setStatusMessage(`Saved "${saved.name}" theme preset.`);
  };

  const handleDeleteCustomTheme = (id: string) => {
    setCustomThemes((prev) => prev.filter((t) => t.id !== id));
    if (selectedThemeId === id) {
      setSelectedThemeId('cosmic');
    }
  };

  const handleCycleQuote = (direction: 1 | -1) => {
    if (quotes.length === 0) return;
    const idx = quotes.findIndex((q) => q.id === activeQuote.id);
    const nextIdx = (idx + direction + quotes.length) % quotes.length;
    setActiveQuoteId(quotes[nextIdx].id);
  };

  const handleToggleFavorite = (id: string) => {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, isFavorite: !q.isFavorite } : q))
    );
  };

  const handleAddQuote = (text: string, author: string) => {
    const created: QuoteItem = {
      id: `quote-${Date.now()}`,
      text,
      author,
      isFavorite: false,
      isCustom: true,
    };
    setQuotes((prev) => [created, ...prev]);
    setActiveQuoteId(created.id);
    setIncludeQuote(true);
    setStatusMessage('Added quote to library and selected on card.');
  };

  const handleDeleteQuote = (id: string) => {
    setQuotes((prev) => {
      const remaining = prev.filter((q) => q.id !== id);
      if (activeQuoteId === id && remaining.length > 0) {
        setActiveQuoteId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleGenerateWithAi = async () => {
    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const response = await fetch('/api/greetings/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          recipientName,
          occasion,
          themeName: activeTheme.name,
        }),
      });

      const payload = (await response.json()) as {
        headline?: string;
        message?: string;
        quoteText?: string;
        quoteAuthor?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Could not generate AI greeting.');
      }

      if (payload.headline) {
        setCustomHeadline(payload.headline);
      }
      if (payload.message) {
        setCustomMessage(payload.message);
      }
      if (payload.quoteText) {
        const aiQuote: QuoteItem = {
          id: `quote-ai-${Date.now()}`,
          text: payload.quoteText,
          author: payload.quoteAuthor || senderName.trim() || 'Studio Note',
          isFavorite: false,
          isCustom: true,
        };
        setQuotes((prev) => [aiQuote, ...prev]);
        setActiveQuoteId(aiQuote.id);
        setIncludeQuote(true);
      }

      setStatusMessage('Generated personalized greeting copy with AI.');
    } catch (error) {
      setAiError(
        error instanceof Error ? error.message : 'Unable to reach AI greeting generator.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleResetStudio = () => {
    setSenderName('');
    setRecipientName('');
    setOccasion('Welcome');
    setCustomHeadline('');
    setCustomMessage('Wishing you an inspiring build session with clean craft and zero friction.');
    setUseLiveDraftTheme(false);
    setSelectedThemeId('cosmic');
    setCardAspect('landscape');
    setCardLayout('editorial');
    setCardTypography('classic');
    setIncludeQuote(true);
    setIncludeQr(true);
    setActiveQuoteId(DEFAULT_QUOTES[0].id);
    setAiError(null);
    setStatusMessage('Reset studio fields to defaults.');
  };

  const dims = getCardDimensions(cardAspect);

  return (
    <div
      className="min-h-screen w-full text-slate-50 transition-colors duration-300"
      style={{ background: buildThemeGradientCss(activeTheme) }}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-12">
        {/* 3-Zone Top Bar */}
        <header className="flex items-center justify-between gap-8 border-b border-white/10 pb-5">
          <a
            href="#studio"
            className="whitespace-nowrap shrink-0 text-lg font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Hello Android
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-6 text-sm font-medium text-white/75 md:flex"
          >
            <a
              href="#studio"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Studio
            </a>
            <a
              href="#gallery"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Gallery ({savedCards.length})
            </a>
            <a
              href="#quotes"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Quotes ({quotes.length})
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDownloadCurrent}
            disabled={!renderedCard}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-opacity duration-150 hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: activeTheme.accent,
              color: activeTheme.onAccent,
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export PNG</span>
          </button>
        </header>

        <main id="studio" className="flex flex-1 flex-col gap-12 py-8 lg:py-12">
          {/* Studio Hero Intro */}
          <section className="max-w-3xl space-y-3">
            <p className="text-sm font-medium text-white/70">
              Greeting Card Studio <span aria-hidden="true">·</span> {activeTheme.name}
            </p>
            <h1
              className="font-semibold tracking-tight text-white [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)', lineHeight: 1.12 }}
            >
              {resolvedHeadline}
            </h1>
            <p className="max-w-[62ch] text-base leading-relaxed text-white/75">
              Craft custom greeting cards with tailored messages, custom theme colors, multiple
              layouts and typography pairings, plus local galleries and AI writing assistance.
            </p>
          </section>

          {/* Studio Two-Column Workbench */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Composer, Theme Builder & Card Styling */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* 1. Message Composer */}
              <section className="rounded-2xl border border-white/14 bg-white/[0.06] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-white">Message composer</h2>
                  <button
                    type="button"
                    onClick={handleGenerateWithAi}
                    disabled={isGeneratingAi}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-black/25 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: activeTheme.accent }}
                      aria-hidden="true"
                    />
                    <span>{isGeneratingAi ? 'Writing…' : 'Write with AI'}</span>
                  </button>
                </div>

                {aiError && (
                  <p role="alert" className="mt-3 text-xs leading-relaxed text-rose-300">
                    {aiError}
                  </p>
                )}

                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="sender-name"
                        className="mb-1.5 block text-xs font-medium text-white/80"
                      >
                        From (your name)
                      </label>
                      <input
                        id="sender-name"
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Your name"
                        className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="recipient-name"
                        className="mb-1.5 block text-xs font-medium text-white/80"
                      >
                        To (recipient)
                      </label>
                      <input
                        id="recipient-name"
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Friend or teammate"
                        className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-white/80">
                      Occasion
                    </span>
                    <div
                      role="group"
                      aria-label="Occasion"
                      className="grid grid-cols-4 gap-1 rounded-xl bg-black/25 p-1"
                    >
                      {OCCASIONS.map((item) => {
                        const selected = item === occasion;
                        return (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setOccasion(item)}
                            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            style={
                              selected
                                ? {
                                    backgroundColor: activeTheme.accent,
                                    color: activeTheme.onAccent,
                                  }
                                : { color: 'rgba(255,255,255,0.8)' }
                            }
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-headline"
                      className="mb-1.5 block text-xs font-medium text-white/80"
                    >
                      Headline override (optional)
                    </label>
                    <input
                      id="custom-headline"
                      type="text"
                      value={customHeadline}
                      onChange={(e) => setCustomHeadline(e.target.value)}
                      placeholder={defaultHeadlineFor(senderName, recipientName, occasion)}
                      className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-white/80">
                      <label htmlFor="custom-message" className="font-medium">
                        Personal message
                      </label>
                      <span className="tabular-nums text-white/55">
                        {customMessage.length}/220
                      </span>
                    </div>
                    <textarea
                      id="custom-message"
                      rows={3}
                      maxLength={220}
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      placeholder="Write a personal note for your card..."
                      className="w-full resize-none rounded-xl border border-white/20 bg-black/25 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Theme & Custom Color Builder */}
              <section className="rounded-2xl border border-white/14 bg-white/[0.06] p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Theme palette</h2>
                    <p className="text-xs text-white/65">{activeTheme.name}</p>
                  </div>
                  <button
                    type="button"
                    aria-expanded={isCustomBuilderOpen}
                    onClick={() => {
                      const next = !isCustomBuilderOpen;
                      setIsCustomBuilderOpen(next);
                      if (next) {
                        setDraftStart(activeTheme.gradientStart);
                        setDraftEnd(activeTheme.gradientEnd);
                        setDraftAccent(activeTheme.accent);
                        setUseLiveDraftTheme(true);
                      } else {
                        setUseLiveDraftTheme(false);
                      }
                    }}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-black/25 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isCustomBuilderOpen ? 'Close builder' : 'Custom colors'}</span>
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {allThemes.map((theme) => {
                    const isSelected = !useLiveDraftTheme && theme.id === activeTheme.id;
                    return (
                      <div key={theme.id} className="relative flex items-center">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setUseLiveDraftTheme(false);
                            setSelectedThemeId(theme.id);
                          }}
                          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          style={
                            isSelected
                              ? {
                                  backgroundColor: theme.accent,
                                  color: theme.onAccent,
                                  borderColor: 'rgba(255,255,255,0.45)',
                                }
                              : {
                                  backgroundColor: 'rgba(0,0,0,0.22)',
                                  color: 'rgba(255,255,255,0.85)',
                                  borderColor: 'rgba(255,255,255,0.12)',
                                }
                          }
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                            style={{ backgroundColor: theme.gradientStart }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{theme.label}</span>
                        </button>
                        {theme.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomTheme(theme.id)}
                            aria-label={`Delete ${theme.name} theme`}
                            className="ml-1 inline-flex min-h-[40px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isCustomBuilderOpen && (
                  <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
                    <div>
                      <label
                        htmlFor="custom-theme-name"
                        className="mb-1.5 block text-xs font-medium text-white/80"
                      >
                        Preset name
                      </label>
                      <input
                        id="custom-theme-name"
                        type="text"
                        value={draftThemeName}
                        onChange={(e) => {
                          setUseLiveDraftTheme(true);
                          setDraftThemeName(e.target.value);
                        }}
                        placeholder="My Custom Theme"
                        className="min-h-[42px] w-full rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <label className="block text-xs text-white/80">
                        <span className="mb-1.5 block font-medium">Start</span>
                        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 p-1.5">
                          <input
                            type="color"
                            value={draftStart}
                            onChange={(e) => {
                              setUseLiveDraftTheme(true);
                              setDraftStart(e.target.value);
                            }}
                            className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[11px] uppercase text-white/75">
                            {draftStart}
                          </span>
                        </div>
                      </label>

                      <label className="block text-xs text-white/80">
                        <span className="mb-1.5 block font-medium">End</span>
                        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 p-1.5">
                          <input
                            type="color"
                            value={draftEnd}
                            onChange={(e) => {
                              setUseLiveDraftTheme(true);
                              setDraftEnd(e.target.value);
                            }}
                            className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[11px] uppercase text-white/75">
                            {draftEnd}
                          </span>
                        </div>
                      </label>

                      <label className="block text-xs text-white/80">
                        <span className="mb-1.5 block font-medium">Accent</span>
                        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 p-1.5">
                          <input
                            type="color"
                            value={draftAccent}
                            onChange={(e) => {
                              setUseLiveDraftTheme(true);
                              setDraftAccent(e.target.value);
                            }}
                            className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[11px] uppercase text-white/75">
                            {draftAccent}
                          </span>
                        </div>
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveCustomTheme}
                      className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      style={{
                        backgroundColor: draftTheme.accent,
                        color: draftTheme.onAccent,
                      }}
                    >
                      Save theme preset
                    </button>
                  </div>
                )}
              </section>

              {/* 3. Format, Layout & Typography */}
              <section className="rounded-2xl border border-white/14 bg-white/[0.06] p-6 space-y-5">
                <h2 className="text-lg font-semibold text-white">Layout &amp; typography</h2>

                {/* Aspect ratio */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/80">
                    Card size
                  </span>
                  <div
                    role="group"
                    aria-label="Card aspect ratio"
                    className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1"
                  >
                    {(
                      [
                        { id: 'landscape', label: '16:9 Wide' },
                        { id: 'square', label: '1:1 Square' },
                        { id: 'story', label: '9:16 Story' },
                      ] as const
                    ).map((item) => {
                      const selected = cardAspect === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setCardAspect(item.id)}
                          className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          style={
                            selected
                              ? {
                                  backgroundColor: activeTheme.accent,
                                  color: activeTheme.onAccent,
                                }
                              : { color: 'rgba(255,255,255,0.82)' }
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Layout */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/80">
                    Card layout
                  </span>
                  <div
                    role="group"
                    aria-label="Card layout"
                    className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1"
                  >
                    {(
                      [
                        { id: 'editorial', label: 'Editorial' },
                        { id: 'centered', label: 'Centered' },
                        { id: 'split', label: 'Split Band' },
                      ] as const
                    ).map((item) => {
                      const selected = cardLayout === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setCardLayout(item.id)}
                          className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          style={
                            selected
                              ? {
                                  backgroundColor: activeTheme.accent,
                                  color: activeTheme.onAccent,
                                }
                              : { color: 'rgba(255,255,255,0.82)' }
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Typography */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/80">
                    Typography pairing
                  </span>
                  <div
                    role="group"
                    aria-label="Typography pairing"
                    className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1"
                  >
                    {(
                      [
                        { id: 'classic', label: 'Sans + Serif' },
                        { id: 'editorial', label: 'Fraunces' },
                        { id: 'mono', label: 'Studio Mono' },
                      ] as const
                    ).map((item) => {
                      const selected = cardTypography === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setCardTypography(item.id)}
                          className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          style={
                            selected
                              ? {
                                  backgroundColor: activeTheme.accent,
                                  color: activeTheme.onAccent,
                                }
                              : { color: 'rgba(255,255,255,0.82)' }
                          }
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Quote controls */}
                <div className="space-y-3 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm font-medium text-white/85">
                      <input
                        type="checkbox"
                        checked={includeQuote}
                        onChange={(e) => setIncludeQuote(e.target.checked)}
                        className="h-4 w-4 cursor-pointer rounded border-white/30 bg-black/40 accent-white"
                      />
                      <span>Include quote on card</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(activeQuote.id)}
                        aria-pressed={activeQuote.isFavorite}
                        aria-label="Favorite active quote"
                        className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 transition-colors hover:bg-white/10"
                        style={
                          activeQuote.isFavorite
                            ? { color: activeTheme.accent }
                            : { color: '#CBD5E1' }
                        }
                      >
                        <Star
                          className="h-4 w-4"
                          fill={activeQuote.isFavorite ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCycleQuote(-1)}
                        aria-label="Previous quote"
                        className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 text-white transition-colors hover:bg-white/10"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCycleQuote(1)}
                        aria-label="Next quote"
                        className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 text-white transition-colors hover:bg-white/10"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {includeQuote && (
                    <p className="text-xs leading-relaxed text-white/70">
                      “{activeQuote.text}” — {activeQuote.author}
                    </p>
                  )}

                  <div className="border-t border-white/10 pt-3">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm font-medium text-white/85">
                      <input
                        type="checkbox"
                        checked={includeQr}
                        onChange={(e) => setIncludeQr(e.target.checked)}
                        className="h-4 w-4 cursor-pointer rounded border-white/30 bg-black/40 accent-white"
                      />
                      <QrCode className="h-4 w-4 text-white/70" aria-hidden="true" />
                      <span>Include scannable QR code</span>
                    </label>
                    <p className="mt-1 pl-6 text-xs text-white/55">
                      Embeds a live QR code linking directly to this greeting card URL.
                    </p>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Dominant Live Card Preview Stage */}
            <div className="lg:sticky lg:top-6 lg:col-span-7">
              <section className="rounded-2xl border border-white/14 bg-white/[0.06] p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Live card preview</h2>
                    <p className="text-xs text-white/65">
                      {cardLayout.charAt(0).toUpperCase() + cardLayout.slice(1)} layout{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span className="tabular-nums">
                        {dims.width} × {dims.height} px ({dims.ratioLabel})
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetStudio}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-black/20 px-3 py-1.5 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Live PNG stage */}
                <div className="flex min-h-[340px] items-center justify-center rounded-xl border border-white/10 bg-black/35 p-4 sm:p-6">
                  {renderedCard ? (
                    <img
                      src={renderedCard.dataUrl}
                      alt={`${resolvedHeadline} greeting card preview`}
                      className={`max-h-[560px] w-auto rounded-lg object-contain shadow-2xl transition-opacity duration-150 ${
                        isRendering ? 'opacity-80' : 'opacity-100'
                      }`}
                    />
                  ) : (
                    <p className="py-20 text-sm text-white/65">Rendering preview…</p>
                  )}
                </div>

                {/* Export, Save & Share Bar */}
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={handleDownloadCurrent}
                    disabled={!renderedCard}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    style={{
                      backgroundColor: activeTheme.accent,
                      color: activeTheme.onAccent,
                    }}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToGallery}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Save to gallery</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareCurrent}
                    disabled={!renderedCard}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/6 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/12 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyImage}
                    disabled={!renderedCard}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy image</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>Copy link</span>
                  </button>
                </div>

                {statusMessage && (
                  <p
                    role="status"
                    className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-300"
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{statusMessage}</span>
                  </p>
                )}
              </section>
            </div>
          </div>

          {/* Saved Card Gallery */}
          <GallerySection
            cards={savedCards}
            activeTheme={activeTheme}
            downloadingCardId={downloadingCardId}
            onSaveCurrent={handleSaveToGallery}
            onLoadCard={handleLoadSavedCard}
            onDownloadSavedCard={handleDownloadSavedCard}
            onDeleteCard={handleDeleteSavedCard}
          />

          {/* Quote & Favorites Library */}
          <QuoteLibrarySection
            quotes={quotes}
            activeQuoteId={activeQuote.id}
            activeTheme={activeTheme}
            onSelectQuote={(quote) => {
              setActiveQuoteId(quote.id);
              setIncludeQuote(true);
              setStatusMessage(`Selected quote by ${quote.author}.`);
            }}
            onToggleFavorite={handleToggleFavorite}
            onAddQuote={handleAddQuote}
            onDeleteQuote={handleDeleteQuote}
          />
        </main>

        <footer className="mt-auto border-t border-white/10 pt-5 text-xs text-white/55">
          Hello Android <span aria-hidden="true">·</span> Greeting Card Studio &amp; Native Compose Workspace
        </footer>
      </div>
    </div>
  );
}
