import * as XLSX from 'xlsx';
import type { Expense, Invoice, Product, Quote, Supplier } from '../types/business';

export function exportProductsToExcel(products: Product[], exchangeRate: number) {
  const rows = products.map((p) => ({
    SKU: p.sku,
    'الاسم (عربي)': p.nameAr,
    'Name (EN)': p.nameEn,
    التصنيف: p.category,
    المواصفات: p.specsAr,
    'الشركة المصنعة': p.manufacturer,
    'بلد المنشأ': p.originCountry,
    الكمية: p.quantity,
    'الحد الأدنى': p.minStock,
    'سعر الشراء USD': p.costUsd,
    'سعر البيع USD': p.priceUsd,
    'سعر البيع IQD': Math.round(p.priceUsd * exchangeRate),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products');
  XLSX.writeFile(wb, `jannah-products-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportSuppliersToExcel(suppliers: Supplier[]) {
  const rows = suppliers.map((s) => ({
    'اسم المجهز': s.name,
    الدولة: s.country,
    المدينة: s.city,
    الهاتف: s.phone,
    WhatsApp: s.whatsapp ?? '',
    البريد: s.email ?? '',
    الموقع: s.website ?? '',
    'نوع المنتجات': s.productTypes,
    'السعر المرجعي USD': s.referencePriceUsd ?? '',
    'شروط الدفع': s.paymentTerms,
    'مدة التوصيل (يوم)': s.leadTimeDays,
    التقييم: s.rating,
    'آخر شراء': s.lastPurchaseDate ?? '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Suppliers');
  XLSX.writeFile(wb, `jannah-suppliers-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function importSuppliersFromExcel(file: File): Promise<Supplier[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const now = new Date().toISOString();
  const results: Supplier[] = [];
  json.forEach((row, idx) => {
    const str = (...keys: string[]) => {
      for (const k of keys) {
        const v = row[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
      }
      return '';
    };
    const name = str('اسم المجهز', 'name', 'Name', 'Supplier');
    if (!name) return;
    const num = (...keys: string[]) => {
      const s = str(...keys).replace(/,/g, '');
      const n = Number(s);
      return Number.isFinite(n) ? n : 0;
    };
    const refPrice = num('السعر المرجعي USD', 'price', 'Price USD');
    results.push({
      id: `sup-imp-${Date.now()}-${idx}`,
      name,
      country: str('الدولة', 'country', 'Country') || '—',
      city: str('المدينة', 'city', 'City') || '—',
      phone: str('الهاتف', 'phone', 'Phone') || '',
      whatsapp: str('WhatsApp', 'whatsapp', 'واتساب') || undefined,
      email: str('البريد', 'email', 'Email') || undefined,
      website: str('الموقع', 'website', 'Website') || undefined,
      productTypes: str('نوع المنتجات', 'products', 'Product Types'),
      priceListNotes: str('ملاحظات الأسعار', 'prices', 'Notes'),
      referencePriceUsd: refPrice > 0 ? refPrice : undefined,
      paymentTerms: str('شروط الدفع', 'paymentTerms', 'Payment Terms') || 'نقدي / تحويل',
      leadTimeDays: num('مدة التوصيل (يوم)', 'leadTime', 'Lead Time') || 7,
      rating: Math.min(5, Math.max(1, num('التقييم', 'rating', 'Rating') || 3)),
      lastPurchaseDate: str('آخر شراء', 'lastPurchaseDate') || undefined,
      createdAt: now,
    });
  });
  return results;
}

export function exportFinancialReportToExcel(
  invoices: Invoice[],
  expenses: Expense[],
  quotes: Quote[],
  exchangeRate: number
) {
  const wb = XLSX.utils.book_new();
  const invRows = invoices.map((inv) => ({
    الرقم: inv.invoiceNumber,
    النوع: inv.type === 'sale' ? 'مبيعات' : 'مشتريات',
    التاريخ: inv.date,
    'الزبون/المورد': inv.partyName,
    'الإجمالي USD': inv.totalUsd,
    'الإجمالي IQD': Math.round(inv.totalUsd * exchangeRate),
    'المدفوع USD': inv.paidUsd,
    الحالة: inv.paymentStatus,
  }));
  const expRows = expenses.map((e) => ({
    التاريخ: e.date,
    التصنيف: e.category,
    الوصف: e.description,
    'المبلغ USD': e.amountUsd,
    'المبلغ IQD': Math.round(e.amountUsd * exchangeRate),
  }));
  const qtRows = quotes.map((q) => {
    const sub = q.items.reduce((s, i) => s + i.quantity * i.unitPriceUsd, 0);
    const total = Math.max(0, sub - q.discountUsd + q.transportFeeUsd);
    return {
      'رقم العرض': q.quoteNumber,
      'تاريخ الإصدار': q.issueDate,
      الزبون: q.customerName,
      'الإجمالي USD': total,
      'الإجمالي IQD': Math.round(total * q.exchangeRate),
      الحالة: q.status,
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(invRows), 'Invoices');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), 'Expenses');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(qtRows), 'Quotes');
  XLSX.writeFile(wb, `jannah-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
