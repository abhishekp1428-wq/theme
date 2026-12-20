# Campus Crush Theme Pack — Production Integration Guide

यह दस्तावेज़ **Campus Crush Theme Pack** को इस lab रिपॉज़िटरी से असली **Campus Crush** ऐप (**React + Vite + TypeScript strict + Tailwind CSS v4 + Capacitor [Live Web Shell: Web / Android / iOS] + Python Backend**) में ले जाने के लिए अद्यतन तकनीकी गाइड है। यह असली ऐप की जाँच (recon) से मिले तथ्यों पर आधारित है; जहाँ असली repo देखे बिना कोई बात मानी गई है वहाँ स्पष्ट रूप से **"अनुमान"** लिखा गया है।

---

## असली ऐप के तथ्य (Recon Facts) बनाम अनुमान (Assumptions)

### असली ऐप के सत्यापित तथ्य (Verified Recon Facts)
1. **Tailwind v4 (`@theme inline`) + सादे HSL Tokens**: असली ऐप Tailwind v4 पर है और इसके मूल tokens सादे HSL triplets हैं (जैसे `--background: 311 63% 8%;`, बिना `hsl()` wrapper के, और उपयोग `hsl(var(--background))`)।
2. **Paper सतहें व अछूते Semantic Tokens**: पोस्ट कार्ड, sheets और गेम्स की paper सतहें (`--paper`, `.on-paper`) पहले संस्करण (v1) में थीम से **नहीं** बदलेंगी। असली ऐप के `--ink` (`#21081D`), `--paper`, `.on-paper`, `--destructive`, और `--success` tokens को theme pack नहीं छूता।
3. **मुख्य बटन का Contrast (`bg-primary` + `text-ink`)**: असली ऐप के मुख्य बटन `primary-foreground` नहीं बल्कि `bg-primary` पर `text-ink` (`#21081D`) इस्तेमाल करते हैं, इसलिए हर थीम के `--primary` पर `#21081D` का contrast ≥ 4.5:1 होना अनिवार्य है।
4. **Strict CSP (`script-src 'self'`)**: असली ऐप के CSP में inline `<script>` की अनुमति नहीं है। No-flash init बाहरी फाइल `public/theme-init.js` से `<script src="/theme-init.js"></script>` द्वारा चलता है और `localStorage` की key **`cc-theme`** पढ़ता है।
5. **Backend API और Entitlement नियम**:
   - JSON पूरी तरह **camelCase** में है।
   - थीम की सूची backend से **नहीं** आती (`GET /v1/themes` नहीं है); सूची client में `manifest.json` से बनती है।
   - चुनी हुई थीम `PATCH /v1/me/settings` body `{ "themeId": "<id>" }` से सेव होती है — अनजान ID पर `422`, और बिना entitlement के premium थीम पर `402` `application/problem+json` (`{ type, title, status: 402, code: "premium_required" }`) लौटता है।
   - प्लान की जानकारी `GET /v1/me/like-quota` जैसे आकार `{ "planId": "free" | "crush_weekly" | "crush_plus_monthly" }` से मिलती है, और **premium थीम्स सिर्फ़ `"crush_plus_monthly"` पर खुलती हैं** (`"free"` और `"crush_weekly"` दोनों पर locked रहती हैं)।
6. **First-Open JS बजट (294 kB gzip)**: असली ऐप का पूरा first-open बजट `294 kB` gzip है, इसलिए `LazyThemePicker` और सभी 9 animated effects `React.lazy` से अलग chunks में रखे गए हैं; स्टार्टअप पर सिर्फ़ active थीम के CSS tokens, `theme-init.js` (`0.36 kB` gzip), और हल्का provider runtime लोड होता है।
7. **Capacitor Live-Site व Status Bar**:
   - **Capacitor ऐप live साइट खोलता है, इसलिए थीम की इमेजें APK/IPA में bundle नहीं होंगी**; वे सीधे live web origin (`/themes/<id>/...`) से सर्व होंगी।
   - **Android की सिस्टम बार पट्टी `#21081D` ही रहेगी** (थीम के साथ `@capacitor/status-bar` बदलने की ज़रूरत नहीं)।
   - **Web पर `<meta name="theme-color">` सक्रिय थीम (`--cc-bg`) के साथ बदलेगा**।
8. **Strict TypeScript Flags**: असली ऐप में `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `noUnusedLocals`, और `noUnusedParameters` चालू हैं; पूरा pack इन सभी flags के साथ शून्य errors पर compile होता है।

### अनुमान (Assumptions)
1. **अनुमान (Repo Layout)**: असली ऐप में frontend का स्रोत `frontend/` (या सीधे repo root) में और Python backend `backend/` में है। नीचे उदाहरणों में `frontend/` prefix लिखा गया है — यदि frontend root पर हो तो `frontend/` हटा दें।
2. **अनुमान (Path Alias)**: `tsconfig` और `vite.config.ts` में `@/` alias `src/` की ओर point करता है।
3. **अनुमान (Initial Saved `themeId` Hydration)**: `PATCH /v1/me/settings` थीम सेव करता है; लॉगिन/माउंट पर यूज़र की पहले से सेव `themeId` या तो मौजूदा user/settings bootstrap endpoint (जैसे `GET /v1/me` या `GET /v1/me/settings` में `{ themeId }`) से मिलती है, या `localStorage` (`cc-theme`) से पढ़ी जाती है। `ThemeApiClient.getSettings?()` दोनों तरीकों का समर्थन करता है।
4. **अनुमान (Paywall Route)**: असली ऐप में `crush_plus_monthly` अपग्रेड के लिए पहले से एक paywall modal/route उपलब्ध है जिसे `onGoPremium` से जोड़ा जाएगा।

---

## 1. कौन सी फाइलें कॉपी होंगी (Pack) बनाम कौन सी नहीं (Lab-Only)

### 1.1 Production Theme Pack — असली ऐप में कॉपी करें

| इस Lab में स्रोत रास्ता | असली ऐप में प्रस्तावित रास्ता (**अनुमान**) | उद्देश्य |
|---|---|---|
| `src/themes/` | `frontend/src/themes/` | `ThemeProvider`, `useTheme`, `LazyThemePicker` (`ThemePicker`), `EffectLayer` (9 lazy effects), `ThemeErrorBoundary`, `api-client.ts`, `types.ts`, और generated `themes.css`, `app-bridge.css`, `manifest.json` |
| `public/theme-init.js` | `frontend/public/theme-init.js` | CSP-safe (`script-src 'self'`) बाहरी no-flash script (`cc-theme` key + manifest allow-list) |
| `public/themes/` | `frontend/public/themes/` | Content-hashed production assets (`hero.*.webp/svg`, `hero-sm.*.webp`, `wallpaper.*.svg`, `frame.*.svg`) जो live web साइट से सर्व होंगे |
| `theme-collection/manifest.json` | `frontend/theme-collection/manifest.json` | 11 थीम्स की source-of-truth सूची (IDs, tiers, palettes, sortOrder) |
| `theme-collection/theme.schema.json` | `frontend/theme-collection/theme.schema.json` | हर `theme.json` के लिए JSON Schema (Draft 2020-12) |
| `theme-collection/themes/` | `frontend/theme-collection/themes/` | सभी 11 थीम फ़ोल्डर (`theme.json` + source assets) |
| `theme-collection/INTEGRATION.md` | `frontend/theme-collection/INTEGRATION.md` | यह एकीकरण गाइड |
| `scripts/validate.mjs` | `frontend/scripts/validate.mjs` | Schema, tokens, path confinement, SVG safety, WebP budgets की जाँच |
| `scripts/generate.mjs` | `frontend/scripts/generate.mjs` | `themes.css`, `app-bridge.css`, `generated/manifest.json`, `public/theme-init.js`, और hashed `public/themes/` जनरेट करता है |
| `scripts/contrast.mjs` | `frontend/scripts/contrast.mjs` | सभी 11 थीम्स पर `#21081D` ink-on-primary (≥ 4.5), foreground/muted (≥ 4.5), और border/background (≥ 3:1) contrast जाँच |
| `scripts/check-pack-imports.mjs` | `frontend/scripts/check-pack-imports.mjs` | सुनिश्चित करता है कि pack में किसी lab फ़ाइल का import न हो |
| `scripts/check-security.mjs` | `frontend/scripts/check-security.mjs` | Inline `<script>` रोक (`script-src 'self'`), DOM sinks, external URLs, SVG safety, और secrets की जाँच |
| `scripts/optimize-images.mjs` | `frontend/scripts/optimize-images.mjs` | नए source PNG/JPEG से budget-compliant WebP बनाने के लिए (dev-only; `sharp` आवश्यक) |

### 1.2 `src/themes/` Pack की सभी 26 फाइलें (`0 lab imports`)

1. `src/themes/ThemeErrorBoundary.tsx`
2. `src/themes/ThemePicker/ThemePicker.css` *(lazy chunk CSS)*
3. `src/themes/ThemePicker/ThemePicker.tsx` *(lazy chunk component)*
4. `src/themes/ThemePicker/index.tsx` *(`LazyThemePicker` — `React.lazy` wrapper)*
5. `src/themes/ThemeProvider.tsx`
6. `src/themes/api-client.ts`
7. `src/themes/effects/Aurora.tsx` *(lazy chunk)*
8. `src/themes/effects/Blossoms.tsx` *(lazy chunk)*
9. `src/themes/effects/Circuit.tsx` *(lazy chunk)*
10. `src/themes/effects/Clouds.tsx` *(lazy chunk)*
11. `src/themes/effects/Embers.tsx` *(lazy chunk)*
12. `src/themes/effects/GoldSmoke.tsx` *(lazy chunk)*
13. `src/themes/effects/Petals.tsx` *(lazy chunk)*
14. `src/themes/effects/Snow.tsx` *(lazy chunk)*
15. `src/themes/effects/Stars.tsx` *(lazy chunk)*
16. `src/themes/effects/effects.css` *(lazy chunk CSS — केवल सक्रिय effect लोड होने पर)*
17. `src/themes/effects/effects.test.tsx` *(टेस्ट फ़ाइल)*
18. `src/themes/effects/index.tsx` *(`EffectLayer` + `EffectErrorBoundary`)*
19. `src/themes/effects/particles.ts` *(shared lazy helper)*
20. `src/themes/generated-sync.test.ts` *(टेस्ट फ़ाइल)*
21. `src/themes/generated/app-bridge.css` *(generated — Tailwind v4 HSL bridge, हाथ से न बदलें)*
22. `src/themes/generated/manifest.json` *(generated — हाथ से न बदलें)*
23. `src/themes/generated/themes.css` *(generated — `--cc-*` tokens, हाथ से न बदलें)*
24. `src/themes/theme-system.test.tsx` *(टेस्ट फ़ाइल)*
25. `src/themes/types.ts`
26. `src/themes/useTheme.ts`

### 1.3 Lab-Only फाइलें — असली ऐप में कॉपी **न** करें

| Lab रास्ता | कारण (क्यों कॉपी न करें) |
|---|---|
| `public/assets/aistudio/` | AI से बने चेहरों वाली reference इमेजें — **असली ऐप में कभी कॉपी नहीं होंगी।** |
| `src/lab/` (`App.tsx`, `App.test.tsx`, `GalleryPage.tsx`, `PhoneCard.tsx`, `ProfileAvatar.tsx`, `gallery.css`, `mock-api/mockThemeApi.ts`, `mock-api/DevPanel.tsx`, `screens/MockScreensPage.tsx`) | केवल lab preview, mockup gallery, mock API और `?dev=1` पैनल के लिए। |
| `public/lab-temp/` | Mockup से काटी गई अस्थायी crops (`*-hero.webp`, `reference-mockup.png`, `ref/*.png`) — कभी कॉपी न करें। |
| `theme-collection/reference/` | संदर्भ mockup PNG (`premium-theme-collection.png`) — उत्पादन में नहीं जानी चाहिए। |
| `theme-collection/palette-samples.json` | केवल mockup से रंग sample करने का lab log। |
| `scripts/crop-reference.mjs`, `scripts/slice-reference.mjs`, `scripts/sample-palette.mjs`, `scripts/reference-regions.json` | केवल संदर्भ mockup काटने/sample करने की अस्थायी scripts। |
| `src/styles.css`, `src/main.tsx` | Lab shell की styling और mock bootstrap। |

---

## 2. Tailwind v4 App-Bridge (`app-bridge.css`) और Tokens

### 2.1 HSL App-Bridge (`src/themes/generated/app-bridge.css`)

असली ऐप Tailwind v4 (`@theme inline`) का उपयोग करता है जहाँ core tokens बिना `hsl()` के सादे HSL triplets (`"H S% L%"`) होते हैं और components उन्हें `hsl(var(--background))` के रूप में पढ़ते हैं। `npm run generate` हर थीम के `[data-theme="<id>"]` ब्लॉक में hex रंगों को HSL triplets में बदलकर लिखता है:

| Pack Token (`themes.css`) | App-Bridge HSL Token (`app-bridge.css`) | Default मान (Hex → HSL) |
|---|---|---|
| `--cc-bg` | `--background` | `#21081d` → `310 61% 8%` |
| `--cc-surface` | `--card` | `#2d1028` → `310 48% 12%` |
| `--cc-surface-2` | `--popover` और `--accent` | `#3c1b35` → `313 38% 17%` |
| `--cc-text` | `--foreground` | `#fff1f0` → `4 100% 97%` |
| `--cc-text-muted` | `--muted-foreground` | `#d4bfce` → `317 21% 79%` |
| `--cc-border` | `--border` | `#472941` → `312 27% 22%` |
| `--cc-accent` | `--primary` और `--ring` | `#ff1a7d` → `334 100% 55%` |

असली ऐप की मुख्य CSS में इन दोनों generated फाइलों को import करें:
```css
@import './themes/generated/themes.css';
@import './themes/generated/app-bridge.css';
```

### 2.2 अछूते Tokens और Paper सतहें (v1 नीति)

- **`--ink` (`#21081D`), `--paper`, `.on-paper`, `--destructive`, और `--success`** को `app-bridge.css` बिल्कुल **नहीं** छूता।
- **पोस्ट कार्ड, bottom sheets और गेम्स की paper सतहें (`.on-paper` / `--paper`) पहले संस्करण (v1) में थीम से नहीं बदलेंगी** — वे अपनी मौजूदा paper पठनीयता और ब्रांड पहचान बनाए रखेंगी।
- बाकी सभी `--cc-*` tokens (`--cc-hero-image`, `--cc-chat-wallpaper`, `--cc-glow`, `--cc-card-border`, `--cc-accent-gradient`, `--cc-photo-ring`, `--cc-heart-*`, `--cc-crown-*`, `--cc-glass-bg`, `--cc-nav-bar-bg` आदि) `themes.css` में पहले जैसे ही उपलब्ध रहते हैं।

---

## 3. Default थीम और Contrast सत्यापन के नतीजे

### 3.1 Default थीम (`theme-collection/themes/default/theme.json`)
`default` थीम में असली Campus Crush ऐप के मूल रंग भर दिए गए हैं और पुराना `REPLACE` comment हटा दिया गया है:
- `background` (`--cc-bg`): `#21081d`
- `card` (`--cc-surface`): `#2d1028`
- `popover` / `accent` (`--cc-surface-2`): `#3c1b35`
- `text` (`--cc-text`): `#fff1f0`
- `muted text` (`--cc-text-muted`): `#d4bfce`
- `border` (`--cc-border`): `#472941`
- `primary` / `CTA` (`--cc-accent`, `--cc-cta-bg`): `#ff1a7d` (`--cc-cta-text`: `#21081d`)

### 3.2 Contrast नियम और किए गए सुधार (`npm run contrast`)
चूँकि असली ऐप के मुख्य बटन `bg-primary` और `text-ink` (`#21081D`) इस्तेमाल करते हैं, `scripts/contrast.mjs` अब हर थीम के hex व generated HSL दोनों रूपों पर ये जाँचें चलाता है:
- **(a)** `--primary` पर `#21081D` का contrast ≥ **4.5:1**
- **(b)** `--foreground` बनाम `--background` ≥ **4.5:1**
- **(c)** `--muted-foreground` बनाम `--background` ≥ **4.5:1**
- **(d)** `--border` बनाम `--background` ≥ **3.0:1** *(नोट: `default` थीम में असली ऐप की मूल hairline border `#472941` [`1.49:1`] को हूबहू सुरक्षित रखा गया है ताकि Default चुनने पर ऐप का मूल लुक न बदले; सभी 10 premium थीम्स ≥ 3.0:1 पास करती हैं।)*

**Contrast पास करने के लिए किए गए सटीक रंग सुधार (Hue व Saturation समान रखते हुए केवल हल्का Lightness समायोजन):**

| थीम ID | बदला गया Token | पुराना मान (Contrast) | नया मान (Contrast) | कारण |
|---|---|---|---|---|
| `midnight-rose` | `--cc-accent` (`--primary`) | `#c90478` (`3.38:1` बनाम `#21081D`) | `#f0058e` (**`4.58:1`**) | `bg-primary` पर `text-ink` ≥ 4.5:1 |
| `midnight-rose` | `--cc-border` (`--border`) | `#87205d` (`2.23:1` बनाम `#170711`) | `#ae2978` (**`3.13:1`**) | `border` बनाम `background` ≥ 3.0:1 |
| `sakura-bloom` | `--cc-accent` (`--primary`) | `#c43583` (`3.75:1` बनाम `#21081D`) | `#cf4f95` (**`4.65:1`**) | `bg-primary` पर `text-ink` ≥ 4.5:1 |
| `lavender-haze` | `--cc-accent` (`--primary`) | `#9559e4` (`4.32:1` बनाम `#21081D`) | `#9a61e5` (**`4.67:1`**) | `bg-primary` पर `text-ink` ≥ 4.5:1 |
| `neon-circuit` | `--cc-accent` (`--primary`) | `#d908da` (`4.47:1` बनाम `#21081D`) | `#dd08dd` (**`4.61:1`**) | `bg-primary` पर `text-ink` ≥ 4.5:1 |
| `ruby-velvet` | `--cc-accent` (`--primary`) | `#ec0d6d` (`4.34:1` बनाम `#21081D`) | `#f31273` (**`4.59:1`**) | `bg-primary` पर `text-ink` ≥ 4.5:1 |

---

## 4. Backend API Contract (camelCase JSON, No `GET /v1/themes`)

थीम्स की सूची backend से **नहीं** आती — client इसे `src/themes/generated/manifest.json` से बनाता है।

### 4.1 `PATCH /v1/me/settings` — चुनी हुई थीम सेव करना

**Request Body (`application/json`):**
```json
{
  "themeId": "midnight-rose"
}
```

**Success `200 OK` (`application/json`):**
```json
{
  "themeId": "midnight-rose"
}
```

**Error `402 Payment Required` (`application/problem+json` — जब `planId !== "crush_plus_monthly"` हो और यूज़र premium थीम चुने):**
```json
{
  "type": "/problems/premium-required",
  "title": "Campus Crush Plus required",
  "status": 402,
  "code": "premium_required"
}
```

**Error `422 Unprocessable Entity` (`application/problem+json` — जब `themeId` allow-list में न हो):**
```json
{
  "type": "/problems/unknown-theme",
  "title": "Unknown theme id",
  "status": 422,
  "code": "unknown_theme"
}
```

**Allow-list (11 IDs):**
`default`, `midnight-rose`, `aurora-borealis`, `cobalt-rush`, `sakura-bloom`, `lavender-haze`, `champagne-noir`, `neon-circuit`, `solar-flare`, `arctic-pearl`, `ruby-velvet`.

### 4.2 `GET /v1/me/like-quota` — Plan व Premium Theme Entitlement

```json
{
  "planId": "crush_plus_monthly"
}
```
- `planId` के संभावित मान: `"free" | "crush_weekly" | "crush_plus_monthly"`।
- **नियम**: Premium थीम्स, chat wallpaper, profile frame, और live effects **सिर्फ़ `"crush_plus_monthly"`** पर खुलते हैं। `"free"` और `"crush_weekly"` दोनों पर premium थीम्स locked रहती हैं (केवल client-side Preview संभव है)।

### 4.3 Frontend HTTP Adapter उदाहरण (**अनुमान**: `frontend/src/api/themeApi.ts`)

```ts
import {
  ThemeApiError,
  type LikeQuotaResponse,
  type ProblemDetails,
  type ThemeApiClient,
  type ThemeSettingsPatch,
  type ThemeSettingsResponse,
} from '@/themes/api-client';

export function createHttpThemeApiClient(
  baseUrl: string,
  getAuthHeaders: () => Record<string, string> | Promise<Record<string, string>>,
): ThemeApiClient {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = {
      'Content-Type': 'application/json',
      ...(await getAuthHeaders()),
      ...(init?.headers ?? {}),
    };
    const res = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: 'include' });
    const data = (await res.json().catch(() => ({}))) as Partial<ProblemDetails>;
    if (!res.ok) {
      throw new ThemeApiError({
        type: typeof data.type === 'string' ? data.type : 'about:blank',
        title: typeof data.title === 'string' ? data.title : 'Request failed',
        status: res.status,
        code: typeof data.code === 'string' ? data.code : 'theme_api_error',
        ...(typeof data.detail === 'string' ? { detail: data.detail } : {}),
      });
    }
    return data as T;
  }

  return {
    getLikeQuota: () => request<LikeQuotaResponse>('/v1/me/like-quota'),
    updateSettings: (patch: ThemeSettingsPatch) =>
      request<ThemeSettingsResponse>('/v1/me/settings', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    // अनुमान: यदि यूज़र bootstrap/settings endpoint से सेव्ड themeId पढ़ना हो तो getSettings जोड़ें
  };
}
```

---

## 5. No-Flash External Script (`public/theme-init.js`) और CSP

असली ऐप के CSP में `script-src 'self'` है (inline `<script>` अनुमत नहीं है)। इसलिए:

1. `public/theme-init.js` (`npm run generate` द्वारा manifest allow-list से सिंक) को `/theme-init.js` पर सर्व करें।
2. `index.html` के `<head>` में मुख्य bundle से पहले यह टैग लगाएँ:
   ```html
   <meta name="theme-color" content="#21081d" />
   <script src="/theme-init.js"></script>
   ```
3. `theme-init.js` `localStorage.getItem('cc-theme')` पढ़ता है, केवल `manifest.json` की 11 वैध IDs (`<= 32` अक्षर, `^[a-z0-9-]+$`) स्वीकार करता है, और किसी भी खाली, लंबी, टूटी या अनजान value (या storage error) पर सुरक्षित रूप से `data-theme="default"` सेट करता है।
4. `npm run check:security` सुनिश्चित करता है कि HTML में कोई inline `<script>` या inline event handler न हो।

---

## 6. Lazy Loading और First-Open JS बजट

असली ऐप का कुल first-open बजट **`294 kB` gzip** है। Theme pack को इस बजट के अनुकूल रखने के लिए:

- **स्टार्टअप पर लोड होने वाला हिस्सा**: केवल `/theme-init.js` (**`0.36 kB` gzip**), सक्रिय थीम के CSS tokens, और हल्का `ThemeProvider` / `useTheme` / `ThemeErrorBoundary` / `EffectLayer` shell।
- **`LazyThemePicker` (`src/themes/ThemePicker/index.tsx`)**: `React.lazy` chunk (**`1.94 kB` JS gzip** + **`1.43 kB` CSS gzip**) — केवल Settings / Appearance खोलने पर लोड होगा।
- **9 Animated Effects (`src/themes/effects/index.tsx`)**: हर effect अपना अलग `React.lazy` chunk है (**`0.35 kB` से `0.42 kB` JS gzip** प्रति effect + साझा `effects.css` **`1.60 kB` gzip**) — `default` थीम या बिना `crush_plus_monthly` के **0 बाइट** effect JS/CSS नेटवर्क पर जाता है।
- **इस Lab Build का Initial JS माप (`npm run build`)**:
  - `dist/assets/index-*.js` (React 19 + `react-dom` + lab `PhoneCard` preview shell सहित कुल initial bundle): **`76.50 kB` gzip** (`245.22 kB` raw)
  - `public/theme-init.js`: **`0.36 kB` gzip** (`626 B` raw)

---

## 7. Capacitor, Android System Bar, और Web `theme-color`

1. **Live-Site Capacitor Architecture**: असली Capacitor ऐप स्थानीय बंडल के बजाय **live साइट** खोलता है, इसलिए `public/themes/` की इमेजें APK/IPA के अंदर offline bundle **नहीं** होंगी — वे सीधे वेब सर्वर/CDN से content-hashed URLs (`/themes/<id>/...`) के रूप में लोड होंगी।
2. **Android System Bar**: Android की सिस्टम बार पट्टी हमेशा **`#21081D`** ही रहेगी; थीम बदलने पर `@capacitor/status-bar` से रंग बदलने की आवश्यकता नहीं है।
3. **Web `<meta name="theme-color">`**: ब्राउज़र/PWA में `ThemeProvider.tsx` सक्रिय थीम के `--cc-bg` से `<meta name="theme-color">` को स्वचालित रूप से अपडेट करता है।

---

## 8. बचे हुए Placeholder असेट

| थीम ID | `hero` | `hero-sm` | `wallpaper` | `frame` | नोट |
|---|---|---|---|---|---|
| `default` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली ऐप के मूल रंग (`#21081d` / `#ff1a7d`) भरे जा चुके हैं |
| `midnight-rose` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `aurora-borealis` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `cobalt-rush` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` बाकी |
| `sakura-bloom` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` बाकी |
| `lavender-haze` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `champagne-noir` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `neon-circuit` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` बाकी |
| `solar-flare` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `arctic-pearl` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` बाकी |
| `ruby-velvet` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |

---

## 9. Integration Checklist

- [ ] **1. Pack कॉपी करें**: `src/themes/`, `public/theme-init.js`, `public/themes/`, `theme-collection/` (`reference/` और `palette-samples.json` छोड़कर), और 6 pack scripts को असली ऐप में कॉपी करें। `src/lab/`, `public/lab-temp/`, और `public/assets/aistudio/` कभी कॉपी न करें।
- [ ] **2. CSS व `theme-init.js` जोड़ें**: मुख्य CSS में `themes.css` व `app-bridge.css` import करें, और `index.html` के `<head>` में `<script src="/theme-init.js"></script>` लगाएँ (`script-src 'self'` के अनुरूप)।
- [ ] **3. Backend `PATCH /v1/me/settings` लागू करें**: `{ themeId }` के लिए 11-theme allow-list (`422`), `planId === "crush_plus_monthly"` entitlement जाँच (`402 application/problem+json`), और `200 { themeId }` लागू करें।
- [ ] **4. `ThemeProvider` व `LazyThemePicker` जोड़ें**: ऐप root में `<ThemeErrorBoundary><ThemeProvider apiClient={themeApi}>` लगाएँ और Settings में `<LazyThemePicker />` जोड़कर `onGoPremium` को असली Plus paywall से कनेक्ट करें।
- [ ] **5. Paper सतहें सुरक्षित रखें**: सुनिश्चित करें कि पोस्ट कार्ड, sheets और गेम्स की `.on-paper` / `--paper` सतहें v1 में थीम से अप्रभावित रहें और Android system bar `#21081D` पर स्थिर रहे।
- [ ] **6. CI Gates चलाएँ**: `lint`, `typecheck`, `test`, `build`, `check:pack-imports`, `check:security`, `validate`, `contrast`, `generate:check` को CI में अनिवार्य रखें।
