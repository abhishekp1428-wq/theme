# Campus Crush Theme Pack — Production Integration Guide

यह दस्तावेज़ **Campus Crush Theme Pack** को इस lab रिपॉज़िटरी से असली **Campus Crush** ऐप (**React + Vite + TypeScript strict + Tailwind CSS + Capacitor [Web / Android / iOS] + Python Backend**) में ले जाने के लिए संपूर्ण तकनीकी गाइड है।

---

## अनुमान (Assumptions about the Real App)

चूँकि असली Campus Crush ऐप की रिपॉज़िटरी यहाँ उपलब्ध नहीं है, इस गाइड में नीचे दिए गए **अनुमान** लगाए गए हैं। असली ऐप में जो नाम/रास्ता अलग हो, उसे अपने repo के अनुसार बदल लें:

1. **अनुमान (Repo Layout)**: असली ऐप एक monorepo है जिसमें `frontend/` (React + Vite + Capacitor) और `backend/` (Python API, जैसे FastAPI/Django/Flask) अलग फ़ोल्डरों में हैं। अगर frontend ही repo root पर है, तो `frontend/` prefix हटा दें।
2. **अनुमान (Path Alias)**: `frontend/tsconfig.json` और `frontend/vite.config.ts` में `@/` alias `frontend/src/` की ओर point करता है (जैसा इस lab में है)।
3. **अनुमान (Vite Public & Capacitor WebDir)**: Vite `frontend/public/` की फाइलों को `frontend/dist/` में कॉपी करता है और `capacitor.config.ts` में `webDir: 'dist'` सेट है।
4. **अनुमान (Auth Header / Cookie)**: Python backend पर authenticated endpoints (`/v1/themes`, `/v1/me/theme`, `/v1/me/entitlement`) या तो `Authorization: Bearer <token>` या HttpOnly session cookie से यूज़र पहचानते हैं।
5. **अनुमान (API Prefix)**: Backend के theme endpoints `/v1/...` prefix के नीचे रखे गए हैं (यदि आपका prefix `/api/v1/...` है, तो client adapter में base URL बदल दें)।
6. **अनुमान (Paywall Flow)**: असली ऐप में Campus Crush Plus खरीदने के लिए पहले से एक paywall screen / modal या native IAP (Google Play Billing / Apple StoreKit) route मौजूद होगा।

---

## 1. कौन सी फाइलें कॉपी होंगी (Pack) बनाम कौन सी नहीं (Lab-Only)

### 1.1 Production Theme Pack — असली ऐप में कॉपी करें

| इस Lab में स्रोत रास्ता | असली ऐप में प्रस्तावित रास्ता (**अनुमान**) | उद्देश्य |
|---|---|---|
| `src/themes/` | `frontend/src/themes/` | `ThemeProvider`, `useTheme`, `ThemePicker`, `EffectLayer`, `ThemeErrorBoundary`, `api-client.ts`, `types.ts`, और generated CSS/manifest |
| `theme-collection/manifest.json` | `frontend/theme-collection/manifest.json` | 11 थीम्स की source-of-truth सूची (IDs, tiers, palettes, sortOrder) |
| `theme-collection/theme.schema.json` | `frontend/theme-collection/theme.schema.json` | हर `theme.json` के लिए JSON Schema (Draft 2020-12) |
| `theme-collection/themes/` | `frontend/theme-collection/themes/` | सभी 11 थीम फ़ोल्डर (`theme.json` + source assets) |
| `theme-collection/INTEGRATION.md` | `frontend/theme-collection/INTEGRATION.md` | यह एकीकरण गाइड |
| `public/themes/` | `frontend/public/themes/` | Content-hashed production assets (`hero.*.webp/svg`, `hero-sm.*.webp`, `wallpaper.*.svg`, `frame.*.svg`) |
| `scripts/validate.mjs` | `frontend/scripts/validate.mjs` | Schema, tokens, path confinement, SVG safety, WebP budgets की जाँच |
| `scripts/generate.mjs` | `frontend/scripts/generate.mjs` | `themes.css`, `generated/manifest.json`, और hashed `public/themes/` जनरेट करता है |
| `scripts/contrast.mjs` | `frontend/scripts/contrast.mjs` | सभी 11 थीम्स पर WCAG AA (≥ 4.5:1) contrast जाँच |
| `scripts/check-pack-imports.mjs` | `frontend/scripts/check-pack-imports.mjs` | सुनिश्चित करता है कि pack में किसी lab फ़ाइल का import न हो |
| `scripts/check-security.mjs` | `frontend/scripts/check-security.mjs` | DOM sinks, external URLs, SVG safety, और secrets की जाँच |
| `scripts/optimize-images.mjs` | `frontend/scripts/optimize-images.mjs` | नए source PNG/JPEG से budget-compliant WebP बनाने के लिए (dev-only; `sharp` आवश्यक) |

> **ध्यान दें**: अगर `scripts/` को `frontend/scripts/` में रखें, तो `package.json` में `validate`, `generate`, `generate:check`, `contrast`, `check:pack-imports`, `check:security` scripts को `frontend/package.json` में जोड़ें और `devDependencies` में `ajv` (validation के लिए) शामिल करें (`sharp` केवल तब चाहिए जब नई images को WebP में optimize करना हो)।

### 1.2 `src/themes/` Pack की सभी 24 फाइलों की पूरी सूची

`scripts/check-pack-imports.mjs` इन सभी फाइलों की जाँच करता है (वर्तमान स्थिति: **0 lab imports**):

1. `src/themes/ThemeErrorBoundary.tsx`
2. `src/themes/ThemePicker/ThemePicker.css`
3. `src/themes/ThemePicker/ThemePicker.tsx`
4. `src/themes/ThemeProvider.tsx`
5. `src/themes/api-client.ts`
6. `src/themes/effects/Aurora.tsx`
7. `src/themes/effects/Blossoms.tsx`
8. `src/themes/effects/Circuit.tsx`
9. `src/themes/effects/Clouds.tsx`
10. `src/themes/effects/Embers.tsx`
11. `src/themes/effects/GoldSmoke.tsx`
12. `src/themes/effects/Petals.tsx`
13. `src/themes/effects/Snow.tsx`
14. `src/themes/effects/Stars.tsx`
15. `src/themes/effects/effects.css`
16. `src/themes/effects/effects.test.tsx` *(टेस्ट फ़ाइल — Vitest suite के साथ रखें)*
17. `src/themes/effects/index.tsx`
18. `src/themes/effects/particles.ts`
19. `src/themes/generated-sync.test.ts` *(टेस्ट फ़ाइल — Vitest suite के साथ रखें)*
20. `src/themes/generated/manifest.json` *(generated — हाथ से न बदलें)*
21. `src/themes/generated/themes.css` *(generated — हाथ से न बदलें)*
22. `src/themes/theme-system.test.tsx` *(टेस्ट फ़ाइल — Vitest suite के साथ रखें)*
23. `src/themes/types.ts`
24. `src/themes/useTheme.ts`

### 1.3 Lab-Only फाइलें — असली ऐप में कॉपी **न** करें

| Lab रास्ता | कारण (क्यों कॉपी न करें) |
|---|---|
| `src/lab/` (`App.tsx`, `App.test.tsx`, `GalleryPage.tsx`, `PhoneCard.tsx`, `ProfileAvatar.tsx`, `gallery.css`, `mock-api/MockThemeApi.ts`, `mock-api/DevPanel.tsx`, `screens/MockScreensPage.tsx`) | केवल lab preview, `TEMP FROM MOCKUP` gallery, mock API और `?dev=1` पैनल के लिए। *(टिप: `ProfileAvatar.tsx` को संदर्भ लेकर असली ऐप के अपने Avatar component में `frameUrl` + `showFrame` जोड़ें।)* |
| `public/lab-temp/` | Mockup से काटी गई अस्थायी crops (`*-hero.webp`, `reference-mockup.png`, `ref/*.png`)। |
| `public/assets/aistudio/` | Lab विकास के दौरान अपलोड की गई संदर्भ इमेजें। |
| `theme-collection/reference/` | बड़ी संदर्भ PNG इमेज (`premium-theme-collection.png`) — उत्पादन में नहीं जानी चाहिए। |
| `theme-collection/palette-samples.json` | केवल mockup से रंग sample करने का lab log। |
| `scripts/crop-reference.mjs`, `scripts/slice-reference.mjs`, `scripts/sample-palette.mjs`, `scripts/reference-regions.json` | केवल संदर्भ mockup काटने/sample करने की अस्थायी scripts। |
| `src/styles.css`, `src/main.tsx` | Lab shell की styling और mock bootstrap; असली ऐप में अपने `main.tsx` व global CSS में `@import './themes/generated/themes.css';` जोड़ें। |

---

## 2. Backend Endpoints Contract (Python API)

Frontend का `src/themes/api-client.ts` तीन endpoints की अपेक्षा करता है। ये आकार `src/lab/mock-api/mockThemeApi.ts` और `src/themes/api-client.ts` से हूबहू मेल खाते हैं।

> **अनुमान**: सभी endpoints पर authenticated यूज़र की पहचान server-side session / JWT से होती है।

### 2.1 `GET /v1/themes`

वर्तमान यूज़र की सक्रिय थीम और सभी 11 थीम्स की सूची (server-computed `locked` flag के साथ) लौटाता है।

**Response `200 OK` (JSON):**
```json
{
  "current_theme_id": "midnight-rose",
  "themes": [
    {
      "id": "default",
      "name": "Default",
      "tier": "free",
      "sortOrder": 0,
      "palette": ["#17171c", "#22222b", "#9b8cff", "#f3f3f7"],
      "assets": {
        "hero": "/themes/default/hero.af1dbfa1a44a.svg",
        "wallpaper": "/themes/default/wallpaper.0edc8249d34b.svg",
        "frame": "/themes/default/frame.3eabd0639cb1.svg"
      },
      "effect": "none",
      "locked": false
    },
    {
      "id": "midnight-rose",
      "name": "Midnight Rose",
      "tier": "premium",
      "badge": "Top Pick",
      "sortOrder": 1,
      "palette": ["#12050c", "#2d0b1e", "#ff4da6", "#ff8fd1"],
      "assets": {
        "hero": "/themes/midnight-rose/hero.0d0aaa758916.webp",
        "heroSm": "/themes/midnight-rose/hero-sm.66d3838d7999.webp",
        "wallpaper": "/themes/midnight-rose/wallpaper.d151437ffcf7.svg",
        "frame": "/themes/midnight-rose/frame.0d268ca586eb.svg"
      },
      "effect": "petals",
      "locked": false
    }
  ]
}
```
> **नोट**: Backend चाहे तो `theme-collection/manifest.json` (या `src/themes/generated/manifest.json`) पढ़कर `id`/`tier` जान सकता है। `useTheme.ts` हर थीम के लिए `t.locked` और `current_theme_id` पढ़ता है; यदि `entitlement.status === 'expired'` हो या `current_theme_id` locked हो, तो server को खुद `current_theme_id: "default"` लौटाना चाहिए (client भी रक्षात्मक रूप से `default` पर fallback करता है)।

### 2.2 `PUT /v1/me/theme`

यूज़र की चुनी हुई थीम को database में सेव करता है।

**Request Body (JSON):**
```json
{
  "theme_id": "midnight-rose"
}
```

**Success Response `200 OK` (JSON):**
```json
{
  "theme_id": "midnight-rose"
}
```

**Error `403 Forbidden` (जब Plus न हो या expire हो गया हो और यूज़र premium थीम चुने):**
```json
{
  "code": "premium_required",
  "message": "Campus Crush Plus required"
}
```

**Error `422 Unprocessable Entity` (जब `theme_id` allow-list में न हो या अवैध format हो):**
```json
{
  "code": "unknown_theme",
  "message": "Unknown theme id"
}
```

**Allow-list (Python backend में exact 11 IDs):**
`default`, `midnight-rose`, `aurora-borealis`, `cobalt-rush`, `sakura-bloom`, `lavender-haze`, `champagne-noir`, `neon-circuit`, `solar-flare`, `arctic-pearl`, `ruby-velvet`.

### 2.3 `GET /v1/me/entitlement`

वर्तमान यूज़र का Campus Crush Plus entitlement लौटाता है।

**Response `200 OK` (Plus Active):**
```json
{
  "plan": "plus",
  "status": "active",
  "expires_at": "2027-01-01T00:00:00Z"
}
```

**Response `200 OK` (Free User):**
```json
{
  "plan": "free",
  "status": "active",
  "expires_at": null
}
```

**Response `200 OK` (Plus Expired):**
```json
{
  "plan": "free",
  "status": "expired",
  "expires_at": null
}
```

### 2.4 Frontend HTTP Adapter उदाहरण (**अनुमान**: `frontend/src/api/themeApi.ts`)

```ts
import {
  ThemeApiError,
  type ThemeApiClient,
  type ThemeEntitlement,
  type ThemesResponse,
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
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new ThemeApiError(
        res.status,
        typeof data.code === 'string' ? data.code : 'theme_api_error',
        typeof data.message === 'string' ? data.message : 'Request failed',
      );
    }
    return data as T;
  }

  return {
    getThemes: () => request<ThemesResponse>('/v1/themes'),
    setTheme: (themeId: string) =>
      request<{ theme_id: string }>('/v1/me/theme', {
        method: 'PUT',
        body: JSON.stringify({ theme_id: themeId }),
      }),
    getEntitlement: () => request<ThemeEntitlement>('/v1/me/entitlement'),
  };
}
```

---

## 3. सभी 27 CSS Tokens की पूरी सूची (`--cc-*`)

सभी tokens `src/themes/generated/themes.css` में `[data-theme="<id>"]` के तहत परिभाषित होते हैं।

### 3.1 मूल (Core) Tokens (14)

| Token | Default मान | मतलब और उपयोग |
|---|---|---|
| `--cc-bg` | `#17171c` | ऐप का मुख्य पेज बैकग्राउंड (और mobile status bar / `theme-color` का स्रोत) |
| `--cc-surface` | `#22222b` | प्राथमिक कार्ड, शीट, पोस्ट, और पैनल का बैकग्राउंड |
| `--cc-surface-2` | `#2d2d38` | सेकेंडरी सतह: input fields, modals, bottom sheets, chips, avatar बैकग्राउंड |
| `--cc-text` | `#f3f3f7` | मुख्य बॉडी टेक्स्ट और हेडिंग (WCAG AA ≥ 4.5:1 `--cc-bg` व `--cc-surface` पर जाँचा हुआ) |
| `--cc-text-muted` | `#c7c7d1` | उप-शीर्षक, timestamp, helper text, inactive nav labels |
| `--cc-accent` | `#9b8cff` | प्राथमिक थीम accent (highlights, active icons, focus outline, links) |
| `--cc-accent-gradient` | `linear-gradient(...)` | Accent gradient (active nav box, framed avatar ring, badges) |
| `--cc-cta-bg` | `#8d80ff` | मुख्य Call-to-Action बटन (`Explore Campus`, `Apply`, `Go Premium`, sent chat bubble) का बैकग्राउंड |
| `--cc-cta-text` | `#101019` | `--cc-cta-bg` के ऊपर टेक्स्ट रंग (WCAG AA ≥ 4.5:1 जाँचा हुआ) |
| `--cc-border` | `#514e64` | कार्ड, modal, input और divider की border |
| `--cc-glow` | `#9b8cff` | बाहरी हल्की glow (`box-shadow` / `drop-shadow`) और effects की चमक |
| `--cc-nav-active` | `#aa9cff` | Bottom navigation के सक्रिय टैब का रंग |
| `--cc-hero-image` | `url("/themes/.../hero.*")` | थीम का full-bleed hero artwork URL (`generate.mjs` द्वारा hashed) |
| `--cc-chat-wallpaper` | `url("/themes/.../wallpaper.*")` | चैट स्क्रीन का बैकग्राउंड वॉलपेपर URL (केवल Plus ON पर दिखाएँ, readability scrim के साथ) |

### 3.2 नए Surface व Hero-Card Tokens (13)

ये tokens गहरे (dark) और हल्के (light — जैसे `sakura-bloom`, `arctic-pearl`) दोनों प्रकार के hero backgrounds पर सटीक contrast व glassmorphism के लिए जोड़े गए हैं:

| Token | Default मान | मतलब और उपयोग |
|---|---|---|
| `--cc-on-hero` | `#f3f3f7` | Hero art के ऊपर मुख्य नाम/शीर्षक का रंग (हल्की थीम्स जैसे Sakura/Arctic पर गहरा रंग) |
| `--cc-on-hero-muted` | `#c7c7d1` | Hero art के ऊपर कॉलेज/उपशीर्षक का रंग |
| `--cc-wordmark` | `#f3f3f7` | Hero header pill में "Campus" शब्द का रंग |
| `--cc-wordmark-accent` | `#9b8cff` | Hero header pill में "Crush" शब्द का accent रंग |
| `--cc-crown-bg` | `transparent` | Header के Plus crown बटन का बैकग्राउंड |
| `--cc-crown-ring` | `transparent` | Header के Plus crown बटन की border/ring |
| `--cc-heart-bg` | `rgba(28, 26, 37, 0.72)` | गोल glass like/heart बटन का बैकग्राउंड |
| `--cc-heart-fg` | `#9b8cff` | गोल glass like/heart बटन के अंदर दिल का रंग |
| `--cc-heart-ring` | `#9b8cff` | गोल glass like/heart बटन की ring/border |
| `--cc-card-border` | `#867bd4` | बाहरी कार्ड की पतली border (solid color या linear-gradient दोनों सपोर्ट करता है) |
| `--cc-glass-bg` | `rgba(28, 25, 36, 0.71)` | Translucent glass panels/cards का बैकग्राउंड (`backdrop-filter: blur(...)` के साथ) |
| `--cc-nav-bar-bg` | `rgba(20, 20, 26, 0.95)` | Bottom navigation bar का बैकग्राउंड |
| `--cc-photo-ring` | `linear-gradient(...)` | प्रोफ़ाइल फ़ोटो के चारों ओर की चमकीली ring |

---

## 4. असली ऐप के Components को Tokens पर कैसे लाएँ

### 4.1 Hardcoded रंगों से Tokens की Mapping

| असली ऐप में मौजूदा CSS / Tailwind (**अनुमान**) | नया Token आधारित रूप |
|---|---|
| `bg-[#0f0f14]` / `bg-zinc-950` (पेज बैकग्राउंड) | `bg-[var(--cc-bg)]` |
| `bg-[#1a1a24]` / `bg-zinc-900` (कार्ड) | `bg-[var(--cc-surface)]` |
| `bg-[#242432]` / `bg-zinc-800` (input / modal / sheet) | `bg-[var(--cc-surface-2)]` |
| `text-white` / `text-zinc-100` (बॉडी टेक्स्ट) | `text-[var(--cc-text)]` |
| `text-zinc-400` / `text-gray-400` (muted टेक्स्ट) | `text-[var(--cc-text-muted)]` |
| `bg-pink-500 text-white` (प्राथमिक बटन) | `bg-[var(--cc-cta-bg)] text-[var(--cc-cta-text)]` |
| `border-white/10` / `border-zinc-700` | `border-[var(--cc-border)]` |
| Active bottom nav tab | `text-[var(--cc-nav-active)]` या `bg-[var(--cc-accent-gradient)]` |
| Glass header / translucent card | `bg-[var(--cc-glass-bg)] backdrop-blur-md` |
| Hero art के ऊपर नाम व कॉलेज | `text-[var(--cc-on-hero)]` और `text-[var(--cc-on-hero-muted)]` |
| Chat screen background (केवल Plus ON) | `backgroundImage: hasPlus ? 'var(--cc-chat-wallpaper)' : 'none'` + ऊपर `color-mix(in srgb, var(--cc-bg) 58%, transparent)` scrim |
| Profile Avatar Frame (केवल Plus ON) | `showFrame={hasPlus}` + `theme.assets?.frame` overlay (error पर hide fallback के साथ) |

> **Tailwind v4 टिप**: अपनी global CSS में `@import './themes/generated/themes.css';` जोड़ने के बाद `@theme inline { --color-cc-bg: var(--cc-bg); --color-cc-surface: var(--cc-surface); ... }` लिखने पर `bg-cc-surface`, `text-cc-text` जैसी सीधी Tailwind utility classes मिल जाएँगी।

### 4.2 कौन से रंग Brand-Fixed रहेंगे (इन्हें थीम token से **न** बदलें)

1. **मुख्य App Brand Logo / App Icon (स्टोर/स्प्लैश)**: ब्रांड पहचान बनाए रखने के लिए fixed रखें (जब तक किसी विशेष थीम में intentional wordmark accent न चाहिए हो)।
2. **Campus Crush Plus का सुनहरा Crown (`#ffe885` → `#f8c232` → `#d98e12`)**: Plus tier की पहचान सभी 11 थीम्स पर एक जैसी सुनहरी रहे।
3. **Semantic Status रंग**: Error (`#ef4444` लाल), Success (`#22c55e` हरा), Warning (`#f59e0b` पीला), Online dot (`#22c55e`), और Verified badge — ये हमेशा स्पष्ट और समान रहें।
4. **यूज़र मीडिया / फ़ोटो**: यूज़र की अपलोड की हुई फ़ोटो या चैट मीडिया पर कभी थीम tint न लगाएँ।

---

## 5. Capacitor और मोबाइल (Android & iOS)

### 5.1 Status Bar का रंग (`@capacitor/status-bar`)

`ThemeProvider.tsx` वेब और PWA के लिए `<meta name="theme-color">` अपडेट करता है, लेकिन **Capacitor के native Android/iOS WebView में `<meta name="theme-color">` काम नहीं करता**। इसके लिए असली ऐप में `@capacitor/status-bar` इंस्टॉल करें और थीम बदलने पर status bar sync करें:

```bash
npm install @capacitor/status-bar
npx cap sync
```

**उदाहरण Hook (**अनुमान**: `frontend/src/hooks/useCapacitorStatusBar.ts`):**
```ts
import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useThemeContext } from '@/themes/ThemeProvider';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55;
}

export function useCapacitorStatusBar() {
  const { theme } = useThemeContext();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const bg = getComputedStyle(document.documentElement)
      .getPropertyValue('--cc-bg')
      .trim();
    if (!bg) return;

    const lightBg = isLightHex(bg);
    // Capacitor में Style.Light = गहरे icons (हल्के बैकग्राउंड के लिए)
    // Style.Dark = सफ़ेद icons (गहरे बैकग्राउंड के लिए)
    void StatusBar.setStyle({ style: lightBg ? Style.Light : Style.Dark });
    if (Capacitor.getPlatform() === 'android' && /^#[0-9a-f]{6}$/i.test(bg)) {
      void StatusBar.setBackgroundColor({ color: bg });
    }
  }, [theme.id]);
}
```
> **नोट**: `sakura-bloom` या `arctic-pearl` जैसी हल्की थीम्स पर यदि `--cc-bg` गहरा है (या भविष्य में हल्का किया जाए), तो `isLightHex(bg)` स्वतः सही status bar icon contrast चुन लेगा।

### 5.2 Safe Area Insets (Notch / Dynamic Island / Gesture Bar)

1. असली ऐप के `index.html` के viewport meta में `viewport-fit=cover` रखें:
   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
   ```
2. टॉप हेडर और बॉटम नैव बार में `padding-top: env(safe-area-inset-top);` और `padding-bottom: env(safe-area-inset-bottom);` इस्तेमाल करें ताकि कंटेंट notch या iOS home indicator के नीचे न कटे।

### 5.3 थीम Assets की Bundling (Offline-First)

- `public/themes/` के सभी hashed WebP और SVG असेट्स Vite build (`npm run build`) के समय `dist/themes/` में कॉपी होते हैं।
- `npx cap sync` चलाने पर ये सीधे Android APK (`android/app/src/main/assets/public/themes/`) और iOS IPA (`ios/App/App/public/themes/`) के अंदर bundle हो जाते हैं।
- **फायदा**: थीम बदलने पर कोई बाहरी CDN/network request नहीं होती, थीम instant लगती है, और offline भी 100% चलती है।
- **बजट नियंत्रण**: `npm run validate` पहले से hero WebP ≤ 150 KB और wallpaper WebP ≤ 200 KB की सीमा जाँचता है, ताकि APK/IPA का आकार न बढ़े।

---

## 6. No-Flash Inline Script और CSP (`index.html`)

### 6.1 No-Flash Inline Script

असली ऐप के `frontend/index.html` के `<head>` में (CSS/JS से पहले) यह exact inline script जोड़ें ताकि reload पर एक फ्रेम के लिए भी गलत थीम न चमके:

```html
<script>
  (function () {
    var allow = [
      'default',
      'midnight-rose',
      'aurora-borealis',
      'cobalt-rush',
      'sakura-bloom',
      'lavender-haze',
      'champagne-noir',
      'neon-circuit',
      'solar-flare',
      'arctic-pearl',
      'ruby-velvet',
    ];
    var id = 'default';
    try {
      var raw = localStorage.getItem('cc-theme-id');
      if (typeof raw === 'string' && raw.length > 0 && raw.length <= 32 && allow.indexOf(raw) !== -1) {
        id = raw;
      }
    } catch (e) {}
    document.documentElement.setAttribute('data-theme', id);
  })();
</script>
```

### 6.2 Content-Security-Policy (CSP)

वेब डिप्लॉयमेंट (reverse proxy / CDN header) के लिए अनुशंसित CSP:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-<COMPUTE_INLINE_SCRIPT_SHA256>'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://<YOUR_PYTHON_API_ORIGIN>; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
```

- `<COMPUTE_INLINE_SCRIPT_SHA256>` को अपने build/deploy मशीन पर `<script>` और `</script>` के बीच के exact टेक्स्ट का SHA-256 base64 निकालकर भरें।
- **Capacitor नोट**: Android (`https://localhost`) और iOS (`capacitor://localhost`) WebView में `connect-src` में अपने Python backend का HTTPS origin शामिल रखें।

---

## 7. Premium (Campus Crush Plus) का नियम — Server-Authoritative

1. **Server ही अंतिम निर्णय लेगा**:
   - `PUT /v1/me/theme` पर Python backend को हर बार DB से यूज़र का सक्रिय Plus entitlement जाँचना होगा। यदि Plus नहीं है या expire हो चुका है और `theme_id` की tier `'premium'` है, तो **हमेशा `403 { "code": "premium_required" }`** लौटाएँ।
   - `GET /v1/themes` पर server ही हर थीम के लिए `locked: true/false` भेजेगा, और यदि यूज़र का Plus expire हो गया हो, तो `current_theme_id` को `'default'` पर reset करके लौटाएगा।
2. **Client केवल UI और Preview के लिए मानेगा**:
   - `useTheme.ts` mount पर server से सत्य लाता है (`refreshFromServer()` — server हमेशा `localStorage` पर जीतता है)।
   - Client के `localStorage` या DevTools में बदलाव करने से कभी backend पर premium थीम save नहीं हो सकती।
3. **Plus OFF पर Client-Side Feature Gating**:
   - `ThemePicker`: locked थीम्स पर केवल **Preview** (कोई `Apply` बटन नहीं, केवल `Go Premium` + `Cancel Preview`)।
   - **Chat Wallpaper**: बंद (`backgroundImage: 'none'`)।
   - **Profile Frame**: बंद (`showFrame={false}`)।
   - **Animated Effects**: `<EffectLayer enabled={hasPlus} reduceEffects={reduceEffects} />` बंद।

---

## 8. बचे हुए Placeholder असेट और Mock पर टिकी चीज़ें

### 8.1 Placeholder असेट की सटीक सूची

| थीम ID | `hero` | `hero-sm` | `wallpaper` | `frame` | अन्य नोट |
|---|---|---|---|---|---|
| `default` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | `theme.json` में neutral रंग हैं (`REPLACE with real app colours in clone stage`) |
| `midnight-rose` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `aurora-borealis` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `cobalt-rush` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` जोड़ना बाकी |
| `sakura-bloom` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` जोड़ना बाकी |
| `lavender-haze` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `champagne-noir` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `neon-circuit` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` जोड़ना बाकी |
| `solar-flare` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |
| `arctic-pearl` | **Placeholder SVG** (`hero.svg`) | नहीं | **Placeholder SVG** | **Placeholder SVG** | असली `hero.webp` + `hero-sm.webp` जोड़ना बाकी |
| `ruby-velvet` | तैयार (`hero.webp`) | तैयार (`hero-sm.webp`) | **Placeholder SVG** | **Placeholder SVG** | — |

> जब भी कोई नया `hero.webp`, `wallpaper.webp`, या `frame.svg` जोड़ें: उसे `theme-collection/themes/<id>/` में रखें, `theme.json` के `assets` अपडेट करें, और `npm run validate && npm run generate && npm run contrast && npm run check:security` चलाएँ।

### 8.2 अभी Mock पर टिकी हुई चीज़ें (असली ऐप में बदलनी हैं)

1. **`MockThemeApi` (`src/lab/mock-api/mockThemeApi.ts`)**: इसे हटाकर Section 2.4 वाले असली `createHttpThemeApiClient` से `<ThemeProvider apiClient={themeApi}>` को जोड़ें।
2. **`"Go Premium"` Placeholder Modal (`src/themes/ThemePicker/ThemePicker.tsx`)**: अभी `"Campus Crush Plus जल्द आ रहा है"` दिखाता है। असली ऐप में `onGoPremium` को असली Plus checkout / IAP paywall route से जोड़ें (और चाहें तो placeholder modal हटाएँ)।
3. **`DevPanel.tsx` (`?dev=1`)**: केवल lab में है; असली ऐप में इसे कॉपी/माउंट न करें।
4. **Profile Avatar & Sample Data (`src/lab/PhoneCard.tsx`, `src/lab/ProfileAvatar.tsx`)**: असली ऐप के अपने यूज़र डेटा और Avatar component से जोड़ें।

---

## 9. CTO Integration Checklist (क्रमवार)

- [ ] **1. Pack कॉपी करें**: `src/themes/`, `theme-collection/` (`reference/` और `palette-samples.json` छोड़कर), `public/themes/`, और 6 pack scripts (`validate`, `generate`, `contrast`, `check-pack-imports`, `check-security`, `optimize-images`) को असली ऐप में कॉपी करें। सुनिश्चित करें कि `src/lab/` और `public/lab-temp/` कॉपी न हों।
- [ ] **2. `default` थीम के असली रंग डालें**: `theme-collection/themes/default/theme.json` में अपने असली Campus Crush ऐप के default रंग भरें, फिर `npm run validate && npm run generate && npm run contrast` चलाएँ।
- [ ] **3. Global CSS और `index.html` जोड़ें**: अपनी मुख्य CSS में `@import './themes/generated/themes.css';` जोड़ें, और `index.html` के `<head>` में Section 6.1 की no-flash inline script + `viewport-fit=cover` जोड़ें।
- [ ] **4. Python Backend Endpoints बनाएँ**: `GET /v1/themes`, `PUT /v1/me/theme` (`200` / `403 premium_required` / `422 unknown_theme`), और `GET /v1/me/entitlement` को Section 2 के exact JSON आकार के साथ लागू करें और server-side Plus check enforce करें।
- [ ] **5. `ThemeProvider` व `ThemeErrorBoundary` माउंट करें**: ऐप के root में `<ThemeErrorBoundary><ThemeProvider apiClient={httpThemeApi}>...</ThemeProvider></ThemeErrorBoundary>` लगाएँ।
- [ ] **6. Settings/Appearance स्क्रीन में `ThemePicker` जोड़ें**: `onGoPremium` को असली Campus Crush Plus paywall/IAP से जोड़ें और `Reduce effects` toggle दें।
- [ ] **7. Premium Surfaces पर Gating लगाएँ**: Chat स्क्रीन में `hasPlus` पर `--cc-chat-wallpaper` + readability scrim, Profile avatar में `hasPlus` पर `theme.assets?.frame`, और Home/Profile पर `<EffectLayer effect={theme.effect} enabled={hasPlus} reduceEffects={reduceEffects} />` लगाएँ।
- [ ] **8. Existing Components को `--cc-*` Tokens पर लाएँ**: Section 4 की mapping से hardcoded colors हटाएँ और brand-fixed रंग सुरक्षित रखें।
- [ ] **9. Capacitor Status Bar और Native Sync जोड़ें**: `@capacitor/status-bar` से `useCapacitorStatusBar()` चलाएँ, `npm run build && npx cap sync` करें, और Android + iOS पर dark व light दोनों थीम्स (जैसे `midnight-rose`, `sakura-bloom`, `arctic-pearl`) जाँचें।
- [ ] **10. CSP और CI Gates चालू करें**: Inline script का SHA-256 hash निकालकर CSP header सेट करें और CI में `npm run validate`, `npm run generate:check`, `npm run contrast`, `npm run check:pack-imports`, `npm run check:security`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` जोड़ें।
- [ ] **11. बचे हुए Placeholder Assets बदलें**: 5 बाकी `hero.webp`, 11 `wallpaper`, और 11 `frame` के अंतिम artwork आने पर `theme-collection/themes/<id>/` में डालकर `npm run generate` चलाएँ।
