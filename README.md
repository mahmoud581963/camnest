# MahmoudCam

محاكاة لتطبيق تصوير اسمه **MahmoudCam** — تطبيق ويب قابل للتثبيت (PWA) بدون أي اعتماديات خارجية.
*A simulation of a photography app called MahmoudCam: an installable PWA with zero dependencies.*

> **ملاحظة / Note:** هذا المشروع **محاكاة** مبنية على وصف "برنامج تصوير عادي". لم أجد برنامجاً رسمياً باسم MahmoudCam لأستخرج منه الصفحات، فالصفحات والميزات هنا هي المعتاد في تطبيقات الكاميرا. إذا عندك لقطات شاشة أو وصف للبرنامج الأصلي فيمكن تعديلها بسهولة.
> This is a simulation based on the description "a regular photography app". No official "MahmoudCam" product was found, so pages/features follow typical camera apps.

## الصفحات / Pages

| المسار | الصفحة | الوصف |
|---|---|---|
| `#/onboarding` | الترحيب | 3 شرائح تعريفية تظهر أول مرة فقط |
| `#/camera` | الكاميرا | عدسة مباشرة (كاميرا حقيقية أو مشهد محاكاة)، أوضاع، فلاتر، فلاش، مؤقّت، شبكة، زوم، قلب الكاميرا، تسجيل فيديو |
| `#/gallery` | المعرض | تبويبات (الكل/صور/فيديو/مفضّلة)، تحديد متعدد، حذف، مفضّلة، استيراد من الجهاز |
| `#/photo/:id` | العارض | ملء الشاشة، تنقّل بالأسهم/السحب، مفضّلة، مشاركة، تنزيل، معلومات، حذف |
| `#/edit/:id` | المحرّر | سطوع، تباين، تشبّع، دفء، تمويه، 8 فلاتر، تدوير، انعكاس، قص (1:1 / 4:3 / 16:9)، حفظ كنسخة أو استبدال |
| `#/settings` | الإعدادات | اللغة (عربي/إنكليزي RTL)، المظهر، وضع المحاكاة، الجودة، الكاميرا الافتراضية، الشبكة، الصوت، عكس الأمامية، التخزين، حذف الكل |
| `#/about` | حول | الإصدار، قائمة الميزات، زر تثبيت التطبيق |

## الميزات / Features

- **أوضاع التصوير:** صورة، بورتريه (خلفية ضبابية)، ليلي، مربّع، فيديو
- **فلاتر مباشرة** (8) تنطبق على المعاينة وعلى الصورة المحفوظة، مع بديل برمجي للمتصفحات اللي ما تدعم `canvas.filter`
- **وضع المحاكاة:** مشهد متحرّك مدمج يشتغل بدون كاميرا (مفيد على الكمبيوتر وللاختبار). يُفعَّل تلقائياً إذا رُفض إذن الكاميرا
- **تخزين محلي كامل** (IndexedDB) — لا حساب ولا رفع
- **يشتغل بدون إنترنت** (Service Worker) وقابل للتثبيت على الموبايل والكمبيوتر
- **عربي / English** مع دعم RTL، ومظهر داكن/فاتح/تلقائي

## التجميع والتشغيل / Build & run

يحتاج فقط **Node.js 18+** (لا يوجد `npm install` لأنه ما في اعتماديات).

```bash
npm test          # اختبارات + التحقق من البناء
npm run build     # ينتج مجلد dist/ (جاهز للنشر)
npm start         # يبني ويشغّل http://localhost:8080
npm run dev       # يشغّل src/ مباشرة بدون بناء
```

> الكاميرا الحقيقية تتطلب اتصالاً آمناً: `https://` أو `http://localhost`.

## التثبيت / Install

- **على الموبايل/الكمبيوتر:** افتح الموقع بعد النشر، ثم من متصفح Chrome/Edge اختر *Install app*، ومن Safari (iOS) اختر *Share → Add to Home Screen*. أو من صفحة **حول** داخل التطبيق.

## النشر على GitHub / Deploy

```bash
git remote add origin https://github.com/<user>/camnest.git
git push -u origin main
```

ثم في المستودع: **Settings → Pages → Source: GitHub Actions**.
ملف `.github/workflows/pages.yml` يشغّل الاختبارات ويبني المشروع وينشره على
`https://<user>.github.io/camnest/` عند كل push على `main`. (كل المسارات نسبية فيشتغل تحت أي مسار فرعي.)
نسخة `dist` تُرفع أيضاً كـ artifact لكل build.

## هيكل المشروع / Structure

```
src/
  index.html, manifest.webmanifest, sw.js
  css/styles.css
  icons/                 شعار SVG + PNG (192/512/maskable/apple)
  js/
    app.js               الموجّه (hash router) والتنقل والثيم
    i18n.js  store.js    الترجمة والإعدادات
    db.js                IndexedDB
    filters.js           نموذج الفلاتر (قابل للاختبار)
    ui.js                أيقونات وأدوات مساعدة
    views/               onboarding, camera, gallery, viewer, editor, settings, about
scripts/  build.mjs  serve.mjs  make-icons.mjs
test/     camnest.test.mjs
```

## ملاحظات / Notes

- الفلتر يُطبَّق على الفيديو أثناء المعاينة فقط، التسجيل يحفظ الفيديو الأصلي بدون فلتر.
- لتغيير الشعار: عدّل `src/icons/icon.svg` ثم شغّل `node scripts/make-icons.mjs` (يحتاج `sharp`).
- مشروع Android مضاف داخل `android/` باستخدام Capacitor، مع حفظ الوسائط في ألبومات معرض الهاتف.

MIT License

## Android APK

المشروع يحتوي الآن على مشروع Capacitor Android داخل `android/`. نسخة Android تستخدم جسرًا أصليًا عبر Android MediaStore لإنشاء مسار لكل مجلد وحفظ الصور والفيديوهات في معرض الهاتف. المسار يكون مثل:

```text
Pictures/Mahmoud & Abdulhay/<folder-name>
```

لبناء APK على جهاز مثبت عليه Android Studio وAndroid SDK:

```bash
npm install
npm run build
npx cap sync android
npx cap open android
```

من Android Studio اختر **Build → Build Bundle(s) / APK(s) → Build APK(s)**. نسخة المتصفح تبقى مدعومة، لكنها لا تملك صلاحية إنشاء ألبومات تلقائيًا داخل معرض الهاتف.
