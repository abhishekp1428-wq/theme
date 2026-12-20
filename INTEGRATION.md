# Campus Crush Themes Lab — Integration Guide

पूरा और अद्यतन production integration guide अब **`theme-collection/INTEGRATION.md`** में है।

उस दस्तावेज़ में शामिल हैं:
- Production pack (`src/themes/`, `public/theme-init.js`, `public/themes/`, `theme-collection/`, और pack scripts) बनाम Lab-only फाइलों (`src/lab/`, `public/lab-temp/`, `public/assets/aistudio/`) की स्पष्ट सूची
- Tailwind v4 (`@theme inline`) के लिए `src/themes/generated/app-bridge.css` HSL mapping, `.on-paper` v1 नीति, और `#21081D` ink-on-primary contrast नतीजे
- असली backend जैसा camelCase contract (`PATCH /v1/me/settings { themeId }`, `402 problem+json`, `422`, और `GET /v1/me/like-quota { planId }`, बिना `GET /v1/themes`)
- `script-src 'self'` CSP के लिए बाहरी `/theme-init.js` (`cc-theme`), `React.lazy` chunks (`LazyThemePicker` + 9 effects), और first-open JS बजट माप
- Live-site Capacitor व्यवहार, स्थिर `#21081D` Android system bar, और web `<meta name="theme-color">` अपडेट
