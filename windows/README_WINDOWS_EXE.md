# دليل تشغيل وتثبيت JANNAH AI CREATIVE STUDIO — ULTRA على Windows 10/11
**المطور:** MUSTAFA SAAD `@6g.r`  
**الشركة:** شركة جنة الحارث (`07713213240`)

## الطريقة 1: التثبيت الفوري كـ تطبيق Windows مستقل (الأخف لأجهزة 8GB RAM)
1. افتح رابط التطبيق في **Microsoft Edge** أو **Google Chrome**.
2. اضغط على أيقونة **تثبيت التطبيق (Install App)** في شريط العنوان أو زر **"تثبيت على الجهاز"** داخل الاستوديو.
3. سيظهر التطبيق على سطح المكتب وقائمة ابدأ كبرنامج Windows مستقل يعمل بدون شريط المتصفح ويحفظ جميع بياناتك محلياً في جهازك عبر IndexedDB.

## الطريقة 2: التشغيل المحلي عبر `START_JANNAH_STUDIO.bat`
1. تأكد من تثبيت **Node.js LTS** على جهاز Windows.
2. نفّذ الأوامر التالية مرة واحدة داخل مجلد المشروع:
   ```bash
   npm install
   npm run build
   ```
3. اضغط مرتين على الملف `windows\START_JANNAH_STUDIO.bat` — سيشغّل الخادم المحلي ويفتح البرنامج بنافذة مستقلة تماماً مثل برامج سطح المكتب.

## الطريقة 3: تحويله إلى ملف تثبيت `.EXE` (Electron Builder)
1. ثبّت حزم البناء اختيارياً:
   ```bash
   npm install -D electron electron-builder
   ```
2. أضف ملف `electron-main.cjs` يشير إلى `http://localhost:3000` (أو مجلد `dist/`).
3. نفّذ:
   ```bash
   npx electron-builder --win nsis
   ```
   سيُنتج ملف تثبيت `Setup.exe` جاهز للتشغيل على أي جهاز Windows 10 / Windows 11.
