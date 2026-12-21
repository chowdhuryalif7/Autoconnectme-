import { Download, ArrowUpRight, Trash2, BookmarkPlus } from 'lucide-react';
import type { SavedCardItem, ThemePreset } from '../types/studio';
import { buildThemeGradientCss } from '../utils/greetingCard';

interface GallerySectionProps {
  cards: SavedCardItem[];
  activeTheme: ThemePreset;
  downloadingCardId: string | null;
  onSaveCurrent: () => void;
  onLoadCard: (card: SavedCardItem) => void;
  onDownloadSavedCard: (card: SavedCardItem) => void;
  onDeleteCard: (id: string) => void;
}

const ASPECT_LABELS: Record<SavedCardItem['aspect'], string> = {
  landscape: '16:9',
  square: '1:1',
  story: '9:16',
};

const LAYOUT_LABELS: Record<SavedCardItem['layout'], string> = {
  editorial: 'Editorial',
  centered: 'Centered',
  split: 'Split',
};

export function GallerySection({
  cards,
  activeTheme,
  downloadingCardId,
  onSaveCurrent,
  onLoadCard,
  onDownloadSavedCard,
  onDeleteCard,
}: GallerySectionProps) {
  return (
    <section
      id="gallery"
      className="space-y-6 border-t border-white/10 pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Saved card gallery
          </h2>
          <p className="mt-1 text-sm text-white/70">
            Reopen, customize, or export any greeting card saved in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveCurrent}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/8 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
          <span>Save current card</span>
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-8 text-center">
          <p className="text-base font-medium text-white">No saved greeting cards yet</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/65">
            Personalize your greeting in the studio above and click Save to gallery to keep reusable
            cards here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const formattedDate = new Date(card.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            });
            const recipientSummary = card.recipientName.trim()
              ? `To ${card.recipientName.trim()}`
              : card.senderName.trim()
                ? `From ${card.senderName.trim()}`
                : card.occasion;

            return (
              <article
                key={card.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/14 bg-white/[0.05]"
              >
                {/* Miniature visual card preview */}
                <div
                  className="relative flex min-h-[156px] flex-col justify-between p-5"
                  style={{ background: buildThemeGradientCss(card.theme) }}
                >
                  {card.layout === 'split' && (
                    <div
                      className="absolute inset-y-0 left-0 w-3"
                      style={{ backgroundColor: card.theme.accent }}
                      aria-hidden="true"
                    />
                  )}

                  <div className={card.layout === 'split' ? 'pl-2' : ''}>
                    <p className="text-xs font-medium text-white/70">
                      {card.theme.name} <span aria-hidden="true">·</span> {LAYOUT_LABELS[card.layout]}
                    </p>
                    <h3 className="mt-2 line-clamp-2 text-xl font-semibold leading-snug text-white">
                      {card.headline}
                    </h3>
                    {card.customMessage.trim() && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/80">
                        {card.customMessage}
                      </p>
                    )}
                  </div>

                  <p
                    className={`mt-4 text-xs text-white/65 ${
                      card.layout === 'split' ? 'pl-2' : ''
                    }`}
                  >
                    {recipientSummary} <span aria-hidden="true">·</span>{' '}
                    <span className="tabular-nums">{ASPECT_LABELS[card.aspect]}</span>
                  </p>
                </div>

                {/* Card footer actions */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div className="flex items-center justify-between text-xs text-white/60">
                    <span>{card.occasion}</span>
                    <span className="tabular-nums">Saved {formattedDate}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadCard(card)}
                      className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      style={{
                        backgroundColor: activeTheme.accent,
                        color: activeTheme.onAccent,
                      }}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load in studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDownloadSavedCard(card)}
                      disabled={downloadingCardId === card.id}
                      aria-label={`Download ${card.headline} as PNG`}
                      className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/6 text-white transition-colors hover:bg-white/14 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      aria-label={`Delete ${card.headline}`}
                      className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/6 text-white/75 transition-colors hover:bg-rose-500/20 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
