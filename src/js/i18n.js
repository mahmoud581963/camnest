// Tiny i18n layer: English + Arabic (RTL).
export const dictionaries = {
  en: {
    appTagline: 'Your pocket photo studio',
    navCamera: 'Camera', navGallery: 'Gallery', navSettings: 'Settings',
    ob1t: 'Shoot anything', ob1d: 'Photo, portrait, night, square and video modes.',
    ob2t: 'Make it yours', ob2d: 'Live filters, zoom, timer and grid while you shoot, then fine-tune in the editor.',
    ob3t: 'Private by design', ob3d: 'Everything is stored on your device only. No account, no upload.',
    start: 'Get started', next: 'Next', skip: 'Skip',
    photo: 'Photo', portrait: 'Portrait', night: 'Night', square: 'Square', video: 'Video',
    flash: 'Flash', timer: 'Timer', grid: 'Grid', flip: 'Flip camera', filters: 'Filters',
    camFallback: 'Camera unavailable - using simulation', camDenied: 'Camera permission denied - using simulation',
    simBadge: 'SIMULATION', saved: 'Saved to gallery', noRecorder: 'Video recording is not supported here',
    shutter: 'Shutter', lastPhoto: 'Last photo',
    f_none: 'Original', f_vivid: 'Vivid', f_mono: 'Mono', f_warm: 'Warm', f_cool: 'Cool',
    f_vintage: 'Vintage', f_fade: 'Fade', f_dramatic: 'Dramatic',
    galleryTitle: 'Gallery', all: 'All', photos: 'Photos', videos: 'Videos', favorites: 'Favorites',
    empty: 'Nothing here yet', emptyHint: 'Take a photo or import some from your device.',
    select: 'Select', cancel: 'Cancel', del: 'Delete', deleteConfirm: 'Delete the selected items? This cannot be undone.',
    deleteOne: 'Delete this item? This cannot be undone.', import: 'Import', selected: '{0} selected',
    favorite: 'Favorite', deleted: 'Deleted', imported: 'Imported {0} item(s)',
    back: 'Back', prev: 'Previous', nextItem: 'Next', edit: 'Edit', share: 'Share', download: 'Download', info: 'Info',
    infoTitle: 'Details', type: 'Type', size: 'Size', dims: 'Dimensions', date: 'Date', mode: 'Mode', duration: 'Duration',
    shareFail: 'Sharing not available - downloading instead', notFound: 'Item not found',
    editorTitle: 'Editor', adjust: 'Adjust', presets: 'Filters',
    brightness: 'Brightness', contrast: 'Contrast', saturation: 'Saturation', warmth: 'Warmth', blur: 'Blur',
    rotate: 'Rotate', mirror: 'Mirror', crop: 'Crop', c_orig: 'Original', c_1_1: '1:1', c_4_3: '4:3', c_16_9: '16:9',
    reset: 'Reset', saveCopy: 'Save as copy', replace: 'Replace original', savedEdit: 'Edit saved',
    settingsTitle: 'Settings', language: 'Language', theme: 'Theme', themeAuto: 'Auto', themeDark: 'Dark', themeLight: 'Light',
    simMode: 'Simulation mode', simHint: 'Use a virtual scene instead of the real camera.',
    defaultGrid: 'Show grid', sound: 'Shutter sound', mirrorSelfie: 'Mirror front camera',
    quality: 'Quality', q_low: 'Low (720)', q_med: 'Medium (1080)', q_high: 'High (1920)',
    defaultCam: 'Default camera', camBack: 'Back', camFront: 'Front',
    storage: 'Storage', used: '{0} / {1}', clearAll: 'Delete all photos and videos', clearConfirm: 'Delete ALL media? This cannot be undone.', cleared: 'All media deleted',
    about: 'About', aboutTitle: 'About camNest', version: 'Version', install: 'Install app', installed: 'Installed', installHint: 'Use your browser menu: "Install app" / "Add to Home Screen".',
    featuresTitle: 'Features',
    feat1: 'Live viewfinder with real camera or built-in simulation',
    feat2: 'Photo, Portrait, Night, Square and Video modes',
    feat3: 'Flash, timer (3s / 10s), grid, digital zoom and front/back camera',
    feat4: 'Eight live filters applied to preview and to the saved photo',
    feat5: 'Gallery with tabs, favorites, multi-select, import and delete',
    feat6: 'Full-screen viewer with swipe/arrow navigation, share and download',
    feat7: 'Editor: brightness, contrast, saturation, warmth, blur, rotate, mirror and crop',
    feat8: 'Works offline, installable, English and Arabic (RTL), light and dark themes',
  },
  ar: {
    appTagline: 'استوديو التصوير بجيبك',
    navCamera: 'الكاميرا', navGallery: 'المعرض', navSettings: 'الإعدادات',
    ob1t: 'صوّر أي شي', ob1d: 'أوضاع صورة وبورتريه وليلي ومربّع وفيديو.',
    ob2t: 'خلّيها على ذوقك', ob2d: 'فلاتر مباشرة وزوم ومؤقّت وشبكة أثناء التصوير، وبعدها عدّل بالمحرّر.',
    ob3t: 'خصوصيتك محفوظة', ob3d: 'كل شي بينحفظ على جهازك فقط. بدون حساب وبدون رفع.',
    start: 'ابدأ', next: 'التالي', skip: 'تخطّي',
    photo: 'صورة', portrait: 'بورتريه', night: 'ليلي', square: 'مربّع', video: 'فيديو',
    flash: 'الفلاش', timer: 'المؤقّت', grid: 'الشبكة', flip: 'قلب الكاميرا', filters: 'الفلاتر',
    camFallback: 'الكاميرا غير متاحة - تم استخدام المحاكاة', camDenied: 'تم رفض إذن الكاميرا - تم استخدام المحاكاة',
    simBadge: 'محاكاة', saved: 'انحفظت بالمعرض', noRecorder: 'تسجيل الفيديو غير مدعوم هون',
    shutter: 'الالتقاط', lastPhoto: 'آخر صورة',
    f_none: 'الأصلي', f_vivid: 'نابض', f_mono: 'أحادي', f_warm: 'دافئ', f_cool: 'بارد',
    f_vintage: 'عتيق', f_fade: 'باهت', f_dramatic: 'درامي',
    galleryTitle: 'المعرض', all: 'الكل', photos: 'صور', videos: 'فيديوهات', favorites: 'المفضّلة',
    empty: 'ما في شي بعد', emptyHint: 'التقط صورة أو استورد من جهازك.',
    select: 'تحديد', cancel: 'إلغاء', del: 'حذف', deleteConfirm: 'حذف العناصر المحددة؟ ما فيك تتراجع.',
    deleteOne: 'حذف هالعنصر؟ ما فيك تتراجع.', import: 'استيراد', selected: '{0} محدد',
    favorite: 'مفضّلة', deleted: 'انحذف', imported: 'تم استيراد {0} عنصر',
    back: 'رجوع', prev: 'السابق', nextItem: 'التالي', edit: 'تعديل', share: 'مشاركة', download: 'تنزيل', info: 'معلومات',
    infoTitle: 'التفاصيل', type: 'النوع', size: 'الحجم', dims: 'الأبعاد', date: 'التاريخ', mode: 'الوضع', duration: 'المدة',
    shareFail: 'المشاركة غير متاحة - تم التنزيل بدلها', notFound: 'العنصر غير موجود',
    editorTitle: 'المحرّر', adjust: 'ضبط', presets: 'الفلاتر',
    brightness: 'السطوع', contrast: 'التباين', saturation: 'التشبّع', warmth: 'الدفء', blur: 'التمويه',
    rotate: 'تدوير', mirror: 'انعكاس', crop: 'قص', c_orig: 'الأصلي', c_1_1: '1:1', c_4_3: '4:3', c_16_9: '16:9',
    reset: 'إعادة ضبط', saveCopy: 'حفظ كنسخة', replace: 'استبدال الأصل', savedEdit: 'انحفظ التعديل',
    settingsTitle: 'الإعدادات', language: 'اللغة', theme: 'المظهر', themeAuto: 'تلقائي', themeDark: 'داكن', themeLight: 'فاتح',
    simMode: 'وضع المحاكاة', simHint: 'استخدم مشهد افتراضي بدل الكاميرا الحقيقية.',
    defaultGrid: 'إظهار الشبكة', sound: 'صوت الالتقاط', mirrorSelfie: 'عكس الكاميرا الأمامية',
    quality: 'الجودة', q_low: 'منخفضة (720)', q_med: 'متوسطة (1080)', q_high: 'عالية (1920)',
    defaultCam: 'الكاميرا الافتراضية', camBack: 'الخلفية', camFront: 'الأمامية',
    storage: 'التخزين', used: '{0} / {1}', clearAll: 'حذف كل الصور والفيديوهات', clearConfirm: 'حذف كل الوسائط؟ ما فيك تتراجع.', cleared: 'انحذفت كل الوسائط',
    about: 'حول', aboutTitle: 'حول camNest', version: 'الإصدار', install: 'تثبيت التطبيق', installed: 'مثبّت', installHint: 'من قائمة المتصفح اختر: "تثبيت التطبيق" / "إضافة إلى الشاشة الرئيسية".',
    featuresTitle: 'الميزات',
    feat1: 'عدسة مباشرة بالكاميرا الحقيقية أو بمحاكاة مدمجة',
    feat2: 'أوضاع: صورة، بورتريه، ليلي، مربّع، فيديو',
    feat3: 'فلاش ومؤقّت (3 / 10 ثواني) وشبكة وزوم رقمي وكاميرا أمامية/خلفية',
    feat4: 'ثمانية فلاتر مباشرة تنطبق على المعاينة وعلى الصورة المحفوظة',
    feat5: 'معرض بتبويبات ومفضّلة وتحديد متعدد واستيراد وحذف',
    feat6: 'عارض بملء الشاشة مع تنقّل بالسحب/الأسهم ومشاركة وتنزيل',
    feat7: 'محرّر: سطوع وتباين وتشبّع ودفء وتمويه وتدوير وانعكاس وقص',
    feat8: 'يشتغل بدون إنترنت، قابل للتثبيت، عربي وإنكليزي (RTL)، مظهر فاتح وداكن',
  },
};

let lang = 'en';
export function setLang(l) {
  lang = dictionaries[l] ? l : 'en';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
export const getLang = () => lang;
export function t(key, ...args) {
  let s = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  args.forEach((v, i) => { s = s.replace('{' + i + '}', v); });
  return s;
}
