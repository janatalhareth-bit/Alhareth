import React from 'react';
import { Clock, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/format';
import type { BusinessDatabase, Language } from '../../types/business';

export const BranchesView: React.FC<{ db: BusinessDatabase; lang: Language }> = ({ db, lang }) => {
  const isAr = lang === 'ar';

  return (
    <div className="space-y-6 animate-view">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'فروع شركة جنة الحارث' : 'Jannah Al-Harith Branches'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr
            ? 'شبكة الفروع المعتمدة في بغداد والكرغولية مع خدمة التوصيل المجاني داخل بغداد'
            : 'Official branches in Baghdad & Al-Karkuliya with free delivery across Baghdad'}
        </p>
      </div>

      {/* Company Identity Highlight */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 flex flex-col md:flex-row md:items-center gap-6">
        <img
          src={db.settings.logoUrl}
          alt={db.settings.nameAr}
          className="w-20 h-20 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] object-contain bg-white p-1 shrink-0"
        />
        <div className="flex-1 space-y-1.5">
          <h2 className="font-display text-xl font-bold text-[#0B4F9E] dark:text-[#60A5FA]">
            {isAr ? db.settings.nameAr : db.settings.nameEn}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {isAr ? db.settings.activityAr : db.settings.activityEn}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F8A5F] dark:text-emerald-400">
              <Truck className="w-4 h-4" />
              {isAr ? 'توصيل مجاني داخل بغداد' : 'Free Delivery Inside Baghdad'}
            </span>
            <span className="font-num">{db.settings.phone}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`tel:${db.settings.phone}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2.5 text-sm font-semibold text-white font-num"
          >
            <Phone className="w-4 h-4" />
            <span>{db.settings.phone}</span>
          </a>
          <a
            href={buildWhatsAppUrl(db.settings.whatsapp, isAr ? 'مرحباً شركة جنة الحارث' : 'Hello Jannah Al-Harith')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Exact 3 Branch Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {db.branches.map((branch, idx) => {
          const itemCount = db.products.filter((p) => p.branchId === branch.id).length;
          return (
            <div
              key={branch.id}
              className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <p className="text-xs font-num text-[#0B4F9E] dark:text-[#60A5FA] font-semibold">
                  0{idx + 1}. {isAr ? 'فرع معتمد' : 'Official Branch'}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {isAr ? branch.nameAr : branch.nameEn}
                </h3>
                <div className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <MapPin className="w-4 h-4 text-[#0B4F9E] shrink-0 mt-0.5" />
                  <span>{isAr ? branch.addressAr : branch.addressEn}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? branch.hoursAr : branch.hoursEn}</span>
                </div>
                {branch.freeDeliveryBaghdad && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#0F8A5F] dark:text-emerald-400">
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'خدمة التوصيل المجاني داخل بغداد' : 'Free Baghdad Delivery'}</span>
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-[#DCE4EE] dark:border-[#23324D]">
                  {isAr ? branch.notesAr : branch.notesEn}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <p className="text-xs text-slate-500">
                  {isAr ? 'أصناف مرتبطة بالمخزون:' : 'Linked stock SKUs:'}{' '}
                  <strong className="font-num text-slate-900 dark:text-slate-100">{itemCount}</strong>
                </p>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${branch.phone}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] py-2 text-xs font-semibold font-num hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] text-[#0B4F9E] dark:text-[#60A5FA]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {branch.phone}
                  </a>
                  <a
                    href={buildWhatsAppUrl(branch.whatsapp, isAr ? `مرحباً ${branch.nameAr}` : `Hello ${branch.nameEn}`)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] py-2 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
