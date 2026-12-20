import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Film, Plus, Scale, Trash2 } from 'lucide-react';
import { DEVELOPER_CREDIT, findBrandLogoUrl, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onSendImageToEditor: (dataUrl: string, title: string, subtitle?: string) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface CompareRow {
  id: string;
  label: string;
  leftVal: string;
  rightVal: string;
}

function loadImg(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function ComparisonStudioView({ db, onSendImageToEditor, onNotify }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const products = db.productLibrary;
  const [leftId, setLeftId] = useState(products[0]?.id || '');
  const [rightId, setRightId] = useState(products[1]?.id || products[0]?.id || '');
  const [title, setTitle] = useState('مقارنة سريعة بين منتجين');
  const [rows, setRows] = useState<CompareRow[]>([
    { id: 'r1', label: 'الوكالة / الماركة', leftVal: products[0]?.brand || '-', rightVal: products[1]?.brand || '-' },
    { id: 'r2', label: 'الفئة', leftVal: products[0]?.category || '-', rightVal: products[1]?.category || '-' },
    { id: 'r3', label: 'أبرز المميزات', leftVal: products[0]?.specs || '-', rightVal: products[1]?.specs || '-' },
    { id: 'r4', label: 'الفحص والتشغيل', leftVal: 'مفحوص بالورشة 100%', rightVal: 'مفحوص بالورشة 100%' },
    { id: 'r5', label: 'التوصيل داخل بغداد', leftVal: 'مجاني ✓', rightVal: 'مجاني ✓' },
  ]);

  const leftP = products.find((p) => p.id === leftId);
  const rightP = products.find((p) => p.id === rightId);

  const syncDefaults = (nextLeftId: string, nextRightId: string) => {
    const lp = products.find((p) => p.id === nextLeftId);
    const rp = products.find((p) => p.id === nextRightId);
    setRows([
      { id: 'r1', label: 'الوكالة / الماركة', leftVal: lp?.brand || '-', rightVal: rp?.brand || '-' },
      { id: 'r2', label: 'الفئة', leftVal: lp?.category || '-', rightVal: rp?.category || '-' },
      { id: 'r3', label: 'أبرز المميزات', leftVal: lp?.specs || '-', rightVal: rp?.specs || '-' },
      { id: 'r4', label: 'الفحص والتشغيل', leftVal: 'مفحوص بالورشة 100%', rightVal: 'مفحوص بالورشة 100%' },
      { id: 'r5', label: 'التوصيل داخل بغداد', leftVal: 'مجاني ✓', rightVal: 'مجاني ✓' },
    ]);
  };

  const drawCard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 1280;
    const H = 900;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#071636');
    grad.addColorStop(1, '#064e3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.direction = 'rtl';

    const [logoMain, lImg, rImg, lBrand, rBrand] = await Promise.all([
      loadImg(STUDIO_ASSETS.logoOfficial),
      loadImg(leftP?.imageUrl),
      loadImg(rightP?.imageUrl),
      loadImg(leftP?.brandLogoUrl || findBrandLogoUrl(leftP?.brand)),
      loadImg(rightP?.brandLogoUrl || findBrandLogoUrl(rightP?.brand)),
    ]);

    // Header
    if (logoMain) {
      ctx.beginPath();
      ctx.roundRect(W - 122, 32, 82, 82, 16);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.drawImage(logoMain, W - 114, 40, 66, 66);
    }
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.font = '900 40px Cairo, sans-serif';
    ctx.fillText(title, W - 144, 74, 820);
    ctx.fillStyle = '#34d399';
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText(`${db.settings.companyNameAr} · ${db.settings.phone}`, W - 144, 108, 820);

    // Product cards
    const drawSide = (x: number, p: typeof leftP, img: HTMLImageElement | null, bImg: HTMLImageElement | null, accent: string) => {
      const cw = 430;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, 142, cw, 280, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      if (img) {
        const s = Math.min((cw - 40) / img.width, 210 / img.height);
        ctx.drawImage(img, x + (cw - img.width * s) / 2, 158 + (210 - img.height * s) / 2, img.width * s, img.height * s);
      }
      ctx.restore();

      if (bImg) {
        ctx.beginPath();
        ctx.roundRect(x + 14, 156, 86, 48, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.drawImage(bImg, x + 20, 162, 74, 36);
      }

      ctx.beginPath();
      ctx.roundRect(x, 384, cw, 46, 14);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 21px Cairo, sans-serif';
      ctx.fillText(p?.nameAr || 'منتج', x + cw / 2, 415, cw - 24);
    };

    drawSide(W - 40 - 430, leftP, lImg, lBrand, '#1d4ed8');
    drawSide(40, rightP, rImg, rBrand, '#059669');

    // VS badge
    ctx.beginPath();
    ctx.arc(W / 2, 276, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 30px sans-serif';
    ctx.fillText('VS', W / 2, 287);

    // Rows
    const startY = 466;
    const maxRows = Math.min(rows.length, 6);
    const rowH = Math.min(58, Math.floor(330 / Math.max(1, maxRows)));
    rows.slice(0, maxRows).forEach((row, idx) => {
      const ry = startY + idx * (rowH + 8);
      ctx.beginPath();
      ctx.roundRect(40, ry, W - 80, rowH, 14);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.06)';
      ctx.fill();

      ctx.fillStyle = '#93c5fd';
      ctx.textAlign = 'center';
      ctx.font = '800 18px Cairo, sans-serif';
      ctx.fillText(row.label, W / 2, ry + rowH / 2 + 6, 260);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px Cairo, sans-serif';
      ctx.fillText(row.leftVal, W - 40 - 215, ry + rowH / 2 + 6, 400);
      ctx.fillText(row.rightVal, 40 + 215, ry + rowH / 2 + 6, 400);
    });

    // Footer
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'center';
    ctx.font = '800 22px Cairo, sans-serif';
    ctx.fillText(`للاستشارة والطلب المباشر: ${db.settings.phone}  |  توصيل مجاني داخل بغداد`, W / 2, H - 40, W - 120);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '700 13px monospace';
    ctx.fillText(`${DEVELOPER_CREDIT.name} ${DEVELOPER_CREDIT.handle}`, 28, H - 16);
  }, [db.settings.companyNameAr, db.settings.phone, leftP, rightP, rows, title]);

  useEffect(() => {
    void drawCard();
  }, [drawCard]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `jannah-compare-${Date.now()}.png`;
    a.click();
    onNotify('تم تصدير بطاقة المقارنة جاهزة للواتساب!', 'success');
  };

  const handleSendToEditor = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSendImageToEditor(canvas.toDataURL('image/png'), title, `${leftP?.nameAr || ''} VS ${rightP?.nameAr || ''}`);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[430px_1fr]">
      <div className="studio-panel rounded-2xl p-5 space-y-4 h-fit">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-[var(--studio-text)]">استوديو مقارنة المنتجات (VS)</h2>
            <p className="text-[11px] text-[var(--studio-muted)]">قارن أي منتجين بوضوح للزبون وصدّر صورة PNG أو أرسلها للفيديو.</p>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">عنوان المقارنة</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-blue-400">المنتج الأول (يمين)</label>
            <select
              value={leftId}
              onChange={(e) => { setLeftId(e.target.value); syncDefaults(e.target.value, rightId); }}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-2 text-xs text-[var(--studio-text)]"
            >
              {products.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-emerald-400">المنتج الثاني (يسار)</label>
            <select
              value={rightId}
              onChange={(e) => { setRightId(e.target.value); syncDefaults(leftId, e.target.value); }}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-2 text-xs text-[var(--studio-text)]"
            >
              {products.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--studio-muted)]">بنود المقارنة</span>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, { id: `r-${Date.now()}`, label: 'مواصفة', leftVal: '-', rightVal: '-' }])}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-bold text-emerald-400"
            >
              <Plus className="h-3 w-3" /> إضافة بند
            </button>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5 items-center">
              <input
                value={r.leftVal}
                onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, leftVal: e.target.value } : x))}
                placeholder="الأول"
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5 text-[11px] text-[var(--studio-text)]"
              />
              <input
                value={r.label}
                onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, label: e.target.value } : x))}
                placeholder="البند"
                className="rounded-lg border border-blue-500/30 bg-[var(--studio-bg)] px-2 py-1.5 text-[11px] font-bold text-blue-300 text-center"
              />
              <input
                value={r.rightVal}
                onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, rightVal: e.target.value } : x))}
                placeholder="الثاني"
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5 text-[11px] text-[var(--studio-text)]"
              />
              <button
                type="button"
                onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))}
                className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid gap-2 pt-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-sm font-black text-white shadow-lg"
          >
            <Download className="h-4 w-4" /> تصدير بطاقة المقارنة PNG
          </button>
          <button
            type="button"
            onClick={handleSendToEditor}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-400"
          >
            <Film className="h-4 w-4" /> إرسال كشريحة إلى محرر هوليوود
          </button>
        </div>
      </div>

      <div className="studio-panel rounded-2xl p-6 flex flex-col items-center justify-center gap-3 min-h-[500px]">
        <div className="text-xs font-bold text-[var(--studio-muted)]">معاينة جاهزة للإرسال عبر واتساب (1280 × 900)</div>
        <canvas
          ref={canvasRef}
          className="w-full max-w-3xl rounded-xl border border-[var(--studio-border-strong)] shadow-2xl"
        />
      </div>
    </div>
  );
}
