import { useState, type FormEvent } from 'react';
import { Check, Copy, Plus, Star, Trash2 } from 'lucide-react';
import type { QuoteItem, ThemePreset } from '../types/studio';

interface QuoteLibrarySectionProps {
  quotes: QuoteItem[];
  activeQuoteId: string;
  activeTheme: ThemePreset;
  onSelectQuote: (quote: QuoteItem) => void;
  onToggleFavorite: (id: string) => void;
  onAddQuote: (text: string, author: string) => void;
  onDeleteQuote: (id: string) => void;
}

export function QuoteLibrarySection({
  quotes,
  activeQuoteId,
  activeTheme,
  onSelectQuote,
  onToggleFavorite,
  onAddQuote,
  onDeleteQuote,
}: QuoteLibrarySectionProps) {
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [newText, setNewText] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const favoriteCount = quotes.filter((q) => q.isFavorite).length;
  const visibleQuotes =
    filter === 'favorites' ? quotes.filter((q) => q.isFavorite) : quotes;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = newText.trim();
    if (!text) return;
    onAddQuote(text, newAuthor.trim() || 'Personal Note');
    setNewText('');
    setNewAuthor('');
  };

  const handleCopy = async (quote: QuoteItem) => {
    try {
      await navigator.clipboard.writeText(`"${quote.text}" — ${quote.author}`);
      setCopiedId(quote.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === quote.id ? null : prev)), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      id="quotes"
      className="space-y-6 border-t border-white/10 pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Quote &amp; favorites library
          </h2>
          <p className="mt-1 text-sm text-white/70">
            Star your favorite lines or add custom quotes to reuse on any greeting card.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter quotes"
          className="inline-flex rounded-xl bg-black/25 p-1"
        >
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={
              filter === 'all'
                ? { backgroundColor: activeTheme.accent, color: activeTheme.onAccent }
                : { color: 'rgba(255,255,255,0.78)' }
            }
          >
            All (<span className="tabular-nums">{quotes.length}</span>)
          </button>
          <button
            type="button"
            aria-pressed={filter === 'favorites'}
            onClick={() => setFilter('favorites')}
            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={
              filter === 'favorites'
                ? { backgroundColor: activeTheme.accent, color: activeTheme.onAccent }
                : { color: 'rgba(255,255,255,0.78)' }
            }
          >
            Favorites (<span className="tabular-nums">{favoriteCount}</span>)
          </button>
        </div>
      </div>

      {/* Add custom quote */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-6">
          <label htmlFor="new-quote-text" className="mb-1.5 block text-xs font-medium text-white/75">
            Quote or greeting line
          </label>
          <input
            id="new-quote-text"
            type="text"
            value={newText}
            onChange={(event) => setNewText(event.target.value)}
            placeholder="Write a quote to save in your library"
            className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/25 px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/45 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="new-quote-author" className="mb-1.5 block text-xs font-medium text-white/75">
            Attribution
          </label>
          <input
            id="new-quote-author"
            type="text"
            value={newAuthor}
            onChange={(event) => setNewAuthor(event.target.value)}
            placeholder="Author or your name"
            className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/25 px-3.5 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/45 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={!newText.trim()}
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              backgroundColor: activeTheme.accent,
              color: activeTheme.onAccent,
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add quote</span>
          </button>
        </div>
      </form>

      {visibleQuotes.length === 0 ? (
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-8 text-center">
          <p className="text-base font-medium text-white">No favorite quotes yet</p>
          <p className="mt-1 text-sm text-white/65">
            Switch to All and star any quote you want to keep close at hand.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/10 rounded-2xl border border-white/12 bg-white/[0.04]">
          {visibleQuotes.map((quote) => {
            const isActive = quote.id === activeQuoteId;
            return (
              <div
                key={quote.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-serif text-base leading-relaxed text-white">
                    “{quote.text}”
                  </p>
                  <p className="text-xs text-white/65">
                    — {quote.author}
                    {isActive && (
                      <>
                        {' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span style={{ color: activeTheme.accent }} className="font-semibold">
                          Active on card
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={quote.isFavorite}
                    aria-label={quote.isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                    onClick={() => onToggleFavorite(quote.id)}
                    className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    style={quote.isFavorite ? { color: activeTheme.accent } : { color: '#CBD5E1' }}
                  >
                    <Star
                      className="h-4 w-4"
                      fill={quote.isFavorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(quote)}
                    aria-label="Copy quote"
                    className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {copiedId === quote.id ? (
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectQuote(quote)}
                    className="inline-flex min-h-[42px] cursor-pointer items-center whitespace-nowrap rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {isActive ? 'Selected' : 'Use on card'}
                  </button>

                  {quote.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteQuote(quote.id)}
                      aria-label="Delete custom quote"
                      className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/20 text-white/75 transition-colors hover:bg-rose-500/20 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
