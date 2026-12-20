import { useMemo, useState } from 'react';
import { Compass, FilePlus2, Film, Send } from 'lucide-react';
import { findBrandLogoUrl } from '../../data/studioDefaults';
import type { ProductMediaItem, StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onSendToEditor: (product: ProductMediaItem) => void;
  onSendToQuotation: (product: ProductMediaItem) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

type UseCase = 'house' | 'building' | 'well' | 'fire' | 'factory' | 'oil';

const USE_CASES: { id: UseCase; label: string; categoryMatch: string; advice: string }[] = [
  { id: 'house', label: 'منزل أو خزان أرضي', categoryMatch: 'طرد مركزي', advice: 'يُنصح بمضخة طرد مركزي هادئة بقدرة مناسبة لارتفاع الطوابق مع فحص ضغط قبل التسليم.' },
  { id: 'building', label: 'عمارة / مجمع سكني', categoryMatch: 'طرد مركزي', advice: 'يُنصح بمجموعة ضخ طرد مركزي أو بوستر بضمان الفحص والتشغيل بالورشة.' },
  { id: 'well', label: 'بئر / سحب عميق / تصريف', categoryMatch: 'غاطسة', advice: 'المضخات الغاطسة الستانلس ستيل هي الأفضل للآبار والتصريف والعمل المستمر.' },
  { id: 'fire', label: 'منظومة إطفاء حريق', categoryMatch: 'الحريق', advice: 'تحتاج منظومة حريق متكاملة (مضخة رئيسية + جوكي + لوحة تحكم) معتمدة ومفحوصة.' },
  { id: 'factory', label: 'ورشة أو معمل صناعي', categoryMatch: 'ماطورات', advice: 'الماطورات الكهربائية الصناعية بملف نحاسي ثابت تتحمل التشغيل الطويل والجهد الثقيل.' },
  { id: 'oil', label: 'ضخ دهن أو زفت ثقيل', categoryMatch: 'الدهن', advice: 'يُنصح بمضخات الدهن والزفت المخصصة للسوائل اللزجة ودرجات الحرارة العالية.' },
];

export function PumpSelectorView({ db, onSendToEditor, onSendToQuotation, onNotify }: Props) {
  const [useCase, setUseCase] = useState<UseCase>('house');
  const [heightMeters, setHeightMeters] = useState<number>(15);
  const [flowLevel, setFlowLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [customerPhone, setCustomerPhone] = useState('');

  const activeCase = USE_CASES.find((u) => u.id === useCase) || USE_CASES[0];

  const recommendations = useMemo(() => {
    const matched = db.productLibrary.filter(
      (p) => p.category.includes(activeCase.categoryMatch) || p.nameAr.includes(activeCase.categoryMatch),
    );
    return matched.length > 0 ? matched : db.productLibrary.slice(0, 3);
  }, [activeCase.categoryMatch, db.productLibrary]);

  const summaryText = `هلا بيك يا غالي، بناءً على استخدامك (${activeCase.label}) بارتفاع تقريبي ${heightMeters} متر ومعدل ضخ ${
    flowLevel === 'low' ? 'منزلي خفيف' : flowLevel === 'medium' ? 'متوسط' : 'عالي/صناعي'
  }:
${activeCase.advice}

الترشيح الأول من شركة جنة الحارث: ${recommendations[0]?.nameAr || 'مضخة مناسبة'} (${recommendations[0]?.brand || 'أصلي'}).
✅ فحص وتشغيل مضمون قبل التسليم
🚚 توصيل مجاني داخل بغداد
📞 للتأكيد والمقاسات الدقيقة: ${db.settings.phone}`;

  const sendWhatsApp = () => {
    const clean = customerPhone.replace(/\D/g, '').replace(/^0/, '964') || db.settings.whatsapp;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener,noreferrer');
    onNotify('تم فتح واتساب بالتوصية الفنية الجاهزة!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
          <Compass className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-[var(--studio-text)]">مساعد اختيار المضخة المناسبة للزبون</h2>
          <p className="text-xs text-[var(--studio-muted)]">
            حدد حاجة الزبون — يرشحلك الخيار الأنسب من مكتبة منتجاتك مع توصية فنية جاهزة للواتساب وعرض السعر.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Inputs */}
        <div className="studio-panel rounded-2xl p-5 space-y-4 lg:col-span-5 h-fit">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[var(--studio-muted)]">نوع الاستخدام المطلوب</label>
            <div className="grid grid-cols-2 gap-2">
              {USE_CASES.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUseCase(u.id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold text-start transition ${
                    useCase === u.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-text)]'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-[var(--studio-muted)]">الارتفاع أو العمق التقريبي: <strong className="text-blue-400 font-mono-tech">{heightMeters} متر</strong></span>
            <input type="range" min={3} max={120} value={heightMeters} onChange={(e) => setHeightMeters(Number(e.target.value))} className="w-full accent-blue-500" />
          </label>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--studio-muted)]">شدة التدفق / الاستهلاك</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'low', label: 'خفيف' },
                { id: 'medium', label: 'متوسط' },
                { id: 'high', label: 'عالي / صناعي' },
              ].map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => setFlowLevel(fl.id as typeof flowLevel)}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    flowLevel === fl.id ? 'border-blue-500 bg-blue-600/20 text-blue-400' : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-text)]'
                  }`}
                >
                  {fl.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1 text-xs text-[var(--studio-muted)]">
            <span>رقم واتساب الزبون (اختياري)</span>
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} dir="ltr" placeholder="0770xxxxxxx" className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-2">
            <div className="text-xs font-black text-emerald-400">ملخص التوصية الجاهز للزبون</div>
            <p className="whitespace-pre-line text-[11.5px] leading-relaxed text-[var(--studio-text)]">{summaryText}</p>
            <button type="button" onClick={sendWhatsApp} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2 text-xs font-black text-white">
              <Send className="h-3.5 w-3.5" /> إرسال التوصية عبر واتساب
            </button>
          </div>
        </div>

        {/* Recommendations */}
        <div className="space-y-4 lg:col-span-7">
          <div className="text-sm font-black text-[var(--studio-text)]">المنتجات المرشحة من مكتبتك ({recommendations.length})</div>
          <div className="grid gap-4 sm:grid-cols-2">
            {recommendations.map((p) => {
              const logo = p.brandLogoUrl || findBrandLogoUrl(p.brand);
              return (
                <div key={p.id} className="studio-panel rounded-2xl overflow-hidden flex flex-col">
                  <div className="relative h-44 bg-white p-3 flex items-center justify-center">
                    <img src={p.imageUrl} alt={p.nameAr} className="max-h-full max-w-full object-contain" />
                    {logo && (
                      <div className="absolute top-2 end-2 rounded-lg border border-slate-200 bg-white px-1.5 py-1 shadow-xs">
                        <img src={logo} alt={p.brand} className="h-6 max-w-[60px] object-contain" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col">
                    <h3 className="text-sm font-black text-[var(--studio-text)]">{p.nameAr}</h3>
                    <div className="text-[11px] font-bold text-blue-400">{p.brand} · {p.category}</div>
                    <p className="text-[11px] text-[var(--studio-muted)] leading-relaxed">{p.specs}</p>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
                      <button type="button" onClick={() => onSendToQuotation(p)} className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2 text-[11px] font-bold text-white">
                        <FilePlus2 className="h-3.5 w-3.5" /> عرض سعر
                      </button>
                      <button type="button" onClick={() => onSendToEditor(p)} className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 py-2 text-[11px] font-bold text-white">
                        <Film className="h-3.5 w-3.5" /> للفيديو
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-[11px] text-amber-300">
            ملاحظة فنية: هذا المساعد يرشح الفئة المناسبة بشكل أولي؛ يرجى دائماً تأكيد القدرة (HP / kW) وحجم الأنابيب مع مهندس الورشة قبل التجهيز النهائي.
          </div>
        </div>
      </div>
    </div>
  );
}
