import { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  Mic,
  MicOff,
  Pin,
  Plus,
  Search,
  Share2,
  Square,
  StickyNote,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { SocialScheduledPost, StudioDatabase, StudioNote, StudioSection } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORY_META: Record<StudioNote['category'], { label: string; badge: string }> = {
  idea: { label: 'فكرة إعلان', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  customer: { label: 'متابعة زبون', badge: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  edit: { label: 'مهمة مونتاج', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  qc: { label: 'فحص وجودة', badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  general: { label: 'عام', badge: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
};

const COLOR_BORDER: Record<StudioNote['color'], string> = {
  blue: 'border-t-blue-500',
  emerald: 'border-t-emerald-500',
  amber: 'border-t-amber-500',
  rose: 'border-t-rose-500',
  slate: 'border-t-slate-400',
};

export function NotesHubView({ db, onUpdateDb, onNavigate, onNotify }: Props) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<StudioNote['category']>('idea');
  const [color, setColor] = useState<StudioNote['color']>('emerald');
  const [checkDraft, setCheckDraft] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('ALL');
  const [dictating, setDictating] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const toggleVoiceDictation = () => {
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      onNotify('المتصفح الحالي لا يدعم الإملاء الصوتي — جرّب Chrome أو Edge.', 'info');
      return;
    }
    const rec = new Rec();
    rec.lang = 'ar-IQ';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let added = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          added += event.results[i][0].transcript + ' ';
        }
      }
      if (added.trim()) {
        setContent((prev) => `${prev}${prev ? ' ' : ''}${added.trim()}`);
      }
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);
    recognitionRef.current = rec;
    setDictating(true);
    rec.start();
    onNotify('تكلّم الآن باللهجة العراقية... يتم التحويل إلى نص تلقائياً!', 'info');
  };

  const exportNoteFile = (note: StudioNote, ext: 'txt' | 'md') => {
    const body =
      ext === 'md'
        ? `# ${note.title}\n\n${note.content}\n\n${(note.checklist ?? [])
            .map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`)
            .join('\n')}`
        : `${note.title}\n\n${note.content}\n\n${(note.checklist ?? [])
            .map((c) => `[${c.done ? '✓' : ' '}] ${c.text}`)
            .join('\n')}`;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jannah-note-${note.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`تم تصدير الملاحظة بصيغة .${ext}!`, 'success');
  };

  const addNote = () => {
    if (!title.trim() && !content.trim()) {
      onNotify('اكتب عنواناً أو محتوى للملاحظة أولاً.', 'info');
      return;
    }
    const now = new Date().toISOString();
    const checklist = checkDraft
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((text, idx) => ({ id: `chk-${Date.now()}-${idx}`, text, done: false }));

    const note: StudioNote = {
      id: `note-${Date.now()}`,
      title: title.trim() || 'ملاحظة جديدة',
      content: content.trim(),
      category,
      color,
      pinned: false,
      checklist: checklist.length > 0 ? checklist : undefined,
      createdAt: now,
      updatedAt: now,
    };
    onUpdateDb((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    setTitle('');
    setContent('');
    setCheckDraft('');
    onNotify('تم حفظ الملاحظة محلياً داخل الاستوديو!', 'success');
  };

  const togglePin = (id: string) => {
    onUpdateDb((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: new Date().toISOString() } : n)),
    }));
  };

  const toggleCheck = (noteId: string, itemId: string) => {
    onUpdateDb((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              checklist: n.checklist?.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
              updatedAt: new Date().toISOString(),
            }
          : n,
      ),
    }));
  };

  const deleteNote = (id: string) => {
    const target = db.notes.find((n) => n.id === id);
    onUpdateDb((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
      trash: target
        ? [
            {
              id: `tr-${Date.now()}`,
              kind: 'note' as const,
              label: target.title,
              deletedAt: new Date().toISOString(),
              payload: target,
            },
            ...prev.trash,
          ].slice(0, 60)
        : prev.trash,
    }));
    onNotify('تم نقل الملاحظة إلى سلة المحذوفات (قابلة للاسترجاع).', 'info');
  };

  const sendToSocial = (note: StudioNote) => {
    const post: SocialScheduledPost = {
      id: `soc-note-${Date.now()}`,
      platform: 'facebook',
      title: note.title,
      caption: `${note.content}\n\n📞 ${db.settings.phone} | توصيل مجاني داخل بغداد`,
      hashtags: '#جنة_الحارث #بغداد #مضخات',
      scheduledAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      status: 'draft',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }));
    onNotify('تم تحويل الملاحظة إلى مسودة منشور في تقويم السوشيال!', 'success');
    onNavigate('social');
  };

  const visibleNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.notes]
      .filter((n) => {
        if (filterCat !== 'ALL' && n.category !== filterCat) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.checklist?.some((c) => c.text.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [db.notes, filterCat, search]);

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-emerald-600 text-white shadow-lg">
            <StickyNote className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--studio-text)]">ملاحظات ومهام الاستوديو</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              سجّل أفكار الإعلانات، متابعات الزبائن، مهام المونتاج وقوائم التحقق — وحوّل أي ملاحظة لإعلان أو منشور بضغطة!
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-3.5 w-3.5 text-[var(--studio-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالملاحظات..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] py-2 ps-8 pe-3 text-xs text-[var(--studio-text)]"
          />
        </div>
      </div>

      {/* Note Composer */}
      <div className="studio-panel rounded-2xl p-5 space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان الملاحظة أو المهمة..."
            className="md:col-span-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs font-bold text-[var(--studio-text)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StudioNote['category'])}
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            {Object.entries(CATEGORY_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="تفاصيل الفكرة أو الملاحظة أو طلب الزبون..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)]"
          />
          <textarea
            rows={3}
            value={checkDraft}
            onChange={(e) => setCheckDraft(e.target.value)}
            placeholder="قائمة مهام اختيارية (كل سطر مهمة جديدة)..."
            className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-text)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[var(--studio-muted)]">لون البطاقة:</span>
            {(['emerald', 'blue', 'amber', 'rose', 'slate'] as const).map((c) => {
              const dot =
                c === 'emerald' ? 'bg-emerald-500' : c === 'blue' ? 'bg-blue-500' : c === 'amber' ? 'bg-amber-500' : c === 'rose' ? 'bg-rose-500' : 'bg-slate-400';
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full ${dot} ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[var(--studio-surface)]' : 'opacity-70'}`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceDictation}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition ${
                dictating
                  ? 'bg-rose-600/20 border-rose-500 text-rose-300 animate-pulse'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {dictating ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-emerald-400" />}
              {dictating ? 'إيقاف الإملاء الصوتي' : 'إملاء صوتي عراقي (مايك)'}
            </button>
            <button
              type="button"
              onClick={addNote}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2 text-xs font-black text-white shadow-md"
            >
              <Plus className="h-4 w-4" /> حفظ الملاحظة
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilterCat('ALL')}
          className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${filterCat === 'ALL' ? 'bg-blue-600 text-white' : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)]'}`}
        >
          الكل ({db.notes.length})
        </button>
        {Object.entries(CATEGORY_META).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterCat(k)}
            className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${filterCat === k ? 'bg-blue-600 text-white' : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)]'}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Notes Grid */}
      {visibleNotes.length === 0 ? (
        <div className="studio-panel rounded-2xl p-10 text-center text-xs text-[var(--studio-muted)]">
          لا توجد ملاحظات مطابقة — أضف أول ملاحظة أعلاه!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleNotes.map((note) => {
            const meta = CATEGORY_META[note.category];
            return (
              <div
                key={note.id}
                className={`studio-panel rounded-2xl border-t-4 ${COLOR_BORDER[note.color]} p-4 flex flex-col gap-3`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                      {meta.label}
                    </span>
                    <h3 className="text-sm font-black text-[var(--studio-text)] break-words">{note.title}</h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePin(note.id)}
                      className={`rounded-lg p-1.5 ${note.pinned ? 'bg-amber-500/20 text-amber-400' : 'text-[var(--studio-muted)] hover:bg-white/10'}`}
                      title="تثبيت"
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(note.id)}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                      title="حذف"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {note.content && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--studio-muted)]">{note.content}</p>
                )}

                {note.checklist && note.checklist.length > 0 && (
                  <div className="space-y-1.5 rounded-xl bg-[var(--studio-bg)]/60 p-2.5 border border-[var(--studio-border)]">
                    {note.checklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleCheck(note.id, item.id)}
                        className="flex w-full items-center gap-2 text-start text-xs"
                      >
                        {item.done ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-[var(--studio-muted)]" />
                        )}
                        <span className={item.done ? 'line-through text-[var(--studio-muted)]' : 'text-[var(--studio-text)]'}>
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--studio-border)] pt-2.5">
                  <span className="font-mono-tech text-[10px] text-[var(--studio-muted)]">
                    {new Date(note.updatedAt).toLocaleDateString('ar-IQ')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportNoteFile(note, 'txt')}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-700/40 px-2 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-700 transition"
                      title="تصدير TXT"
                    >
                      <Download className="h-3 w-3" /> TXT
                    </button>
                    <button
                      type="button"
                      onClick={() => exportNoteFile(note, 'md')}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-700/40 px-2 py-1 text-[10px] font-bold text-slate-300 hover:bg-slate-700 transition"
                      title="تصدير Markdown"
                    >
                      MD
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('one-click', `${note.title}: ${note.content}`)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600/15 px-2.5 py-1 text-[10.5px] font-bold text-blue-400 hover:bg-blue-600 hover:text-white transition"
                    >
                      <Wand2 className="h-3 w-3" /> لإعلان
                    </button>
                    <button
                      type="button"
                      onClick={() => sendToSocial(note)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/15 px-2.5 py-1 text-[10.5px] font-bold text-emerald-400 hover:bg-emerald-600 hover:text-white transition"
                    >
                      <Share2 className="h-3 w-3" /> لمنشور
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
