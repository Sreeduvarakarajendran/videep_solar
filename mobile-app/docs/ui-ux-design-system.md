# Videep Business Ecosystem — Phase 1: Mobile UI/UX Design System Specification

**Document Reference:** `DOC-VIDEEP-MOB-07`  
**System:** Mobile Design Tokens & Component Styling Specification  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Design Engine:** NativeWind v4 (Tailwind CSS for React Native)  
**Visual Lineage:** Extracted directly from desktop `tailwind.config.js` and `src/index.css`  

---

## 1. Design Philosophy & Brand Identity

The Videep Solar Systems mobile application provides a seamless visual transition from the production desktop software. The interface is engineered around an **Enterprise Solar Aesthetic**: clean white surfaces, deep midnight navy headers, energetic solar amber accents, and high-contrast status signifiers designed for outdoor visibility under direct sunlight.

---

## 2. Color Palette & Token Specifications

Extracted directly from [tailwind.config.js](file:///Users/suziesree/Documents/software/tailwind.config.js#L31-L91) and [src/index.css](file:///Users/suziesree/Documents/software/src/index.css#L5-L42):

### 2.1 Core Brand Colors

| Token Name | Hex Code | Tailwind / NativeWind Class | Visual Role / Usage |
| :--- | :---: | :--- | :--- |
| **Solar Amber 500** | `#F59E0B` | `bg-solar-500` / `text-solar-500` | **Primary Brand Accent**: CTAs, active highlights, solar badges |
| **Solar Amber 600** | `#D97706` | `bg-solar-600` / `text-solar-600` | Pressed button state, high-contrast borders |
| **Solar Amber 100** | `#FEF3C7` | `bg-solar-100` / `text-solar-800` | Warm badge backgrounds, warning highlights |
| **Solar Amber 50** | `#FFFBEB` | `bg-solar-50` | Card active background tint |
| **Navy 900** | `#0B192C` | `bg-navy-900` / `text-navy-900` | **Primary Brand Header**: Navigation bar, dark surface headers |
| **Navy 800** | `#1B3D5E` | `bg-navy-800` | Secondary dark containers, modals |
| **Slate 900** | `#0F172A` | `text-slate-900` | Primary high-contrast body typography |
| **Slate 500** | `#64748B` | `text-slate-500` | Subtitles, helper text, input placeholders |
| **Slate 200** | `#E2E8F0` | `border-slate-200` | Standard divider and card outline border |
| **Slate 50** | `#F8FAFC` | `bg-slate-50` | **Global Screen Background** |
| **Pure White** | `#FFFFFF` | `bg-white` | Primary card, modal, and bottom sheet background |

### 2.2 Functional & Status Accents

| Status Concept | Hex Code | Token Class | Typical Solar Context |
| :--- | :---: | :--- | :--- |
| **Success / Won** | `#10B981` | `emerald-500` | Deal Won, Live Service, Survey Completed, Net-Meter Active |
| **Warning / Pending** | `#F59E0B` | `amber-500` | Warm Lead, Phase 2 Pending, Awaiting Technical Survey |
| **Danger / Lost** | `#EF4444` | `rose-500` | Deal Lost, Overdue Follow-up, Earthing Resistance High |
| **Information / Active** | `#2563EB` | `blue-600` | Assigned Lead, In Transit Dispatch, Information Banner |
| **Qualified / Staged** | `#6366F1` | `indigo-500` | Qualified Lead, Feasibility Approved |

---

## 3. Typography Scale & Hierarchy

The mobile application utilizes the system sans-serif font stack (SF Pro on iOS, Roboto on Android, or Google Sans via Expo font loading).

| Level | Size (pt/px) | Weight | Line Height | Usage |
| :--- | :---: | :---: | :---: | :--- |
| **Display Header** | 28 | Bold (700) | 34 | Top dashboard greeting, modal titles |
| **Screen Title** | 22 | Bold (700) | 28 | Screen header, active customer name |
| **Section Header** | 18 | Semi-Bold (600) | 24 | Form section headers, accordion headers |
| **Card Title** | 16 | Semi-Bold (600) | 22 | Lead Name, Equipment model title |
| **Body Regular** | 14 | Regular (400) | 20 | Form input values, card details, descriptions |
| **Body Medium** | 14 | Medium (500) | 20 | Table cells, button labels |
| **Caption / Meta** | 12 | Regular (400) | 16 | Timestamps, consumer number chips, helpers |
| **Micro Badge** | 11 | Bold (700) | 14 | Status pills (e.g., "HOT", "P2: DONE") |

---

## 4. Spacing, Layout & Touch Target Tokens

Based on the standard **8-Point Spacing Grid**:

```
4pt   -> Spacing 1  (micro gap between badge icon and text)
8pt   -> Spacing 2  (padding inside small chips and badges)
12pt  -> Spacing 3  (horizontal padding in input fields)
16pt  -> Spacing 4  (standard screen horizontal gutter & card padding)
20pt  -> Spacing 5  (spacing between form groups)
24pt  -> Spacing 6  (spacing between major screen sections)
32pt  -> Spacing 8  (vertical header breathing room)
```

### 4.1 Accessibility Touch Target Standard
- **Minimum Interactive Target Size**: **$$44 \times 44\text{ pt}$$** (enforced on all buttons, icons, checkboxes, and table rows to prevent missed taps while engineers wear gloves or operate outdoors).
- **Border Radii**:
  - `rounded-lg`: `8pt` (Standard cards and form inputs).
  - `rounded-xl`: `12pt` (Bottom sheet containers, major KPI blocks).
  - `rounded-full`: `9999pt` (Badges, action pills, circular avatar icons).

---

## 5. Mobile Component Patterns

### 5.1 Solar Lead Card Component
```
+--------------------------------------------------------------+
| [HOT] LD-2026-0042                           [Rs 4,50,000]   |
| Vinothkumar Thangavel                                        |
| SF No 30, Emerald City, Coimbatore                           |
| [P2: Completed]  [P3: Survey Pending]                        |
|--------------------------------------------------------------|
| [ Call (Dialer) ]      [ WhatsApp ]       [ Open Survey -> ] |
+--------------------------------------------------------------+
```
- **Styling**: Background `#FFFFFF`, Border `#E2E8F0`, Elevation shadow `shadow-sm`, Padding `16pt`.
- **Status Pills**: Border radius `9999px`, padding horizontal `8pt`, vertical `2pt`.

### 5.2 Floating Bottom Sheet (Action & Conflict Resolution)
- **Container**: Elevated from bottom with backdrop blur/darkening overlay (`rgba(0,0,0,0.5)`).
- **Handle**: Gray pill (`#CBD5E1`) centered at top, width `36pt`, height `4pt`.
- **Usage**: Conflict resolution picker, fast status update, engineer assignment selector.

### 5.3 Form Input Controls (With Sunlight High-Contrast)
- **Container**: White background, 1.5pt border in `#CBD5E1` (focus state: `#F59E0B` solar amber ring).
- **Label**: Font size 13pt, semi-bold `#1E293B` with explicit mandatory asterisk (`*` in red `#EF4444`).
- **Keyboard Handling**: Wrapped in `KeyboardAvoidingView` with `ScrollView` to prevent keyboard occlusion during survey data entry.

---

## 6. NativeWind Tailwind Configuration for Mobile

```javascript
// software/mobile-app/tailwind.config.js
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        solar: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        navy: {
          50: '#f0f5fa',
          100: '#e1ebf4',
          800: '#1b3d5e',
          900: '#0b192c',
        }
      }
    },
  },
  plugins: [],
};
```

