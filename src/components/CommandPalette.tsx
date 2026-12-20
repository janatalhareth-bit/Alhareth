import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, FileText, Package, Search, StickyNote, X } from 'lucide-react';
import type { StudioDatabase, StudioSection } from '../types/studio';

interface NavEntry {
  id: StudioSection;
  label: string;
  group: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  navItems: NavEntry[];
  db: StudioDatabase;
  onNavigate: (section: StudioSection, payload?: string) => void;
}

export function CommandPalette({ open, onClose, navItems, db, onNavigate }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = navItems
      .filter((i) => !q || i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || i.id.includes(q))
      .slice(0, 10)
      .map((i) => ({
        key: `nav-${i.id}`,
        title: i.label,
        meta: i.group,
        kind: 'page' as const,
        onPick: () => onNavigate(i.id),
      }));

    const products = q
      ? db.productLibrary
          .filter((p) => p.nameAr.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
          .slice(0, 5)
          .map((p) => ({
            key: `prod-${p.id}`,
            title: p.nameAr,
            meta: `${p.brand} · مكتبة المنتجات`,
            kind: 'product' as const,
            onPick: () => onNavigate('product-library'),
          }))
      : [];

    const quotes = q
      ? db.quotations
          .filter((d) => d.quoteNumber.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q))
          .slice(0, 4)
          .map((d) => ({
            key: `q-${d.id}`,
            title: `${d.quoteNumber} — ${d.customerName}`,
            meta: 'عروض الأسعار والفواتير',
            kind: 'quote' as const,
            onPick: () => onNavigate('quotations'),
          }))
      : [];

    const notes = q
      ? db.notes
          .filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
          .slice(0, 4)
          .map((n) => ({
            key: `n-${n.id}`,
            title: n.title,
            meta: 'ملاحظات الاستوديو',
            kind: 'note' as const,
            onPick: () => onNavigate('notes'),
          }))
      : [];

    return [...pages, ...products, ...quotes, ...notes];
  }, [db.notes, db.productLibrary, db.quotations, navItems, onNavigate, query]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[100] flex items-start justify-center bg-black/70 backdrop-blur-xs pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--studio-border)] px-4 py-3">
          <Search className="h-4 w-4 text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && results[0]) {
                results[0].onPick();
                onClose();
              }
            }}
            placeholder="ابحث عن أداة، منتج، ملاحظة، أو رقم عرض سعر..."
            className="flex-1 bg-transparent text-sm text-[var(--studio-text)] placeholder:text-[var(--studio-muted)] focus:outline-none"
          />
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[var(--studio-muted)] hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--studio-muted)]">لا توجد نتائج مطابقة.</div>
          ) : (
            results.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  r.onPick();
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[var(--studio-elevated)] transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {r.kind === 'product' && <Package className="h-4 w-4 text-emerald-400 shrink-0" />}
                  {r.kind === 'quote' && <FileText className="h-4 w-4 text-amber-400 shrink-0" />}
                  {r.kind === 'note' && <StickyNote className="h-4 w-4 text-rose-400 shrink-0" />}
                  {r.kind === 'page' && <Search className="h-3.5 w-3.5 text-blue-400 shrink-0" />}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--studio-text)]">{r.title}</div>
                    <div className="truncate text-[10px] text-[var(--studio-muted)]">{r.meta}</div>
                  </div>
                </div>
                <ArrowLeft className="h-3.5 w-3.5 text-[var(--studio-muted)] shrink-0" />
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-[var(--studio-border)] bg-[var(--studio-bg)]/50 px-4 py-2 text-[10px] text-[var(--studio-muted)]">
          <span>Enter لفتح أول نتيجة · Esc للإغلاق</span>
          <span className="font-mono-tech">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
