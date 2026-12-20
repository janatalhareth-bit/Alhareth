import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BRAND_ASSETS, PRODUCT_CATEGORIES } from '../../data/defaults';
import { exportFinancialReportToExcel, exportProductsToExcel } from '../../lib/excel';
import { buildWhatsAppUrl, formatDateShort, formatMoney, uid } from '../../lib/format';
import type {
  BusinessDatabase,
  Currency,
  Customer,
  DebtRecord,
  Expense,
  Invoice,
  Language,
  LineItem,
  Product,
  ProductCategory,
} from '../../types/business';
import { ImageWithFallback } from '../ImageWithFallback';
import { Modal } from '../Modal';

interface ErpViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  initialTab?: string;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

type ErpTab = 'products' | 'invoices' | 'customers' | 'expenses' | 'debts' | 'reports';

export const ErpView: React.FC<ErpViewProps> = ({
  db,
  lang,
  currency,
  initialTab,
  onUpdateDb,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [tab, setTab] = useState<ErpTab>(
    (['products', 'invoices', 'customers', 'expenses', 'debts', 'reports'].includes(initialTab || '')
      ? initialTab
      : 'products') as ErpTab
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'monthly' | 'yearly'>('monthly');

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pForm, setPForm] = useState({
    sku: '',
    nameAr: '',
    nameEn: '',
    category: 'submersible_pumps' as ProductCategory,
    specsAr: '',
    specsEn: '',
    manufacturer: '',
    originCountry: '',
    imageUrl: BRAND_ASSETS.submersible as string,
    costUsd: 0,
    priceUsd: 0,
    quantity: 1,
    minStock: 2,
    unit: 'قطعة',
    branchId: db.branches[0]?.id ?? '',
  });

  // Invoice modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invType, setInvType] = useState<'sale' | 'purchase'>('sale');
  const [invPartyName, setInvPartyName] = useState('');
  const [invPartyPhone, setInvPartyPhone] = useState('');
  const [invBranchId, setInvBranchId] = useState(db.branches[0]?.id ?? '');
  const [invItems, setInvItems] = useState<LineItem[]>([]);
  const [invDiscountUsd, setInvDiscountUsd] = useState(0);
  const [invTransportUsd, setInvTransportUsd] = useState(0);
  const [invPaidUsd, setInvPaidUsd] = useState(0);
  const [invNotes, setInvNotes] = useState('');
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);

  // Customer modal
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [cForm, setCForm] = useState({ name: '', company: '', phone: '', city: 'بغداد', address: '', balanceUsd: 0, notes: '' });

  // Expense modal
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [eForm, setEForm] = useState({ date: new Date().toISOString().slice(0, 10), category: 'تشغيل ومخازن', description: '', amountUsd: 0, branchId: db.branches[0]?.id ?? '' });

  // Debt modal
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [dForm, setDForm] = useState({ direction: 'receivable' as 'receivable' | 'payable', partyName: '', partyPhone: '', totalUsd: 0, paidUsd: 0, dueDate: new Date().toISOString().slice(0, 10), notes: '' });

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        p.originCountry.toLowerCase().includes(q)
      );
    });
  }, [db.products, search, categoryFilter]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.invoices;
    return db.invoices.filter(
      (i) => i.invoiceNumber.toLowerCase().includes(q) || i.partyName.toLowerCase().includes(q)
    );
  }, [db.invoices, search]);

  const openNewProduct = () => {
    setEditingProduct(null);
    setPForm({
      sku: `JH-${Math.floor(1000 + Math.random() * 9000)}`,
      nameAr: '',
      nameEn: '',
      category: 'submersible_pumps',
      specsAr: '',
      specsEn: '',
      manufacturer: '',
      originCountry: '',
      imageUrl: BRAND_ASSETS.submersible,
      costUsd: 0,
      priceUsd: 0,
      quantity: 1,
      minStock: 2,
      unit: 'قطعة',
      branchId: db.branches[0]?.id ?? '',
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPForm({
      sku: p.sku,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      category: p.category,
      specsAr: p.specsAr,
      specsEn: p.specsEn,
      manufacturer: p.manufacturer,
      originCountry: p.originCountry,
      imageUrl: p.imageUrl,
      costUsd: p.costUsd,
      priceUsd: p.priceUsd,
      quantity: p.quantity,
      minStock: p.minStock,
      unit: p.unit,
      branchId: p.branchId,
    });
    setProductModalOpen(true);
  };

  const saveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pForm.nameAr.trim()) {
      onToast('error', isAr ? 'يرجى إدخال اسم المنتج بالعربية.' : 'Please enter product name.');
      return;
    }
    const now = new Date().toISOString();
    if (editingProduct) {
      onUpdateDb(
        (prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === editingProduct.id ? { ...p, ...pForm, updatedAt: now } : p)),
        }),
        { action: 'تعديل منتج', entityType: 'product', details: pForm.nameAr }
      );
      onToast('success', isAr ? 'تم تحديث المنتج بنجاح.' : 'Product updated.');
    } else {
      const created: Product = { id: uid('prod'), ...pForm, createdAt: now, updatedAt: now };
      onUpdateDb(
        (prev) => ({ ...prev, products: [created, ...prev.products] }),
        { action: 'إضافة منتج', entityType: 'product', details: pForm.nameAr }
      );
      onToast('success', isAr ? 'تمت إضافة المنتج إلى المخزون.' : 'Product added to inventory.');
    }
    setProductModalOpen(false);
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPForm((f) => ({ ...f, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const deleteProduct = (p: Product) => {
    onUpdateDb(
      (prev) => ({ ...prev, products: prev.products.filter((x) => x.id !== p.id) }),
      { action: 'حذف منتج', entityType: 'product', details: p.nameAr }
    );
    onToast('info', isAr ? 'تم حذف المنتج.' : 'Product removed.');
  };

  const saveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invPartyName.trim() || invItems.length === 0) {
      onToast('error', isAr ? 'أدخل اسم الطرف وأضف بنداً واحداً على الأقل.' : 'Enter party name and at least one item.');
      return;
    }
    const sub = invItems.reduce((s, i) => s + i.quantity * i.unitPriceUsd, 0);
    const totalUsd = Math.max(0, sub - invDiscountUsd + invTransportUsd);
    const paidUsd = Math.max(0, Math.min(totalUsd, invPaidUsd));
    const paymentStatus: Invoice['paymentStatus'] =
      paidUsd >= totalUsd ? 'paid' : paidUsd > 0 ? 'partial' : 'unpaid';
    const invNumber = `${invType === 'sale' ? 'INV' : 'PUR'}-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(4, '0')}`;
    const today = new Date().toISOString().slice(0, 10);

    const newInv: Invoice = {
      id: uid('inv'),
      invoiceNumber: invNumber,
      type: invType,
      date: today,
      partyName: invPartyName.trim(),
      partyPhone: invPartyPhone.trim(),
      branchId: invBranchId,
      currency,
      exchangeRate: rate,
      items: invItems,
      discountUsd: invDiscountUsd,
      transportFeeUsd: invTransportUsd,
      totalUsd,
      paidUsd,
      paymentStatus,
      notes: invNotes.trim(),
      createdAt: new Date().toISOString(),
    };

    onUpdateDb(
      (prev) => {
        const updatedProducts = prev.products.map((p) => {
          const hit = invItems.find((item) => item.productId === p.id);
          if (!hit) return p;
          const nextQty = invType === 'sale' ? Math.max(0, p.quantity - hit.quantity) : p.quantity + hit.quantity;
          return { ...p, quantity: nextQty, updatedAt: new Date().toISOString() };
        });

        const nextDebts =
          paidUsd < totalUsd
            ? [
                {
                  id: uid('debt'),
                  direction: invType === 'sale' ? ('receivable' as const) : ('payable' as const),
                  partyName: invPartyName.trim(),
                  partyPhone: invPartyPhone.trim(),
                  totalUsd,
                  paidUsd,
                  dueDate: today,
                  referenceNumber: invNumber,
                  notes: invNotes || (invType === 'sale' ? 'متبقي من فاتورة بيع' : 'متبقي من فاتورة شراء'),
                  status: 'open' as const,
                  createdAt: new Date().toISOString(),
                },
                ...prev.debts,
              ]
            : prev.debts;

        return {
          ...prev,
          products: updatedProducts,
          invoices: [newInv, ...prev.invoices],
          debts: nextDebts,
        };
      },
      {
        action: invType === 'sale' ? 'فاتورة بيع جديدة' : 'فاتورة شراء جديدة',
        entityType: 'invoice',
        details: `${invNumber} — ${invPartyName} — ${formatMoney(totalUsd, currency, rate)}`,
      }
    );

    setInvoiceModalOpen(false);
    setInvItems([]);
    setInvPartyName('');
    setInvPartyPhone('');
    setInvDiscountUsd(0);
    setInvTransportUsd(0);
    setInvPaidUsd(0);
    setInvNotes('');
    onToast('success', isAr ? `تم حفظ الفاتورة ${invNumber} وتحديث المخزون.` : `Invoice ${invNumber} saved & stock updated.`);
  };

  const reportSummary = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const yearPrefix = today.slice(0, 4);
    const inPeriod = (dateStr: string) => {
      if (reportPeriod === 'daily') return dateStr === today;
      if (reportPeriod === 'monthly') return dateStr.startsWith(monthPrefix);
      return dateStr.startsWith(yearPrefix);
    };
    const sales = db.invoices.filter((i) => i.type === 'sale' && inPeriod(i.date)).reduce((s, i) => s + i.totalUsd, 0);
    const purchases = db.invoices.filter((i) => i.type === 'purchase' && inPeriod(i.date)).reduce((s, i) => s + i.totalUsd, 0);
    const expenses = db.expenses.filter((e) => inPeriod(e.date)).reduce((s, e) => s + e.amountUsd, 0);
    return { sales, purchases, expenses, gross: sales - purchases - expenses };
  }, [db.invoices, db.expenses, reportPeriod]);

  const tabs: { id: ErpTab; labelAr: string; labelEn: string }[] = [
    { id: 'products', labelAr: 'المنتجات والمخزون', labelEn: 'Products & Stock' },
    { id: 'invoices', labelAr: 'الفواتير', labelEn: 'Invoices' },
    { id: 'customers', labelAr: 'الزبائن', labelEn: 'Customers' },
    { id: 'expenses', labelAr: 'المصروفات', labelEn: 'Expenses' },
    { id: 'debts', labelAr: 'الديون والمستحقات', labelEn: 'Debts' },
    { id: 'reports', labelAr: 'التقارير والسجل', labelEn: 'Reports & Log' },
  ];

  const invSubtotal = invItems.reduce((s, i) => s + i.quantity * i.unitPriceUsd, 0);
  const invTotal = Math.max(0, invSubtotal - invDiscountUsd + invTransportUsd);

  return (
    <div className="space-y-5 animate-view">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'إدارة الشركة والمبيعات (ERP)' : 'Company & Sales Management (ERP)'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isAr ? 'المنتجات · المخزون · المبيعات · المشتريات · الزبائن · الديون · التقارير' : 'Products · Stock · Sales · Purchases · Customers · Debts · Reports'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {tab === 'products' && (
            <>
              <button
                type="button"
                onClick={() => exportProductsToExcel(db.products, rate)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#0F8A5F]" />
                <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
              </button>
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة منتج' : 'Add Product'}</span>
              </button>
            </>
          )}
          {tab === 'invoices' && (
            <button
              type="button"
              onClick={() => {
                setInvItems([]);
                setInvType('sale');
                setInvoiceModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إنشاء فاتورة' : 'New Invoice'}</span>
            </button>
          )}
          {tab === 'customers' && (
            <button
              type="button"
              onClick={() => setCustomerModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة زبون' : 'Add Customer'}</span>
            </button>
          )}
          {tab === 'expenses' && (
            <button
              type="button"
              onClick={() => setExpenseModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'تسجيل مصروف' : 'Add Expense'}</span>
            </button>
          )}
          {tab === 'debts' && (
            <button
              type="button"
              onClick={() => setDebtModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'إضافة دين / مستحق' : 'Add Debt'}</span>
            </button>
          )}
          {tab === 'reports' && (
            <>
              <button
                type="button"
                onClick={() => exportFinancialReportToExcel(db.invoices, db.expenses, db.quotes, rate)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>{isAr ? 'تقرير Excel' : 'Excel Report'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>{isAr ? 'طباعة PDF' : 'Print PDF'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Segmented tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#EDF2F8] dark:bg-[#18253D] p-1 no-print">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-[#111B2E] text-[#0B4F9E] dark:text-[#60A5FA] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isAr ? t.labelAr : t.labelEn}
          </button>
        ))}
      </div>

      {/* Search bar for products/invoices */}
      {(tab === 'products' || tab === 'invoices') && (
        <div className="flex flex-col sm:flex-row gap-3 no-print">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم، الرمز، الشركة المصنعة أو الزبون...' : 'Search by name, SKU, manufacturer or party...'}
              className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] ps-9 pe-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          {tab === 'products' && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">{isAr ? 'جميع الأقسام (11)' : 'All Categories (11)'}</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === 'products' && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
          {filteredProducts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {isAr ? 'لا توجد منتجات مطابقة. أضف أول منتج إلى المخزون.' : 'No products found. Add your first item.'}
              </p>
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isAr ? 'إضافة منتج' : 'Add Product'}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'المنتج' : 'Product'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'المنشأ / المصنع' : 'Origin / Brand'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'سعر الشراء' : 'Cost'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'سعر البيع' : 'Price'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'الكمية' : 'Stock'}</th>
                    <th className="py-3 px-4 text-end font-semibold">{isAr ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                  {filteredProducts.map((p) => {
                    const cat = PRODUCT_CATEGORIES.find((c) => c.id === p.category);
                    const isLow = p.quantity <= p.minStock;
                    return (
                      <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#18253D]/50 transition-colors">
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#DCE4EE] dark:border-[#23324D] shrink-0">
                              <ImageWithFallback src={p.imageUrl} alt={p.nameAr} fallbackText={p.sku} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {isAr ? p.nameAr : p.nameEn || p.nameAr}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                <span className="font-num">{p.sku}</span> · {isAr ? cat?.nameAr : cat?.nameEn}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                          <div>{p.manufacturer || '—'}</div>
                          <div className="text-slate-400">{p.originCountry || '—'}</div>
                        </td>
                        <td className="py-2.5 px-3 text-end font-num text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatMoney(p.costUsd, currency, rate)}
                        </td>
                        <td className="py-2.5 px-3 text-end font-num text-xs font-semibold text-[#0B4F9E] dark:text-[#60A5FA] whitespace-nowrap">
                          {formatMoney(p.priceUsd, currency, rate)}
                        </td>
                        <td className="py-2.5 px-3 text-end whitespace-nowrap">
                          <span className={`font-num text-xs font-semibold inline-flex items-center gap-1 ${isLow ? 'text-amber-600 dark:text-amber-400' : 'text-[#0F8A5F] dark:text-emerald-400'}`}>
                            {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                            {p.quantity} {p.unit}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-end whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              className="p-1.5 rounded-md hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] text-slate-600 dark:text-slate-300 cursor-pointer"
                              aria-label="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p)}
                              className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 cursor-pointer"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: INVOICES */}
      {tab === 'invoices' && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
          {filteredInvoices.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {isAr ? 'لا توجد فواتير مسجلة بعد.' : 'No invoices recorded yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الرقم' : 'Number'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الطرف' : 'Party'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'المدفوع' : 'Paid'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-4 text-end font-semibold">{isAr ? 'طباعة' : 'Print'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#18253D]/50">
                      <td className="py-2.5 px-4 font-num text-xs font-semibold text-slate-900 dark:text-slate-100">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-3 text-xs">{inv.type === 'sale' ? (isAr ? 'مبيعات' : 'Sale') : (isAr ? 'مشتريات' : 'Purchase')}</td>
                      <td className="py-2.5 px-3 text-xs font-medium">{inv.partyName}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-500">{formatDateShort(inv.date, lang)}</td>
                      <td className="py-2.5 px-3 text-end font-num text-xs font-semibold">{formatMoney(inv.totalUsd, currency, rate)}</td>
                      <td className="py-2.5 px-3 text-end font-num text-xs text-[#0F8A5F] dark:text-emerald-400">{formatMoney(inv.paidUsd, currency, rate)}</td>
                      <td className="py-2.5 px-3 text-xs">
                        {inv.paymentStatus === 'paid'
                          ? isAr ? 'مدفوعة' : 'Paid'
                          : inv.paymentStatus === 'partial'
                            ? isAr ? 'جزئية' : 'Partial'
                            : isAr ? 'آجلة' : 'Unpaid'}
                      </td>
                      <td className="py-2.5 px-4 text-end">
                        <button
                          type="button"
                          onClick={() => {
                            setPrintInvoice(inv);
                            setTimeout(() => window.print(), 120);
                          }}
                          className="p-1.5 rounded-md hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] text-[#0B4F9E] cursor-pointer"
                          aria-label="Print invoice"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
          {db.customers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">{isAr ? 'لا يوجد زبائن مسجلون بعد.' : 'No customers yet.'}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'الزبون' : 'Customer'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'المدينة / العنوان' : 'City / Address'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الهاتف' : 'Phone'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'الرصيد' : 'Balance'}</th>
                    <th className="py-3 px-4 text-end font-semibold">{isAr ? 'تواصل' : 'Contact'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                  {db.customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{c.name}</div>
                        <div className="text-xs text-slate-500">{c.company || '—'}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">{c.city} · {c.address || '—'}</td>
                      <td className="py-2.5 px-3 font-num text-xs">{c.phone}</td>
                      <td className="py-2.5 px-3 text-end font-num text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {formatMoney(c.balanceUsd, currency, rate)}
                      </td>
                      <td className="py-2.5 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a href={`tel:${c.phone}`} className="p-1.5 rounded-md hover:bg-[#EBF3FC] text-[#0B4F9E]" aria-label="Call"><Phone className="w-4 h-4" /></a>
                          <a href={buildWhatsAppUrl(c.phone, isAr ? `مرحباً ${c.name}، معكم شركة جنة الحارث` : `Hello ${c.name}`)} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-[#E8F6F0] text-[#0F8A5F]" aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>
                          <button
                            type="button"
                            onClick={() => onUpdateDb((prev) => ({ ...prev, customers: prev.customers.filter((x) => x.id !== c.id) }), { action: 'حذف زبون', entityType: 'customer', details: c.name })}
                            className="p-1.5 rounded-md hover:bg-red-50 text-red-600 cursor-pointer"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: EXPENSES */}
      {tab === 'expenses' && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
          {db.expenses.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">{isAr ? 'لا توجد مصروفات مسجلة.' : 'No expenses recorded.'}</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-3 px-3 text-start font-semibold">{isAr ? 'التصنيف' : 'Category'}</th>
                  <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الوصف' : 'Description'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'حذف' : 'Delete'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                {db.expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2.5 px-4 text-xs text-slate-500">{formatDateShort(ex.date, lang)}</td>
                    <td className="py-2.5 px-3 text-xs font-medium">{ex.category}</td>
                    <td className="py-2.5 px-3 text-xs">{ex.description}</td>
                    <td className="py-2.5 px-4 text-end font-num text-xs font-semibold text-red-600 dark:text-red-400">
                      {formatMoney(ex.amountUsd, currency, rate)}
                    </td>
                    <td className="py-2.5 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => onUpdateDb((prev) => ({ ...prev, expenses: prev.expenses.filter((x) => x.id !== ex.id) }), { action: 'حذف مصروف', entityType: 'expense', details: ex.description })}
                        className="p-1.5 rounded-md hover:bg-red-50 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB: DEBTS */}
      {tab === 'debts' && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
          {db.debts.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">{isAr ? 'لا توجد ديون أو مستحقات مسجلة.' : 'No debts recorded.'}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                  <tr>
                    <th className="py-3 px-4 text-start font-semibold">{isAr ? 'النوع' : 'Direction'}</th>
                    <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الطرف' : 'Party'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Total'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'المدفوع' : 'Paid'}</th>
                    <th className="py-3 px-3 text-end font-semibold">{isAr ? 'المتبقي' : 'Remaining'}</th>
                    <th className="py-3 px-4 text-end font-semibold">{isAr ? 'إجراء' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                  {db.debts.map((d) => {
                    const rem = Math.max(0, d.totalUsd - d.paidUsd);
                    return (
                      <tr key={d.id}>
                        <td className="py-2.5 px-4 text-xs font-medium">
                          {d.direction === 'receivable' ? (isAr ? 'لنا (ذمم مدينة)' : 'Receivable') : (isAr ? 'علينا (ذمم دائنة)' : 'Payable')}
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{d.partyName}</div>
                          <div className="text-slate-400">{d.referenceNumber || d.notes || '—'}</div>
                        </td>
                        <td className="py-2.5 px-3 text-end font-num text-xs">{formatMoney(d.totalUsd, currency, rate)}</td>
                        <td className="py-2.5 px-3 text-end font-num text-xs text-[#0F8A5F]">{formatMoney(d.paidUsd, currency, rate)}</td>
                        <td className="py-2.5 px-3 text-end font-num text-xs font-semibold text-red-600 dark:text-red-400">{formatMoney(rem, currency, rate)}</td>
                        <td className="py-2.5 px-4 text-end whitespace-nowrap">
                          {d.status === 'open' ? (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateDb(
                                  (prev) => ({
                                    ...prev,
                                    debts: prev.debts.map((x) => (x.id === d.id ? { ...x, paidUsd: x.totalUsd, status: 'settled' } : x)),
                                  }),
                                  { action: 'تسديد دين بالكامل', entityType: 'debt', details: `${d.partyName} — ${formatMoney(rem, currency, rate)}` }
                                );
                                onToast('success', isAr ? 'تم تسديد السجل بالكامل.' : 'Debt marked settled.');
                              }}
                              className="rounded-md bg-[#0F8A5F] hover:bg-[#0C704D] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                            >
                              {isAr ? 'تسديد كامل' : 'Settle'}
                            </button>
                          ) : (
                            <span className="text-xs text-[#0F8A5F] font-medium">{isAr ? 'مُسدّد' : 'Settled'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: REPORTS & LOG */}
      {tab === 'reports' && (
        <div className="space-y-5 print-container">
          <div className="flex items-center gap-2 no-print">
            {(['daily', 'monthly', 'yearly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReportPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  reportPeriod === p
                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                    : 'bg-white dark:bg-[#111B2E] border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300'
                }`}
              >
                {p === 'daily' ? (isAr ? 'يومي' : 'Daily') : p === 'monthly' ? (isAr ? 'شهري' : 'Monthly') : (isAr ? 'سنوي' : 'Yearly')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: isAr ? 'المبيعات' : 'Sales', val: reportSummary.sales, color: 'text-[#0B4F9E] dark:text-[#60A5FA]' },
              { label: isAr ? 'المشتريات' : 'Purchases', val: reportSummary.purchases, color: 'text-slate-900 dark:text-slate-100' },
              { label: isAr ? 'المصروفات' : 'Expenses', val: reportSummary.expenses, color: 'text-red-600 dark:text-red-400' },
              { label: isAr ? 'الصافي' : 'Net', val: reportSummary.gross, color: reportSummary.gross >= 0 ? 'text-[#0F8A5F] dark:text-emerald-400' : 'text-red-600' },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-4">
                <p className="text-xs text-slate-500">{card.label}</p>
                <p className={`mt-1.5 font-num text-xl font-bold ${card.color}`}>{formatMoney(card.val, currency, rate)}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
              {isAr ? 'سجل العمليات الكامل' : 'Full Activity Audit Log'}
            </h3>
            <div className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
              {db.activityLogs.slice(0, 40).map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{log.action}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-600 dark:text-slate-400">{log.details}</span>
                  </div>
                  <span className="font-num text-slate-400 shrink-0">{formatDateShort(log.timestamp, lang)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Template (visible only on print when printInvoice is set) */}
      {printInvoice && (
        <div className="hidden print:block print-container p-6 text-slate-900 bg-white">
          <div className="flex items-start justify-between border-b-2 border-[#0B4F9E] pb-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[#0B4F9E]">{db.settings.nameAr}</h2>
              <p className="text-xs text-slate-600">{db.settings.activityAr}</p>
              <p className="text-xs font-num mt-1">Tel / WhatsApp: {db.settings.phone}</p>
            </div>
            <img src={db.settings.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
          </div>
          <div className="flex justify-between text-sm mb-4">
            <div>
              <p><strong>{isAr ? 'الطرف' : 'Party'}:</strong> {printInvoice.partyName}</p>
              <p><strong>{isAr ? 'الهاتف' : 'Phone'}:</strong> {printInvoice.partyPhone || '—'}</p>
            </div>
            <div className="text-end font-num">
              <p><strong>{printInvoice.invoiceNumber}</strong></p>
              <p>{printInvoice.date}</p>
            </div>
          </div>
          <table className="w-full text-xs border-collapse border border-slate-300 mb-4">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-2 text-start">Item / الصنف</th>
                <th className="border border-slate-300 p-2 text-center">Qty / الكمية</th>
                <th className="border border-slate-300 p-2 text-end">Price / السعر</th>
                <th className="border border-slate-300 p-2 text-end">Total / الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {printInvoice.items.map((it) => (
                <tr key={it.id}>
                  <td className="border border-slate-300 p-2">{it.nameAr} {it.nameEn ? `/ ${it.nameEn}` : ''}</td>
                  <td className="border border-slate-300 p-2 text-center font-num">{it.quantity}</td>
                  <td className="border border-slate-300 p-2 text-end font-num">{formatMoney(it.unitPriceUsd, printInvoice.currency, printInvoice.exchangeRate)}</td>
                  <td className="border border-slate-300 p-2 text-end font-num">{formatMoney(it.quantity * it.unitPriceUsd, printInvoice.currency, printInvoice.exchangeRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end font-num text-sm">
            <div className="w-64 space-y-1">
              <div className="flex justify-between"><span>Total:</span><strong>{formatMoney(printInvoice.totalUsd, printInvoice.currency, printInvoice.exchangeRate)}</strong></div>
              <div className="flex justify-between"><span>Paid:</span><span>{formatMoney(printInvoice.paidUsd, printInvoice.currency, printInvoice.exchangeRate)}</span></div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT MODAL */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? (isAr ? 'تعديل المنتج' : 'Edit Product') : (isAr ? 'إضافة منتج جديد' : 'Add New Product')}
        size="xl"
      >
        <form onSubmit={saveProduct} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم المنتج (عربي) *' : 'Product Name (AR) *'}</label>
              <input required value={pForm.nameAr} onChange={(e) => setPForm({ ...pForm, nameAr: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم المنتج (إنجليزي)' : 'Product Name (EN)'}</label>
              <input value={pForm.nameEn} onChange={(e) => setPForm({ ...pForm, nameEn: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'التصنيف' : 'Category'}</label>
              <select value={pForm.category} onChange={(e) => setPForm({ ...pForm, category: e.target.value as ProductCategory })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
                {PRODUCT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{isAr ? c.nameAr : c.nameEn}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">SKU</label>
              <input value={pForm.sku} onChange={(e) => setPForm({ ...pForm, sku: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'الشركة المصنعة' : 'Manufacturer'}</label>
              <input value={pForm.manufacturer} onChange={(e) => setPForm({ ...pForm, manufacturer: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'بلد المنشأ' : 'Country of Origin'}</label>
              <input value={pForm.originCountry} onChange={(e) => setPForm({ ...pForm, originCountry: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" placeholder={isAr ? 'إيران / تركيا / الصين' : 'Iran / Turkey / China'} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'سعر الشراء (USD)' : 'Cost (USD)'}</label>
              <input type="number" step="0.01" value={pForm.costUsd} onChange={(e) => setPForm({ ...pForm, costUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'سعر البيع (USD)' : 'Sale Price (USD)'}</label>
              <input type="number" step="0.01" value={pForm.priceUsd} onChange={(e) => setPForm({ ...pForm, priceUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
              <p className="mt-0.5 text-[11px] font-num text-slate-500">≈ {formatMoney(pForm.priceUsd, 'IQD', rate)}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'الكمية بالمخزون' : 'Quantity'}</label>
              <input type="number" value={pForm.quantity} onChange={(e) => setPForm({ ...pForm, quantity: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'حد التنبيه الأدنى' : 'Min Stock Alert'}</label>
              <input type="number" value={pForm.minStock} onChange={(e) => setPForm({ ...pForm, minStock: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'المواصفات الفنية (عربي)' : 'Technical Specs (AR)'}</label>
              <textarea rows={2} value={pForm.specsAr} onChange={(e) => setPForm({ ...pForm, specsAr: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'المواصفات الفنية (إنجليزي)' : 'Technical Specs (EN)'}</label>
              <textarea rows={2} value={pForm.specsEn} onChange={(e) => setPForm({ ...pForm, specsEn: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[#DCE4EE] dark:border-[#23324D] pt-4">
            <div className="w-20 h-16 rounded-lg overflow-hidden border border-[#DCE4EE] dark:border-[#23324D] shrink-0">
              <ImageWithFallback src={pForm.imageUrl} alt="preview" />
            </div>
            <label className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]">
              <Upload className="w-4 h-4" />
              <span>{isAr ? 'رفع صورة المنتج' : 'Upload Photo'}</span>
              <input type="file" accept="image/*" onChange={handleProductImageUpload} className="hidden" />
            </label>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>{isAr ? 'أو صورة استوديو:' : 'Or preset:'}</span>
              {[
                { label: isAr ? 'غاطس' : 'Sub', url: BRAND_ASSETS.submersible },
                { label: isAr ? 'مركزي' : 'Cent', url: BRAND_ASSETS.centrifugal },
                { label: isAr ? 'حريق' : 'Fire', url: BRAND_ASSETS.fireSystem },
                { label: isAr ? 'ماطور' : 'Motor', url: BRAND_ASSETS.electricMotor },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPForm({ ...pForm, imageUrl: preset.url })}
                  className="px-2 py-1 rounded border border-[#DCE4EE] dark:border-[#23324D] hover:bg-[#EBF3FC] dark:hover:bg-[#132A4A] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProductModalOpen(false)} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-4 py-2 text-sm cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" className="rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-5 py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ المنتج' : 'Save Product'}</button>
          </div>
        </form>
      </Modal>

      {/* INVOICE MODAL */}
      <Modal open={invoiceModalOpen} onClose={() => setInvoiceModalOpen(false)} title={isAr ? 'إنشاء فاتورة جديدة' : 'Create Invoice'} size="xl">
        <form onSubmit={saveInvoice} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'النوع' : 'Type'}</label>
              <select value={invType} onChange={(e) => setInvType(e.target.value as 'sale' | 'purchase')} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
                <option value="sale">{isAr ? 'فاتورة مبيعات' : 'Sale Invoice'}</option>
                <option value="purchase">{isAr ? 'فاتورة مشتريات' : 'Purchase Invoice'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم الزبون / المورد *' : 'Customer / Supplier *'}</label>
              <input required value={invPartyName} onChange={(e) => setInvPartyName(e.target.value)} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isAr ? 'الهاتف' : 'Phone'}</label>
              <input value={invPartyPhone} onChange={(e) => setInvPartyPhone(e.target.value)} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isAr ? 'البنود' : 'Items'}</span>
            <select
              defaultValue=""
              onChange={(e) => {
                const prod = db.products.find((p) => p.id === e.target.value);
                if (prod) {
                  setInvItems((prev) => [
                    ...prev,
                    { id: uid('li'), productId: prod.id, nameAr: prod.nameAr, nameEn: prod.nameEn, quantity: 1, unitPriceUsd: invType === 'sale' ? prod.priceUsd : prod.costUsd },
                  ]);
                }
                e.target.value = '';
              }}
              className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-1.5 text-xs"
            >
              <option value="">{isAr ? '+ اختر منتجاً من المخزون' : '+ Pick from inventory'}</option>
              {db.products.map((p) => (
                <option key={p.id} value={p.id}>{p.nameAr} — ${p.priceUsd}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {invItems.map((it, idx) => (
              <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                <input value={it.nameAr} onChange={(e) => setInvItems((prev) => prev.map((x, i) => (i === idx ? { ...x, nameAr: e.target.value } : x)))} className="col-span-5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs" />
                <input type="number" min={1} value={it.quantity} onChange={(e) => setInvItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x)))} className="col-span-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs font-num" />
                <input type="number" step="0.01" value={it.unitPriceUsd} onChange={(e) => setInvItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unitPriceUsd: Number(e.target.value) } : x)))} className="col-span-3 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs font-num" />
                <button type="button" onClick={() => setInvItems((prev) => prev.filter((_, i) => i !== idx))} className="col-span-2 text-xs text-red-600 hover:underline cursor-pointer">{isAr ? 'حذف' : 'Remove'}</button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setInvItems((prev) => [...prev, { id: uid('li'), nameAr: '', nameEn: '', quantity: 1, unitPriceUsd: 0 }])}
              className="text-xs font-semibold text-[#0B4F9E] hover:underline cursor-pointer"
            >
              {isAr ? '+ إضافة بند يدوي' : '+ Add custom item'}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-[#DCE4EE] dark:border-[#23324D]">
            <div>
              <label className="block text-xs mb-1">{isAr ? 'الخصم (USD)' : 'Discount USD'}</label>
              <input type="number" value={invDiscountUsd} onChange={(e) => setInvDiscountUsd(Number(e.target.value))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs mb-1">{isAr ? 'أجور النقل (USD)' : 'Transport USD'}</label>
              <input type="number" value={invTransportUsd} onChange={(e) => setInvTransportUsd(Number(e.target.value))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs mb-1">{isAr ? 'المبلغ المدفوع (USD)' : 'Paid USD'}</label>
              <input type="number" value={invPaidUsd} onChange={(e) => setInvPaidUsd(Number(e.target.value))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-sm font-num" />
            </div>
            <div>
              <label className="block text-xs mb-1">{isAr ? 'الفرع' : 'Branch'}</label>
              <select value={invBranchId} onChange={(e) => setInvBranchId(e.target.value)} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs">
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="font-num text-sm">
              {isAr ? 'الإجمالي:' : 'Total:'} <strong className="text-[#0B4F9E]">{formatMoney(invTotal, currency, rate)}</strong>
            </div>
            <button type="submit" className="rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-5 py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ الفاتورة' : 'Save Invoice'}</button>
          </div>
        </form>
      </Modal>

      {/* CUSTOMER MODAL */}
      <Modal open={customerModalOpen} onClose={() => setCustomerModalOpen(false)} title={isAr ? 'إضافة زبون' : 'Add Customer'} size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const c: Customer = { id: uid('cus'), ...cForm, createdAt: new Date().toISOString() };
            onUpdateDb((prev) => ({ ...prev, customers: [c, ...prev.customers] }), { action: 'إضافة زبون', entityType: 'customer', details: c.name });
            setCustomerModalOpen(false);
            setCForm({ name: '', company: '', phone: '', city: 'بغداد', address: '', balanceUsd: 0, notes: '' });
            onToast('success', isAr ? 'تمت إضافة الزبون.' : 'Customer added.');
          }}
          className="space-y-3"
        >
          <input required placeholder={isAr ? 'اسم الزبون *' : 'Customer Name *'} value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'الشركة' : 'Company'} value={cForm.company} onChange={(e) => setCForm({ ...cForm, company: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input required placeholder={isAr ? 'رقم الهاتف *' : 'Phone *'} value={cForm.phone} onChange={(e) => setCForm({ ...cForm, phone: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input placeholder={isAr ? 'المدينة / العنوان' : 'City / Address'} value={cForm.address} onChange={(e) => setCForm({ ...cForm, address: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder={isAr ? 'الرصيد الافتتاحي (USD)' : 'Opening Balance USD'} value={cForm.balanceUsd} onChange={(e) => setCForm({ ...cForm, balanceUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <button type="submit" className="w-full rounded-lg bg-[#0B4F9E] py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ الزبون' : 'Save Customer'}</button>
        </form>
      </Modal>

      {/* EXPENSE MODAL */}
      <Modal open={expenseModalOpen} onClose={() => setExpenseModalOpen(false)} title={isAr ? 'تسجيل مصروف' : 'Log Expense'} size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const ex: Expense = { id: uid('exp'), ...eForm, currency, createdAt: new Date().toISOString() };
            onUpdateDb((prev) => ({ ...prev, expenses: [ex, ...prev.expenses] }), { action: 'تسجيل مصروف', entityType: 'expense', details: `${ex.category}: ${ex.description}` });
            setExpenseModalOpen(false);
            setEForm({ date: new Date().toISOString().slice(0, 10), category: 'تشغيل ومخازن', description: '', amountUsd: 0, branchId: db.branches[0]?.id ?? '' });
            onToast('success', isAr ? 'تم تسجيل المصروف.' : 'Expense logged.');
          }}
          className="space-y-3"
        >
          <input type="date" value={eForm.date} onChange={(e) => setEForm({ ...eForm, date: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input required placeholder={isAr ? 'التصنيف (إيجار، نقل، رواتب...)' : 'Category'} value={eForm.category} onChange={(e) => setEForm({ ...eForm, category: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input required placeholder={isAr ? 'الوصف' : 'Description'} value={eForm.description} onChange={(e) => setEForm({ ...eForm, description: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input required type="number" step="0.01" placeholder={isAr ? 'المبلغ (USD)' : 'Amount USD'} value={eForm.amountUsd} onChange={(e) => setEForm({ ...eForm, amountUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <button type="submit" className="w-full rounded-lg bg-[#0B4F9E] py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ المصروف' : 'Save Expense'}</button>
        </form>
      </Modal>

      {/* DEBT MODAL */}
      <Modal open={debtModalOpen} onClose={() => setDebtModalOpen(false)} title={isAr ? 'تسجيل دين / مستحق' : 'Add Debt Record'} size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d: DebtRecord = {
              id: uid('debt'),
              ...dForm,
              status: dForm.paidUsd >= dForm.totalUsd ? 'settled' : 'open',
              createdAt: new Date().toISOString(),
            };
            onUpdateDb((prev) => ({ ...prev, debts: [d, ...prev.debts] }), { action: 'تسجيل دين', entityType: 'debt', details: `${d.partyName} — $${d.totalUsd}` });
            setDebtModalOpen(false);
            onToast('success', isAr ? 'تم حفظ السجل.' : 'Debt record saved.');
          }}
          className="space-y-3"
        >
          <select value={dForm.direction} onChange={(e) => setDForm({ ...dForm, direction: e.target.value as 'receivable' | 'payable' })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
            <option value="receivable">{isAr ? 'لنا (مستحق من زبون)' : 'Receivable (owed to us)'}</option>
            <option value="payable">{isAr ? 'علينا (مستحق لمورد)' : 'Payable (we owe)'}</option>
          </select>
          <input required placeholder={isAr ? 'اسم الطرف *' : 'Party Name *'} value={dForm.partyName} onChange={(e) => setDForm({ ...dForm, partyName: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'رقم الهاتف' : 'Phone'} value={dForm.partyPhone} onChange={(e) => setDForm({ ...dForm, partyPhone: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input required type="number" step="0.01" placeholder={isAr ? 'إجمالي المبلغ (USD)' : 'Total USD'} value={dForm.totalUsd} onChange={(e) => setDForm({ ...dForm, totalUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input type="number" step="0.01" placeholder={isAr ? 'المدفوع (USD)' : 'Paid USD'} value={dForm.paidUsd} onChange={(e) => setDForm({ ...dForm, paidUsd: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input type="date" value={dForm.dueDate} onChange={(e) => setDForm({ ...dForm, dueDate: e.target.value })} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <button type="submit" className="w-full rounded-lg bg-[#0B4F9E] py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ' : 'Save'}</button>
        </form>
      </Modal>
    </div>
  );
};
