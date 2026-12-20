import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Database,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Package,
  Phone,
  Plus,
  Receipt,
  Sparkles,
  TrendingUp,
  Video,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PRODUCT_CATEGORIES } from '../../data/defaults';
import { buildWhatsAppUrl, formatDateShort, formatDualMoney, formatMoney } from '../../lib/format';
import type { BusinessDatabase, Currency, Language, NavSection } from '../../types/business';

interface DashboardViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  onNavigate: (section: NavSection, tab?: string) => void;
  onLoadSampleData: () => void;
}

const CHART_COLORS = ['#0B4F9E', '#0F8A5F', '#2563EB', '#10B981', '#64748B', '#D97706'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  lang,
  currency,
  onNavigate,
  onLoadSampleData,
}) => {
  const rate = db.settings.exchangeRate || 1500;
  const isAr = lang === 'ar';

  const metrics = useMemo(() => {
    const salesInvoices = db.invoices.filter((i) => i.type === 'sale');
    const purchaseInvoices = db.invoices.filter((i) => i.type === 'purchase');
    const totalSalesUsd = salesInvoices.reduce((s, i) => s + i.totalUsd, 0);
    const totalPurchasesUsd = purchaseInvoices.reduce((s, i) => s + i.totalUsd, 0);
    const totalExpensesUsd = db.expenses.reduce((s, e) => s + e.amountUsd, 0);

    // Estimate COGS from current product cost where matched
    const productMap = new Map(db.products.map((p) => [p.id, p]));
    let estimatedCogsUsd = 0;
    for (const inv of salesInvoices) {
      for (const item of inv.items) {
        const prod = item.productId ? productMap.get(item.productId) : undefined;
        estimatedCogsUsd += prod ? prod.costUsd * item.quantity : item.unitPriceUsd * item.quantity * 0.78;
      }
    }
    const netProfitUsd = totalSalesUsd - estimatedCogsUsd - totalExpensesUsd;
    const openReceivablesUsd = db.debts
      .filter((d) => d.direction === 'receivable' && d.status === 'open')
      .reduce((s, d) => s + Math.max(0, d.totalUsd - d.paidUsd), 0);
    const inventoryValueUsd = db.products.reduce((s, p) => s + p.costUsd * p.quantity, 0);
    const lowStock = db.products.filter((p) => p.quantity <= p.minStock);

    return {
      totalSalesUsd,
      totalPurchasesUsd,
      totalExpensesUsd,
      netProfitUsd,
      openReceivablesUsd,
      inventoryValueUsd,
      lowStock,
      salesCount: salesInvoices.length,
    };
  }, [db]);

  const financialChartData = useMemo(() => {
    const buckets = new Map<string, { label: string; sales: number; expenses: number }>();
    const factor = currency === 'IQD' ? rate : 1;

    for (const inv of db.invoices) {
      if (inv.type !== 'sale') continue;
      const key = inv.date.slice(0, 7) || 'other';
      const cur = buckets.get(key) ?? { label: key, sales: 0, expenses: 0 };
      cur.sales += Math.round(inv.totalUsd * factor);
      buckets.set(key, cur);
    }
    for (const ex of db.expenses) {
      const key = ex.date.slice(0, 7) || 'other';
      const cur = buckets.get(key) ?? { label: key, sales: 0, expenses: 0 };
      cur.expenses += Math.round(ex.amountUsd * factor);
      buckets.set(key, cur);
    }
    return Array.from(buckets.values()).sort((a, b) => a.label.localeCompare(b.label)).slice(-6);
  }, [db.invoices, db.expenses, currency, rate]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of db.products) {
      map.set(p.category, (map.get(p.category) ?? 0) + Math.max(1, p.quantity));
    }
    return Array.from(map.entries())
      .map(([cat, value]) => {
        const meta = PRODUCT_CATEGORIES.find((c) => c.id === cat);
        return { name: isAr ? meta?.nameAr || cat : meta?.nameEn || cat, value };
      })
      .slice(0, 6);
  }, [db.products, isAr]);

  const isEmpty = db.products.length === 0 && db.invoices.length === 0 && db.quotes.length === 0;
  const salesDual = formatDualMoney(metrics.totalSalesUsd, currency, rate);
  const profitDual = formatDualMoney(metrics.netProfitUsd, currency, rate);
  const debtDual = formatDualMoney(metrics.openReceivablesUsd, currency, rate);
  const invDual = formatDualMoney(metrics.inventoryValueUsd, currency, rate);

  return (
    <div className="space-y-6 animate-view">
      {/* Header row with quick actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            {isAr ? 'لوحة القيادة — شركة جنة الحارث' : 'Executive Dashboard — Jannah Al-Harith'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? `سعر الصرف المعتمد: 1 USD = ${rate.toLocaleString('en-US')} IQD · التخزين محلي على هذا الجهاز`
              : `Active Rate: 1 USD = ${rate.toLocaleString('en-US')} IQD · Local-first device storage`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('quotes')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{isAr ? 'عرض سعر جديد' : 'New Quote'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('erp', 'invoices')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-[#0F8A5F]" />
            <span>{isAr ? 'فاتورة' : 'Invoice'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('erp', 'products')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#0B4F9E]" />
            <span>{isAr ? 'إضافة منتج' : 'Add Product'}</span>
          </button>
        </div>
      </div>

      {/* Honest empty state banner with optional test dataset */}
      {isEmpty && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#0B4F9E] dark:text-[#60A5FA] font-display font-bold text-base">
              <Database className="w-5 h-5" />
              <span>
                {isAr ? 'قاعدة البيانات المحلية جاهزة للاستخدام الفعلي' : 'Local database is clean and ready for live data'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'تم تهيئة بيانات شركة جنة الحارث والفروع الثلاثة وتصنيفات الكتالوج الـ 11. ابدأ بإضافة منتجاتك الحقيقية، أو حمّل بيانات اختبار اختيارية لتجربة الفواتير والعروض والرسوم البيانية.'
                : 'Company details, 3 branches, and 11 catalog categories are preconfigured. Add real products or optionally load clearly labeled test data.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {isAr ? 'تحميل بيانات اختبار اختيارية' : 'Load Optional Test Data'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('erp', 'products')}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isAr ? 'إدخال يدوي' : 'Add Manually'}
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip — Full width, single elevation, tabular numerals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'إجمالي المبيعات' : 'Total Sales'}</span>
            <TrendingUp className="w-4 h-4 text-[#0B4F9E]" />
          </div>
          <p className="mt-2 font-num text-2xl font-semibold text-slate-900 dark:text-slate-100">{salesDual.main}</p>
          <p className="mt-1 font-num text-xs text-slate-500 dark:text-slate-400">
            {salesDual.secondary} · {metrics.salesCount} {isAr ? 'فاتورة' : 'invoices'}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'صافي الربح التقديري' : 'Estimated Net Profit'}</span>
            <Wallet className="w-4 h-4 text-[#0F8A5F]" />
          </div>
          <p
            className={`mt-2 font-num text-2xl font-semibold ${
              metrics.netProfitUsd >= 0 ? 'text-[#0F8A5F] dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {profitDual.main}
          </p>
          <p className="mt-1 font-num text-xs text-slate-500 dark:text-slate-400">
            {profitDual.secondary} · {isAr ? 'بعد المصروفات' : 'after expenses'}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'الديون والمستحقات لنا' : 'Open Receivables'}</span>
            <FileSpreadsheet className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 font-num text-2xl font-semibold text-slate-900 dark:text-slate-100">{debtDual.main}</p>
          <p className="mt-1 font-num text-xs text-slate-500 dark:text-slate-400">
            {debtDual.secondary} · {db.debts.filter((d) => d.status === 'open').length} {isAr ? 'سجل مفتوح' : 'open'}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isAr ? 'قيمة المخزون (بالتكلفة)' : 'Inventory Value (Cost)'}</span>
            <Package className="w-4 h-4 text-[#0B4F9E]" />
          </div>
          <p className="mt-2 font-num text-2xl font-semibold text-slate-900 dark:text-slate-100">{invDual.main}</p>
          <p className="mt-1 font-num text-xs text-slate-500 dark:text-slate-400">
            {invDual.secondary} · {db.products.length} {isAr ? 'صنف' : 'SKUs'}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {isAr ? 'المبيعات مقابل المصروفات الشهرية' : 'Monthly Sales vs Expenses'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currency === 'IQD' ? 'بالدينار العراقي (IQD)' : 'بالدولار الأمريكي (USD)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('erp', 'reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4F9E] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>{isAr ? 'التقارير' : 'Reports'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 min-h-[250px]" dir="ltr">
            {financialChartData.length === 0 ? (
              <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                <p>{isAr ? 'لا توجد حركات مبيعات أو مصروفات مسجلة بعد.' : 'No sales or expense records yet.'}</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={financialChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(val) => `${Number(val).toLocaleString('en-US')} ${currency === 'IQD' ? 'د.ع' : '$'}`}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="sales" name={isAr ? 'المبيعات' : 'Sales'} fill="#0B4F9E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name={isAr ? 'المصروفات' : 'Expenses'} fill="#0F8A5F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 flex flex-col">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            {isAr ? 'توزيع كميات المخزون' : 'Stock by Category'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            {isAr ? 'حسب أقسام كتالوج جنة الحارث' : 'By Jannah Al-Harith catalog sections'}
          </p>
          <div className="flex-1 min-h-[220px]" dir="ltr">
            {categoryChartData.length === 0 ? (
              <div className="h-full min-h-[220px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                {isAr ? 'أضف منتجات لعرض التوزيع.' : 'Add products to view breakdown.'}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {categoryChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {categoryChartData.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
              {categoryChartData.map((c, idx) => (
                <div key={c.name} className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                  <span className="truncate">{c.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Split: Low stock + AI & Media Shortcuts + Recent Activity + Company Contact */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Low stock alerts */}
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>{isAr ? 'تنبيهات المخزون المنخفض' : 'Low Stock Alerts'}</span>
            </h2>
            <span className="font-num text-xs text-slate-500">{metrics.lowStock.length}</span>
          </div>
          {metrics.lowStock.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              {isAr ? 'لا توجد أصناف تحت الحد الأدنى حالياً.' : 'No items below minimum stock threshold.'}
            </p>
          ) : (
            <div className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
              {metrics.lowStock.slice(0, 5).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? p.nameAr : p.nameEn || p.nameAr}
                    </p>
                    <p className="text-xs text-slate-500 font-num">
                      {formatMoney(p.priceUsd, currency, rate)}
                    </p>
                  </div>
                  <span className="font-num text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                    {p.quantity} / {p.minStock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI & Studios quick launchers */}
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
              {isAr ? 'استوديوهات التسويق والذكاء' : 'AI & Marketing Studios'}
            </h2>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('ai-hub')}
                className="w-full flex items-center justify-between rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0B4F9E]" />
                  {isAr ? 'مركز الذكاء الاصطناعي AI HUB' : 'AI HUB & Assistant'}
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('video-studio')}
                className="w-full flex items-center justify-between rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-[#E8F6F0] dark:hover:bg-[#0C2E26] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#0F8A5F]" />
                  {isAr ? 'استوديو الفيديو الإعلاني + صوت عراقي' : 'Video Studio + Iraqi TTS'}
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('branches')}
                className="w-full flex items-center justify-between rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  {isAr ? `الفروع (${db.branches.length}) · توصيل مجاني ببغداد` : `${db.branches.length} Branches · Free Baghdad Delivery`}
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#DCE4EE] dark:border-[#23324D] flex items-center gap-2">
            <a
              href={`tel:${db.settings.phone}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] py-2 text-xs font-semibold text-white transition-colors font-num"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{db.settings.phone}</span>
            </a>
            <a
              href={buildWhatsAppUrl(db.settings.whatsapp, isAr ? 'مرحباً شركة جنة الحارث' : 'Hello Jannah Al-Harith Company')}
              target="_blank"
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] py-2 text-xs font-semibold text-white transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Recent activity */}
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
            {isAr ? 'آخر العمليات' : 'Recent Activity'}
          </h2>
          <div className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
            {db.activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{log.action}</span>
                  <span className="text-slate-400 shrink-0">{formatDateShort(log.timestamp, lang)}</span>
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-400 line-clamp-1">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
