# Videep Mobile Ecosystem — Phase 2: Component Architecture & Design System

**Document Reference:** `DOC-VIDEEP-MOB-P2-03`  
**System:** Atomic & Composite Component Architecture & Design Tokens  
**Target Mobile App Location:** `software/mobile-app/`  
**Framework:** React Native + NativeWind v4 (Tailwind CSS) + Lucide Icons  
**Date:** November 2026  

---

## 1. Component Hierarchy & Atomic Design

The mobile component architecture follows the **Atomic Design Methodology**, decomposed into three tiers:
1. **Atoms**: Raw UI primitives (Buttons, Inputs, Badges, Typographic Text, Dividers).
2. **Molecules**: Combined controls (Form Input with Label & Error, Search Bar, Stat Value Chip, Voltage Measurement Pair).
3. **Organisms / Composite Widgets**: Complete domain business blocks (LeadCard, SurveySectionAccordion, PhotoUploadGrid, QuotationBOMTable, ApprovalActionSheet).

```mermaid
graph TD
    subgraph Atoms ["1. Atoms (Primitives)"]
        A1[Button]
        A2[TextInput]
        A3[Badge / Pill]
        A4[Typography]
        A5[Icon]
        A6[Card Surface]
    end

    subgraph Molecules ["2. Molecules (Controls)"]
        M1[FormGroup]
        M2[VoltageInput]
        M3[ProximityChip]
        M4[PhotoThumbnail]
        M5[SearchBar]
        M6[SyncPill]
    end

    subgraph Organisms ["3. Organisms (Business Widgets)"]
        O1[LeadCard]
        O2[JobCard]
        O3[SurveyAccordion]
        O4[PhotoUploadGrid]
        O5[QuotationBOMSummary]
        O6[ApprovalActionBar]
    end

    A1 & A2 --> M1
    A2 & A4 --> M2
    A3 & A5 --> M3
    A5 & A6 --> M4
    
    M1 & M2 --> O3
    M3 & A6 & A1 --> O1 & O2
    M4 & A1 --> O4
    A6 & A4 --> O5
    A1 & A3 --> O6
```

---

## 2. Atomic Component Specifications

### 2.1 `Button`
- **Variants**:
  - `primary`: Background `#F59E0B` (Solar Amber), Text `#0B192C` (Navy), Pressed `#D97706`.
  - `secondary`: Background `#0B192C` (Deep Navy), Text `#FFFFFF` (White), Pressed `#1B3D5E`.
  - `outline`: Border `1.5pt` `#CBD5E1`, Background `#FFFFFF`, Text `#0F172A`.
  - `destructive`: Background `#EF4444` (Rose), Text `#FFFFFF`.
  - `ghost`: Transparent background with `#64748B` text.
- **Sizes**:
  - `lg`: Height `52pt` (Primary form actions, sign in).
  - `md`: Height `44pt` (Card actions, dialog buttons; strictly satisfies $44\text{pt}$ touch minimum).
  - `sm`: Height `36pt` (Micro header actions, chips).
- **Properties**: `title`, `onPress`, `variant`, `size`, `loading` (shows spinner), `disabled`, `iconLeft`, `iconRight`.

### 2.2 `TextInput` & `FormGroup`
- **States**: `default`, `focused` (rings `#F59E0B`), `error` (borders `#EF4444`), `disabled`.
- **Dimensions**: Height `48pt`, Border radius `8pt` (`rounded-lg`), Padding horizontal `14pt`.
- **Accessibility**: Explicit label association, clear error message rendering, floating optional/mandatory indicator.

### 2.3 `Badge` / `StatusPill`
- **Color Mappings**:
  - `NEW`: Background `#E0F2FE`, Text `#0369A1` (Light Blue)
  - `ASSIGNED` / `CONTACTED`: Background `#FEF3C7`, Text `#92400E` (Amber)
  - `QUALIFIED` / `OPPORTUNITY`: Background `#EEF2FF`, Text `#4338CA` (Indigo)
  - `WON` / `COMPLETED`: Background `#DCFCE7`, Text `#15803D` (Emerald)
  - `LOST` / `CANCELLED`: Background `#FEE2E2`, Text `#B91C1C` (Rose)
  - `HOT`: Background `#FEE2E2`, Text `#DC2626` (Red Bold)
  - `WARM`: Background `#FEF3C7`, Text `#D97706` (Orange Bold)
  - `COLD`: Background `#F1F5F9`, Text `#475569` (Slate)

---

## 3. Composite Domain Business Widgets

### 3.1 `LeadCard` Component
```typescript
interface LeadCardProps {
  lead: Lead;
  onPress: () => void;
  onCallPress: () => void;
  onNavigatePress: () => void;
  userRole: 'ADMIN' | 'TECHNICAL';
}
```
- **Visual Composition**:
  - Top row: Lead Number (`LD-2026-XXXX`), Temperature Pill (`HOT`/`WARM`/`COLD`), Estimated Value (`₹X,XX,XXX`).
  - Middle row: Customer Contact Person Name (bold 16pt), Company/Site Name, City Location Chip.
  - Progress strip: Status pills for `P2: Sales Order` and `P3: Site Survey` (`NOT_STARTED` / `DRAFT` / `COMPLETED`).
  - Bottom action bar: 1-tap Phone Call button, 1-tap Navigation button, Arrow indicator to Job Hub.

### 3.2 `VoltageInputGroup` (Electrical Survey Module)
- **Props**:
  - `voltageRN`, `voltageYN`, `voltageBN`, `voltageNE`
  - `onChange: (field: string, value: string) => void`
- **Features**:
  - Enforces numeric keypad with decimal support.
  - Neutral-to-Earth ($V_{NE}$) dynamic safety badge:
    - If value $< 3.0\text{V} \to$ Displays checkmark: *"Optimal Earthing ($V_{NE} < 3V$)"*.
    - If value $\ge 3.0\text{V} \to$ Displays warning: *"High Neutral-to-Earth Voltage: Earth pit restoration required"*.
  - Strict Non-Invention Rule: Leaves input blank if untouched by surveyor.

### 3.3 `PhotoUploadTile` Component
- **Props**:
  - `categoryKey`: `'ROOF_PANO'` | `'SHADING'` | `'METER_BOARD'` | `'INVERTER_WALL'` | `'EARTHING'`
  - `title`: string (e.g., "1. Rooftop Panorama (North-South)")
  - `photoUri`?: string
  - `uploadStatus`: `'EMPTY'` | `'LOCAL_SAVED'` | `'UPLOADING'` | `'SYNCED'` | `'ERROR'`
  - `onCapturePress`: () => void
  - `onRetakePress`: () => void
  - `onViewFullPress`: () => void
- **Features**:
  - Empty state displays high-contrast dashed container with camera icon and *"Tap to Capture"*.
  - Captured state displays thumbnail with compression indicator (`~420 KB`) and cloud sync status checkmark.

### 3.4 `QuotationBOMSummary` Component
- **Props**:
  - `items`: QuotationLineItem[]
  - `subtotal`, `discount`, `taxableAmount`, `taxAmount`, `grandTotal`
  - `subsidyAmount`?: number
- **Features**:
  - Renders compact line items with SKU, unit price, quantity, and line total.
  - Automatically breaks out the **70:30 Solar Composite GST** ($13.8\%$ total: $6.9\%$ CGST + $6.9\%$ SGST).
  - Displays customer net cost after MNRE PM Surya Ghar subsidy deduction.

---

## 4. Design System Tokens & Style Guide

### 4.1 Color Tokens Table
```typescript
export const colors = {
  brand: {
    amber500: '#F59E0B',  // Primary Solar Accent
    amber600: '#D97706',  // Pressed / High Contrast
    amber100: '#FEF3C7',  // Soft Amber Background
    navy900:  '#0B192C',  // Primary Navy Header / Brand
    navy800:  '#1B3D5E',  // Dark Surface Container
    slate900: '#0F172A',  // Dominant Text
    slate500: '#64748B',  // Muted Label / Caption
    slate200: '#E2E8F0',  // Surface Borders & Dividers
    slate50:  '#F8FAFC',  // Screen Background
    white:    '#FFFFFF',  // Card Backgrounds
  },
  status: {
    emerald:  '#10B981',  // Success / Completed / Won
    amber:    '#F59E0B',  // Warning / In Progress / Warm
    rose:     '#EF4444',  // Error / Danger / Lost
    indigo:   '#6366F1',  // Qualified / Action Ready
    blue:     '#2563EB',  // In Transit / Active Call
  }
};
```

### 4.2 Elevation & Shadow Tokens
- `elevation-sm`: iOS shadow opacity `0.05`, radius `2pt`, Android elevation `1` (Standard cards).
- `elevation-md`: iOS shadow opacity `0.10`, radius `6pt`, Android elevation `3` (Floating Action Buttons).
- `elevation-lg`: iOS shadow opacity `0.15`, radius `12pt`, Android elevation `6` (Bottom sheets, Modals).
