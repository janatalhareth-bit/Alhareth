import { DEVELOPER_CREDIT, OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../data/studioDefaults';
import type { StudioDatabase } from '../types/studio';

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toAbsoluteUrl(url: string) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${window.location.origin}${url.startsWith('/') ? url : `/${url}`}`;
}

export function exportOfflineHtmlCatalog(db: StudioDatabase) {
  const waNum = db.settings.whatsapp.replace(/\D/g, '');
  const categories = Array.from(new Set(db.productLibrary.map((p) => p.category).filter(Boolean)));
  const productCards = db.productLibrary
    .map((p) => {
      const waMsg = encodeURIComponent(`السلام عليكم، أستفسر عن السعر والتوفر للمنتج: ${p.nameAr} (${p.brand})`);
      return `
      <article class="card" data-cat="${esc(p.category)}" data-search="${esc(`${p.nameAr} ${p.nameEn} ${p.brand} ${p.specs}`.toLowerCase())}">
        <div class="img-box">
          <img src="${esc(toAbsoluteUrl(p.imageUrl))}" alt="${esc(p.nameAr)}" loading="lazy" />
          <span class="badge">${esc(p.brand || 'أصلي')}</span>
        </div>
        <div class="body">
          <div class="cat">${esc(p.category)}</div>
          <h3>${esc(p.nameAr)}</h3>
          <div class="en">${esc(p.nameEn)}</div>
          <p>${esc(p.specs || 'أصلي 100% مع فحص وتشغيل مضمون قبل التسليم')}</p>
          <a class="wa-btn" href="https://wa.me/${waNum}?text=${waMsg}" target="_blank" rel="noopener">
            اطلب الآن عبر واتساب
          </a>
        </div>
      </article>`;
    })
    .join('\n');

  const brandImgs = OFFICIAL_BRAND_LOGOS.map(
    (b) => `<div class="brand"><img src="${esc(toAbsoluteUrl(b.url))}" alt="${esc(b.name)}" /></div>`
  ).join('');

  const branchesHtml = db.branches
    .map((b, i) => `<div class="branch"><strong>الفرع ${i + 1}:</strong> ${esc(b.addressAr)}</div>`)
    .join('');

  const catOptions = categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>كتالوج ${esc(db.settings.companyNameAr)}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Tajawal,Cairo,Arial,sans-serif;background:#040814;color:#f8fbff;line-height:1.6}
  .hero{background:linear-gradient(135deg,#07112b,#0b254f 50%,#064e3b);padding:24px 18px;border-bottom:2px solid #00e5ff;text-align:center}
  .logo{width:78px;height:78px;object-fit:contain;background:#fff;border-radius:18px;padding:6px;box-shadow:0 8px 26px rgba(0,229,255,.3)}
  h1{margin:10px 0 4px;font-size:24px}
  .sub{font-size:13px;color:#93c5fd;margin:0 0 12px}
  .pill{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(16,245,160,.16);border:1px solid rgba(16,245,160,.45);color:#6ee7b7;font-size:12px;font-weight:700}
  .brands{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px;max-width:980px;margin:16px auto 0}
  .brand{background:#fff;border-radius:10px;padding:6px;height:48px;display:flex;align-items:center;justify-content:center}
  .brand img{max-height:100%;max-width:100%;object-fit:contain}
  .wrap{max-width:1120px;margin:0 auto;padding:18px}
  .filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}
  input,select{flex:1;min-width:180px;padding:11px 14px;border-radius:12px;border:1px solid rgba(148,197,255,.25);background:#0b1328;color:#fff;font-size:14px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:16px}
  .card{background:rgba(11,19,40,.92);border:1px solid rgba(148,197,255,.18);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 12px 30px rgba(0,0,0,.4)}
  .img-box{position:relative;background:#fff;height:190px;display:flex;align-items:center;justify-content:center;padding:10px}
  .img-box img{max-height:100%;max-width:100%;object-fit:contain}
  .badge{position:absolute;top:10px;left:10px;background:#0f172a;color:#00e5ff;padding:3px 9px;border-radius:8px;font-size:11px;font-weight:700}
  .body{padding:14px;display:flex;flex-direction:column;flex:1}
  .cat{font-size:11px;color:#34d399;font-weight:700}
  h3{margin:4px 0 2px;font-size:16px}
  .en{font-size:11px;color:#93accf;margin-bottom:8px;direction:ltr;text-align:right}
  p{font-size:12px;color:#cbd5e1;margin:0 0 12px;flex:1}
  .wa-btn{display:block;text-align:center;text-decoration:none;background:linear-gradient(90deg,#059669,#10b981);color:#fff;padding:10px;border-radius:12px;font-weight:800;font-size:13px}
  .branches{margin-top:26px;background:rgba(11,19,40,.9);border:1px solid rgba(16,245,160,.25);border-radius:16px;padding:16px}
  .branch{font-size:13px;margin:6px 0;color:#e2e8f0}
  footer{text-align:center;padding:20px;font-size:11px;color:#64748b}
</style>
</head>
<body>
  <header class="hero">
    <img class="logo" src="${esc(toAbsoluteUrl(STUDIO_ASSETS.logoOfficial))}" alt="Logo" />
    <h1>${esc(db.settings.companyNameAr)}</h1>
    <p class="sub">${esc(db.settings.companyNameEn)} • ${esc(db.settings.phone)}</p>
    <span class="pill">توصيل مجاني داخل بغداد • ضمان وفحص قبل التسليم</span>
    <div class="brands">${brandImgs}</div>
  </header>
  <main class="wrap">
    <div class="filters">
      <input id="q" placeholder="ابحث عن مضخة، غاطسة، وكالة..." oninput="filter()" />
      <select id="cat" onchange="filter()"><option value="">كل الأقسام</option>${catOptions}</select>
    </div>
    <section class="grid" id="grid">${productCards}</section>
    <section class="branches">
      <h3 style="margin-top:0;color:#6ee7b7">فروعنا في بغداد — للطلب: ${esc(db.settings.phone)}</h3>
      ${branchesHtml}
    </section>
  </main>
  <footer>${esc(db.settings.companyNameAr)} • تطوير: ${esc(DEVELOPER_CREDIT.name)} ${esc(DEVELOPER_CREDIT.handle)}</footer>
  <script>
    function filter(){
      var q = document.getElementById('q').value.trim().toLowerCase();
      var c = document.getElementById('cat').value;
      document.querySelectorAll('.card').forEach(function(el){
        var okC = !c || el.dataset.cat === c;
        var okQ = !q || el.dataset.search.indexOf(q) !== -1;
        el.style.display = (okC && okQ) ? 'flex' : 'none';
      });
    }
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `JANNAH_ALHARITH_CATALOG_${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
