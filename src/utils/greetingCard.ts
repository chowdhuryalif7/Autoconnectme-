import QRCode from 'qrcode';
import type {
  CardAspect,
  CardLayout,
  CardTypography,
  OccasionTone,
  ThemePreset,
} from '../types/studio';

export interface GreetingCardOptions {
  headline: string;
  senderName: string;
  recipientName: string;
  occasion: OccasionTone;
  customMessage: string;
  theme: ThemePreset;
  aspect: CardAspect;
  layout: CardLayout;
  typography: CardTypography;
  includeQuote: boolean;
  includeQr?: boolean;
  shareUrl?: string;
  quoteText: string;
  quoteAuthor: string;
}

export interface RenderedCard {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  fileName: string;
}

function parseHexRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '').trim();
  if (normalized.length === 3) {
    const r = parseInt(normalized[0] + normalized[0], 16);
    const g = parseInt(normalized[1] + normalized[1], 16);
    const b = parseInt(normalized[2] + normalized[2], 16);
    return [r, g, b];
  }
  if (normalized.length === 6) {
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [99, 102, 241];
}

export function getContrastTextColor(hex: string): string {
  const [r, g, b] = parseHexRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#090D16' : '#FFFFFF';
}

export function mixHex(hexA: string, hexB: string, ratio = 0.5): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const mix = (a: number, b: number) =>
    Math.round(a + (b - a) * ratio)
      .toString(16)
      .padStart(2, '0');
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`.toUpperCase();
}

export function buildThemeGradientCss(theme: ThemePreset): string {
  return `linear-gradient(160deg, ${theme.gradientStart} 0%, ${theme.gradientMid} 52%, ${theme.gradientEnd} 100%)`;
}

function getFontFamilySet(typography: CardTypography) {
  switch (typography) {
    case 'editorial':
      return {
        headline: '"Fraunces", Georgia, serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        quote: '"Fraunces", Georgia, serif',
      };
    case 'mono':
      return {
        headline: '"Outfit", system-ui, sans-serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        quote: '"JetBrains Mono", ui-monospace, monospace',
      };
    case 'classic':
    default:
      return {
        headline: '"Plus Jakarta Sans", system-ui, sans-serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        quote: '"Lora", Georgia, serif',
      };
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${currentLine} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [currentLine, ...words.slice(i + 1)].join(' ');
        let clipped = rest;
        while (ctx.measureText(`${clipped}…`).width > maxWidth && clipped.length > 1) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(rest === clipped ? clipped : `${clipped}…`);
        return lines;
      }
    }
  }

  lines.push(currentLine);
  return lines;
}

function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'greeting';
}

export function getCardDimensions(aspect: CardAspect): { width: number; height: number; ratioLabel: string } {
  switch (aspect) {
    case 'story':
      return { width: 1080, height: 1920, ratioLabel: '9:16' };
    case 'square':
      return { width: 1200, height: 1200, ratioLabel: '1:1' };
    case 'landscape':
    default:
      return { width: 1600, height: 900, ratioLabel: '16:9' };
  }
}

export async function renderGreetingCard(options: GreetingCardOptions): Promise<RenderedCard> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font loading fails
    }
  }

  const { width, height, ratioLabel } = getCardDimensions(options.aspect);
  const fonts = getFontFamilySet(options.typography);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  // 1. Directional gradient background
  const bgGradient = ctx.createLinearGradient(0, 0, width, height);
  bgGradient.addColorStop(0, options.theme.gradientStart);
  bgGradient.addColorStop(0.52, options.theme.gradientMid);
  bgGradient.addColorStop(1, options.theme.gradientEnd);
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // 2. Atmospheric radial accent
  const glow = ctx.createRadialGradient(
    width * 0.85,
    height * 0.15,
    24,
    width * 0.85,
    height * 0.15,
    Math.max(width, height) * 0.55
  );
  glow.addColorStop(0, `${options.theme.accent}36`);
  glow.addColorStop(1, `${options.theme.accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const frameInset = options.aspect === 'story' ? 54 : 52;
  const frameRadius = 28;

  const isSplit = options.layout === 'split';
  const isCentered = options.layout === 'centered';
  const isStory = options.aspect === 'story';

  // Split band geometry
  const splitBandWidth = isSplit && !isStory ? Math.round(width * 0.27) : 0;
  const splitBandHeight = isSplit && isStory ? 340 : 0;

  if (isSplit) {
    ctx.save();
    ctx.fillStyle = options.theme.accent;
    if (isStory) {
      ctx.fillRect(0, 0, width, splitBandHeight);
    } else {
      ctx.fillRect(0, 0, splitBandWidth, height);
    }

    // Band typography
    ctx.fillStyle = options.theme.onAccent;
    ctx.textBaseline = 'top';
    const bandX = 64;
    const bandY = 64;
    ctx.font = `700 22px ${fonts.body}`;
    ctx.fillText('HELLO ANDROID', bandX, bandY);

    ctx.font = `600 44px ${fonts.headline}`;
    const occasionLines = wrapLines(ctx, options.occasion, isStory ? width - 128 : splitBandWidth - 112, 2);
    occasionLines.forEach((line, idx) => {
      ctx.fillText(line, bandX, bandY + 58 + idx * 52);
    });

    ctx.font = `500 22px ${fonts.body}`;
    ctx.globalAlpha = 0.85;
    const bandMeta = options.recipientName.trim()
      ? `For ${options.recipientName.trim()}`
      : options.theme.name;
    const bandMetaY = isStory ? splitBandHeight - 72 : height - 96;
    ctx.fillText(bandMeta, bandX, bandMetaY);
    ctx.restore();
  } else {
    // Subtle geometric rings for Editorial & Centered layouts
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.5;
    if (isCentered) {
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.37, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(width * 0.88, height * 0.2, 200, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * 0.88, height * 0.2, 315, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Hairline border frame
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(
      frameInset,
      frameInset,
      width - frameInset * 2,
      height - frameInset * 2,
      frameRadius
    );
    ctx.stroke();
    ctx.restore();
  }

  // Content area bounds
  const contentLeft = isSplit && !isStory ? splitBandWidth + 80 : frameInset + 72;
  const contentRight = isSplit && !isStory ? width - 80 : width - frameInset - 72;
  const contentTop = isSplit && isStory ? splitBandHeight + 86 : frameInset + 64;
  const contentBottom = height - (isSplit ? 64 : frameInset + 64);
  const contentWidth = contentRight - contentLeft;
  const centerX = contentLeft + contentWidth / 2;

  ctx.textAlign = isCentered ? 'center' : 'left';
  ctx.textBaseline = 'top';

  // Header metadata row (for Editorial & Centered; Split already shows metadata in band)
  let cursorY = contentTop;
  if (!isSplit) {
    if (isCentered) {
      ctx.fillStyle = options.theme.accent;
      ctx.beginPath();
      ctx.roundRect(centerX - 24, cursorY, 48, 4, 2);
      ctx.fill();
      cursorY += 28;
      ctx.font = `600 22px ${fonts.body}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillText(
        `Hello Android  ·  ${options.occasion}  ·  ${options.theme.name}`,
        centerX,
        cursorY
      );
      cursorY += 72;
    } else {
      ctx.fillStyle = options.theme.accent;
      ctx.beginPath();
      ctx.roundRect(contentLeft, cursorY + 8, 36, 4, 2);
      ctx.fill();
      ctx.font = `600 22px ${fonts.body}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillText(
        `Hello Android  ·  ${options.occasion}  ·  ${options.theme.name}`,
        contentLeft + 52,
        cursorY
      );
      cursorY += 86;
    }
  } else {
    ctx.font = `600 22px ${fonts.body}`;
    ctx.fillStyle = options.theme.accent;
    ctx.fillText(options.theme.name.toUpperCase(), contentLeft, cursorY);
    cursorY += 56;
  }

  // Headline
  const headlineSize = isStory ? 84 : options.aspect === 'square' ? 76 : isSplit ? 74 : 84;
  const headlineLineHeight = Math.round(headlineSize * 1.12);
  ctx.font = `700 ${headlineSize}px ${fonts.headline}`;
  ctx.fillStyle = '#FFFFFF';

  const headlineLines = wrapLines(ctx, options.headline || 'Welcome!', contentWidth, 3);
  const drawX = isCentered ? centerX : contentLeft;

  headlineLines.forEach((line) => {
    ctx.fillText(line, drawX, cursorY);
    cursorY += headlineLineHeight;
  });

  const hasQr = Boolean(options.includeQr && options.shareUrl?.trim());
  const qrCodeSize = isStory ? 132 : 114;
  const qrPadding = 12;
  const qrBoxSize = qrCodeSize + qrPadding * 2;
  const qrX = contentRight - qrBoxSize;
  const qrY = contentBottom - qrBoxSize;

  // Custom Message
  const trimmedMsg = options.customMessage.trim();
  if (trimmedMsg) {
    cursorY += isStory ? 30 : 20;
    const bodySize = isStory ? 34 : 30;
    const bodyLineHeight = Math.round(bodySize * 1.44);
    ctx.font = `400 ${bodySize}px ${fonts.body}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    const maxMsgLines = isStory ? 6 : hasQr && !isCentered ? 3 : isCentered && hasQr ? 2 : 4;
    const msgWidth =
      hasQr && !isCentered && !isStory && cursorY + bodyLineHeight * 2 > qrY
        ? contentWidth - qrBoxSize - 44
        : isCentered
          ? contentWidth * 0.9
          : contentWidth;
    const msgLines = wrapLines(ctx, trimmedMsg, msgWidth, maxMsgLines);
    msgLines.forEach((line) => {
      ctx.fillText(line, drawX, cursorY);
      cursorY += bodyLineHeight;
    });
  }

  // Optional Quote block
  if (options.includeQuote && options.quoteText.trim()) {
    cursorY += isStory ? 48 : 28;
    const reserveRightForQr = hasQr && !isStory && !isCentered;
    const dividerRight = reserveRightForQr ? qrX - 44 : contentRight;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (isCentered) {
      ctx.moveTo(centerX - 120, cursorY);
      ctx.lineTo(centerX + 120, cursorY);
    } else {
      ctx.moveTo(contentLeft, cursorY);
      ctx.lineTo(dividerRight, cursorY);
    }
    ctx.stroke();

    cursorY += isStory ? 40 : 26;
    const quoteSize = options.typography === 'mono' ? (isStory ? 28 : 25) : isStory ? 36 : 30;
    const quoteLineHeight = Math.round(quoteSize * 1.4);
    ctx.font = `400 ${quoteSize}px ${fonts.quote}`;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';

    const quoteMaxWidth = reserveRightForQr
      ? contentWidth - qrBoxSize - 44
      : isCentered
        ? contentWidth * (hasQr && !isStory ? 0.72 : 0.88)
        : contentWidth;
    const maxQuoteLines = isStory ? 5 : hasQr && isCentered ? 2 : 3;

    const quoteLines = wrapLines(
      ctx,
      `“${options.quoteText.trim()}”`,
      quoteMaxWidth,
      maxQuoteLines
    );

    quoteLines.forEach((line) => {
      ctx.fillText(line, drawX, cursorY);
      cursorY += quoteLineHeight;
    });

    cursorY += 14;
    ctx.font = `600 22px ${fonts.body}`;
    ctx.fillStyle = options.theme.accent;
    ctx.fillText(`— ${options.quoteAuthor.trim() || 'Developer'}`, drawX, cursorY);
  }

  // Footer signature
  ctx.font = `500 21px ${fonts.body}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.textBaseline = 'bottom';

  const sender = options.senderName.trim();
  const recipient = options.recipientName.trim();
  let signature = 'Hello Android Studio';
  if (sender && recipient) {
    signature = `From ${sender} to ${recipient}`;
  } else if (sender) {
    signature = `From ${sender}`;
  } else if (recipient) {
    signature = `For ${recipient}`;
  }

  if (hasQr && options.shareUrl) {
    // Draw clean white quiet-zone container for crisp scannability
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 16);
    ctx.fill();

    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, options.shareUrl, {
      width: qrCodeSize,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrCanvas, qrX + qrPadding, qrY + qrPadding, qrCodeSize, qrCodeSize);
    ctx.restore();

    // Align footer signature cleanly to the left of the QR code
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fillText(`${signature}  ·  ${ratioLabel}`, contentLeft, contentBottom);

    ctx.textAlign = 'right';
    ctx.font = `500 18px ${fonts.body}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.fillText('Scan to open card', qrX - 20, contentBottom);
  } else if (isCentered) {
    ctx.textAlign = 'center';
    ctx.fillText(`${signature}  ·  ${ratioLabel}`, centerX, contentBottom);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(signature, contentLeft, contentBottom);
    ctx.textAlign = 'right';
    ctx.fillText(ratioLabel, contentRight, contentBottom);
  }
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to export PNG image'));
      },
      'image/png',
      1
    );
  });

  const dataUrl = canvas.toDataURL('image/png');
  const namePart = slugify(recipient || sender || 'developer');
  const fileName = `hello-android-${namePart}-${options.theme.id}-${options.aspect}.png`;

  return {
    blob,
    dataUrl,
    width,
    height,
    fileName,
  };
}
