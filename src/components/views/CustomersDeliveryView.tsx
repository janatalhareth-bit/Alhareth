import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Trash2,
  FileText,
  Truck,
  ShieldCheck,
  Printer,
  Phone,
  MapPin,
  Building2,
} from 'lucide-react';
import type { CustomerRecord, StudioDatabase } from '../../types/studio';
import { STUDIO_ASSETS } from '../../data/studioDefaults';

interface Props {
  db: StudioDatabase;
  onAddCustomer: (c: CustomerRecord) => void;
  onDeleteCustomer: (id: string) => void;
  onCreateQuoteForCustomer: (c: CustomerRecord) => void;
  onNotify: (msg: string) => void;
}

type TabId = 'book' | 'delivery' | 'care';

export const CustomersDeliveryView: React.FC<Props> = ({
  db,
  onAddCustomer,
  onDeleteCustomer,
  onCreateQuoteForCustomer,
  onNotify,
}) => {
  const [tab, setTab] = useState<TabId>('book');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('بغداد - ');
  const [notes, setNotes] = useState('');

  // Delivery note state (no prices!)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(db.customers[0]?.id ?? '');
  const [deliveryNo, setDeliveryNo] = useState(`DN-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`);
  const [driverName, setDriverName] = useState('');
  const [deliveryLines, setDeliveryLines] = useState<{ item: string; qty: number; note: string }[]>([
    {
      item: db.productLibrary[0]?.nameAr || 'مضخة صناعية أصلية',
      qty: 1,
      note: 'مفحوصة وسليمة مع الملحقات',
    },
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.customers;
    return db.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.company ?? '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [db.customers, search]);

  const selectedCustomer = useMemo(
    () => db.customers.find((c) => c.id === selectedCustomerId) ?? db.customers[0],
    [db.customers, selectedCustomerId]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      onNotify('يرجى إدخال اسم الزبون ورقم الهاتف على الأقل.');
      return;
    }
    const c: CustomerRecord = {
      id: `cust-${Date.now()}`,
      name: name.trim(),
      company: company.trim() || undefined,
      phone: phone.trim(),
      address: address.trim() || 'بغداد',
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    onAddCustomer(c);
    setSelectedCustomerId(c.id);
    setName('');
    setCompany('');
    setPhone('');
    setAddress('بغداد - ');
    setNotes('');
    onNotify(`تمت إضافة الزبون «${c.name}» بنجاح!`);
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-1">
            <Users className="w-4 h-4" />
            <span>دفتر عملاء خفيف • بدون تعقيد محاسبي</span>
          </div>
          <h2 className="text-xl font-black text-white">
            سجل الزبائن • وصل تسليم بضاعة (بدون أسعار) • دليل العناية بالمضخة
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'book', label: `دفتر الزبائن (${db.customers.length})`, icon: Users },
              { id: 'delivery', label: 'وصل تسليم PDF', icon: Truck },
              { id: 'care', label: 'دليل العناية بالمضخة', icon: ShieldCheck },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                  tab === t.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: ADDRESS BOOK */}
      {tab === 'book' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form onSubmit={handleAdd} className="xl:col-span-4 studio-panel p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              إضافة زبون / مشروع جديد
            </h3>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="الاسم الكامل *"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="اسم الشركة أو المقاول (اختياري)"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="رقم الهاتف / واتساب *"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono-tech"
            />
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="العنوان داخل بغداد أو المحافظة"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات الطلبية أو الاهتمام..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              حفظ في دفتر الزبائن
            </button>
          </form>

          <div className="xl:col-span-8 studio-panel p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالاسم، الشركة، الرقم، أو المنطقة..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-white"
              />
            </div>

            {filtered.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-sm">لا يوجد زبائن مطابقون للبحث.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filtered.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{c.name}</div>
                        {c.company && (
                          <div className="text-[11px] text-blue-400 flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3" />
                            {c.company}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => onDeleteCustomer(c.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-emerald-400 font-mono-tech flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      {c.phone}
                    </div>
                    <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      {c.address}
                    </div>
                    {c.notes && <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-lg">{c.notes}</div>}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => onCreateQuoteForCustomer(c)}
                        className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        عرض سعر فوري
                      </button>
                      <button
                        onClick={() => {
                          setSelectedCustomerId(c.id);
                          setTab('delivery');
                        }}
                        className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        وصل تسليم
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DELIVERY NOTE PDF (NO PRICES) */}
      {tab === 'delivery' && (
        <div className="space-y-4">
          <div className="studio-panel p-4 space-y-3 no-print">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">اختر الزبون</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {db.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">رقم وصل التسليم</label>
                <input
                  value={deliveryNo}
                  onChange={(e) => setDeliveryNo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">اسم السائق / المندوب</label>
                <input
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="اختياري..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              {deliveryLines.map((ln, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    value={ln.item}
                    onChange={(e) => {
                      const next = [...deliveryLines];
                      next[idx] = { ...ln, item: e.target.value };
                      setDeliveryLines(next);
                    }}
                    placeholder="اسم المادة"
                    className="col-span-5 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={ln.qty}
                    onChange={(e) => {
                      const next = [...deliveryLines];
                      next[idx] = { ...ln, qty: Number(e.target.value) || 1 };
                      setDeliveryLines(next);
                    }}
                    className="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white text-center"
                  />
                  <input
                    value={ln.note}
                    onChange={(e) => {
                      const next = [...deliveryLines];
                      next[idx] = { ...ln, note: e.target.value };
                      setDeliveryLines(next);
                    }}
                    placeholder="ملاحظة الفحص"
                    className="col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    onClick={() => setDeliveryLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  setDeliveryLines((prev) => [
                    ...prev,
                    { item: '', qty: 1, note: 'مفحوصة وسليمة' },
                  ])
                }
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة مادة
              </button>
              <button
                onClick={() => window.print()}
                className="mr-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                طباعة / حفظ PDF (وصل تسليم بدون أسعار)
              </button>
            </div>
          </div>

          <div className="print-sheet bg-white text-slate-900 rounded-2xl p-8 max-w-[820px] mx-auto shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b-2 border-blue-900 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={db.settings.logoUrl || STUDIO_ASSETS.logoOfficial}
                  alt="Logo"
                  className="w-16 h-16 object-contain"
                />
                <div>
                  <h3 className="text-xl font-black text-blue-950">{db.settings.companyNameAr}</h3>
                  <p className="text-xs text-slate-600">{db.settings.activityAr}</p>
                </div>
              </div>
              <div className="text-left">
                <div className="px-3 py-1 bg-blue-950 text-white text-xs font-bold rounded-lg inline-block">
                  وصل تسليم بضاعة (بدون أسعار)
                </div>
                <div className="text-xs text-slate-600 mt-1 font-mono-tech">{deliveryNo}</div>
                <div className="text-xs text-slate-500">{new Date().toLocaleDateString('ar-IQ')}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 my-5 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <div><span className="font-bold">المستلم:</span> {selectedCustomer?.name || '—'}</div>
                <div className="mt-1"><span className="font-bold">الشركة:</span> {selectedCustomer?.company || '—'}</div>
              </div>
              <div>
                <div><span className="font-bold">الهاتف:</span> <span className="font-mono-tech">{selectedCustomer?.phone || '—'}</span></div>
                <div className="mt-1"><span className="font-bold">العنوان:</span> {selectedCustomer?.address || 'بغداد'}</div>
              </div>
            </div>

            <table className="w-full text-xs border-collapse my-4">
              <thead>
                <tr className="bg-blue-950 text-white">
                  <th className="p-2.5 text-right border border-blue-950 w-10">#</th>
                  <th className="p-2.5 text-right border border-blue-950">المادة / الموديل</th>
                  <th className="p-2.5 text-center border border-blue-950 w-20">العدد</th>
                  <th className="p-2.5 text-right border border-blue-950">حالة الفحص والملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {deliveryLines.map((ln, i) => (
                  <tr key={i} className="even:bg-slate-50">
                    <td className="p-2.5 border border-slate-300 font-bold">{i + 1}</td>
                    <td className="p-2.5 border border-slate-300 font-bold">{ln.item || '—'}</td>
                    <td className="p-2.5 border border-slate-300 text-center font-mono-tech">{ln.qty}</td>
                    <td className="p-2.5 border border-slate-300">{ln.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="grid grid-cols-3 gap-6 mt-10 pt-4 text-xs text-center">
              <div>
                <div className="border-t border-slate-400 pt-2 font-bold">توقيع المجهز (جنة الحارث)</div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 font-bold">السائق: {driverName || '................'}</div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 font-bold">توقيع المستلم بالاستلام التام</div>
              </div>
            </div>

            <div className="mt-8 pt-3 border-t border-slate-200 text-[10px] text-slate-500 flex flex-wrap justify-between gap-2">
              <span>{db.branches.map((b) => b.addressAr).join(' | ')}</span>
              <span className="font-mono-tech">هاتف: {db.settings.phone} • تطوير: {db.settings.developerName} {db.settings.developerHandle}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PUMP CARE GUIDE PDF */}
      {tab === 'care' && (
        <div className="space-y-4">
          <div className="studio-panel p-4 flex items-center justify-between no-print">
            <div className="text-xs text-slate-300">
              ورقة إرشادات احترافية تُرفق مع كل مضخة عند التسليم لتقليل الأعطال وتعزيز ثقة الزبون.
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              طباعة دليل العناية PDF
            </button>
          </div>

          <div className="print-sheet bg-white text-slate-900 rounded-2xl p-8 max-w-[820px] mx-auto shadow-xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b-2 border-emerald-700 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={db.settings.logoUrl || STUDIO_ASSETS.logoOfficial}
                  alt="Logo"
                  className="w-16 h-16 object-contain"
                />
                <div>
                  <h3 className="text-xl font-black text-blue-950">دليل العناية والتشغيل الآمن للمضخات</h3>
                  <p className="text-xs text-emerald-700 font-bold">{db.settings.companyNameAr} • {db.settings.companyNameEn}</p>
                </div>
              </div>
              <div className="text-left font-mono-tech font-black text-blue-950">{db.settings.phone}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
              {[
                {
                  t: '1. قبل أول تشغيل',
                  b: 'تأكد من امتلاء خط السحب بالماء (Priming) وعدم تشغيل المضخة وهي جافة نهائياً لحماية الـ Mechanical Seal.',
                },
                {
                  t: '2. الفولتية والحماية الكهربائية',
                  b: 'استخدم قاطع حماية مناسب مع منظم فولتية أو أوفرلود حراري لحماية الماطور من تذبذب الكهرباء.',
                },
                {
                  t: '3. الفلتر والصيانة الدورية',
                  b: 'افحص مصفاة السحب (Strainer) شهرياً ونظّفها من الرواسب والترسّبات للحفاظ على ضغط وتدفق مستمر.',
                },
                {
                  t: '4. مكان التثبيت والتهوية',
                  b: 'ضع المضخة على قاعدة ثابتة وبعيدة عن الغمر المباشر بالمياه مع ترك مسافة تهوية حول المروحة الخلفية.',
                },
                {
                  t: '5. أصوات أو اهتزازات غير طبيعية',
                  b: 'أوقف التشغيل فوراً إذا لاحظت ارتفاع حرارة غير طبيعي أو صوت احتكاك، وتواصل مع فريقنا الفني.',
                },
                {
                  t: '6. موسم الشتاء والتوقف الطويل',
                  b: 'عند إيقاف المضخة لفترة طويلة، يفضّل تدوير الشفت يدوياً كل أسبوعين لمنع التصاق البشارات.',
                },
              ].map((card) => (
                <div key={card.t} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-black text-blue-950 mb-1.5">{card.t}</div>
                  <p className="text-slate-700">{card.b}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <div className="font-black mb-1">فروعنا في بغداد (توصيل مجاني داخل بغداد):</div>
              <ul className="list-disc pr-5 space-y-1">
                {db.branches.map((b) => (
                  <li key={b.id}>{b.addressAr}</li>
                ))}
              </ul>
            </div>

            <div className="text-[10px] text-slate-400 text-center">
              صُمم بواسطة استوديو {db.settings.companyNameAr} — تطوير: {db.settings.developerName} {db.settings.developerHandle}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
