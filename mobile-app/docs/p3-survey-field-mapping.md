# Videep Mobile Ecosystem: P3 Site Survey Field Mapping & Validation Specification

**Document Reference**: `software/mobile-app/docs/p3-survey-field-mapping.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, QA Engineers, Field Operations  
**Status**: Verified against `SiteSurveyChecklistModal.tsx` & `src/types/crm.types.ts`  

---

## 1. Architectural Principles & Non-Invention Rule

The Site Survey Form (Phase 3) is the critical engineering bridge between initial sales qualification and solar proposal generation. 

### Core Rules for Mobile Implementation:
1. **Strict Non-Invention Rule**:
   - Telemetry, voltages, physical cable lengths, structural dimensions, and roof tilt angles **MUST NEVER BE INVENTED OR PRE-FILLED WITH GUESSES**.
   - If a measurement was not physically taken on-site, the field must remain empty or explicitly marked as unmeasured.
2. **Deterministic Autofill**:
   - The mobile app must automatically populate customer identity, consumer numbers, tariff codes, and previously agreed capacity from P2 (`salesOrderForm`) and Discom extracted PDF data (`serviceDetailsPdf.extractedData`).
   - Fields populated from P2 / PDF remain editable by the technician if physical site conditions differ from billing records.
3. **Safety Telemetry Validation**:
   - Earth-pit resistance and neutral-to-earth potential ($V_{NE}$) must adhere to the Indian Electricity Rules & MNRE Guidelines ($V_{NE} < 3.0\,\text{V}$). Any value $\ge 3.0\,\text{V}$ must trigger a critical UI warning card.

---

## 2. Comprehensive Field Mapping Matrix

### TAB 1: General & EB Connection Information

| Field Label (Desktop UI) | Interface Key (`SiteSurveyChecklistData`) | Data Type | Autofill Preload Source | Mandatory (Submit) | Mobile UI Component | Firestore Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Survey Date** | `date` | `string` (YYYY-MM-DD) | Current Date / `existing.date` | Yes | DatePicker Modal | `leads/{id}.siteSurveyChecklist.date` |
| **Site Location / Town** | `location` | `string` | `pdf.section` \|\| `lead.city` | Yes | TextInput | `leads/{id}.siteSurveyChecklist.location` |
| **District** | `district` | `string` | `pdf.region` \|\| `lead.city` | Yes | TextInput | `leads/{id}.siteSurveyChecklist.district` |
| **Latitude** | `latitude` | `string` (float) | `lead.surveyDetails.siteLatitude` | Optional | GPS Auto-Capture Button | `leads/{id}.siteSurveyChecklist.latitude` |
| **Longitude** | `longitude` | `string` (float) | `lead.surveyDetails.siteLongitude` | Optional | GPS Auto-Capture Button | `leads/{id}.siteSurveyChecklist.longitude` |
| **Surveyor Name** | `surveyorName` | `string` | `lead.technicalEngineerName` \|\| `user.name` | Yes | TextInput (prefilled) | `leads/{id}.siteSurveyChecklist.surveyorName` |
| **Customer Name** | `customerName` | `string` | `p2.customerName` \|\| `lead.contactPerson` | Yes | TextInput | `leads/{id}.siteSurveyChecklist.customerName` |
| **Contact Number** | `contactNumber` | `string` (10 digits) | `p2.customerContactNumber` \|\| `lead.phone` | Yes | Numeric Keypad | `leads/{id}.siteSurveyChecklist.contactNumber` |
| **Installation Address** | `address` | `string` | `p2.billingAddress` \|\| `lead.address` | Yes | Multiline TextInput | `leads/{id}.siteSurveyChecklist.address` |
| **Billing Address** | `billingAddress` | `string` | `p2.billingAddress` \|\| `lead.address` | Optional | Multiline TextInput | `leads/{id}.siteSurveyChecklist.billingAddress` |
| **Email Address** | `mailId` | `string` | `lead.email` | Optional | Email Keypad | `leads/{id}.siteSurveyChecklist.mailId` |
| **TNEB Consumer Number** | `consumerNo` | `string` (12 digits) | `pdf.consumerNumber` \|\| `p2.tnebConsumerNumber` | Yes | Numeric Keypad | `leads/{id}.siteSurveyChecklist.consumerNo` |
| **EB Registered Mobile** | `ebRegisteredMobileNo` | `string` (10 digits) | `p2.tnebRegisteredMobileNumber` \|\| `lead.phone` | Optional | Numeric Keypad | `leads/{id}.siteSurveyChecklist.ebRegisteredMobileNo` |
| **Sanctioned Load** | `sanctionedLoad` | `string` | `pdf.sanctionedLoad` \|\| `p2.ebSanctionedLoadAndPhase` | Yes | TextInput | `leads/{id}.siteSurveyChecklist.sanctionedLoad` |
| **Existing EB Phase** | `existingEbPhase` | `string` | `pdf.phase` (1 or 3 Phase) | Yes | Dropdown (`Single Phase` / `3 Phase`) | `leads/{id}.siteSurveyChecklist.existingEbPhase` |
| **Tariff Code** | `tariffCode` | `string` | `pdf.tariffCode` \|\| `p2.tariffCode` | Yes | TextInput (default: `LA1A / Domestic`) | `leads/{id}.siteSurveyChecklist.tariffCode` |
| **Distribution Circle** | `circle` | `string` | `pdf.circle` | Optional | TextInput | `leads/{id}.siteSurveyChecklist.circle` |
| **Existing EB Name** | `existingEbName` | `string` | `pdf.consumerName` \|\| `p2.tnebConsumerName` | Yes | TextInput | `leads/{id}.siteSurveyChecklist.existingEbName` |
| **Proposed Plant Capacity** | `proposedPlantCapacity` | `string` (e.g. `4.3 kW`) | `p2.solarPlantCapacity` \|\| `lead.capacityKw` | **MANDATORY** | Capacity Stepper / TextInput | `leads/{id}.siteSurveyChecklist.proposedPlantCapacity` |
| **Name Transfer Needed?** | `nameTransfer` | `'Yes' \| 'No' \| ''` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.nameTransfer` |
| **Load Enhancement?** | `loadEnhancement` | `'Yes' \| 'No' \| ''` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.loadEnhancement` |
| **HT Line Crossing Site?** | `htLine` | `'Yes' \| 'No' \| ''` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.htLine` |
| **EB Phase Enhancement?** | `ebPhaseEnhancement` | `'Yes' \| 'No' \| ''` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.ebPhaseEnhancement` |
| **Recent Property Tax Receipt?**| `propertyTaxRecent` | `'Yes' \| 'No' \| ''` | Default: `'Yes'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.propertyTaxRecent` |
| **Sale Deed Available?** | `saleDeed` | `'Yes' \| 'No' \| ''` | Default: `'Yes'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.saleDeed` |

---

### TAB 2: Electrical Information & Safety Telemetry

| Field Label (Desktop UI) | Interface Key (`SiteSurveyChecklistData`) | Data Type | Non-Invention Rule | Safety Validation Threshold | Mobile UI Component | Firestore Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R-Phase to Neutral Voltage** | `voltageRN` | `string` (e.g. `230 V`) | Must be physically measured with multimeter | Valid range: $200\,\text{V} - 250\,\text{V}$ | Numeric input + `V` suffix | `leads/{id}.siteSurveyChecklist.voltageRN` |
| **Y-Phase to Neutral Voltage** | `voltageYN` | `string` (e.g. `230 V`) | Must be physically measured with multimeter | Valid range: $200\,\text{V} - 250\,\text{V}$ (or N/A for 1-Phase) | Numeric input + `V` suffix | `leads/{id}.siteSurveyChecklist.voltageYN` |
| **B-Phase to Neutral Voltage** | `voltageBN` | `string` (e.g. `230 V`) | Must be physically measured with multimeter | Valid range: $200\,\text{V} - 250\,\text{V}$ (or N/A for 1-Phase) | Numeric input + `V` suffix | `leads/{id}.siteSurveyChecklist.voltageBN` |
| **Neutral to Earth Voltage** | `voltageNE` | `string` (e.g. `1.8 V`) | **CRITICAL SAFETY FIELD** | **THRESHOLD: Must be $< 3.0\,\text{V}$**. Red alert if $\ge 3.0\,\text{V}$ | Voltage Meter UI with Badge | `leads/{id}.siteSurveyChecklist.voltageNE` |

> [!CAUTION]
> **Neutral-to-Earth Voltage Safety Threshold ($V_{NE}$)**:  
> High $V_{NE}$ ($\ge 3.0\,\text{V}$) indicates ineffective earthing or high ground resistance. If $V_{NE} \ge 3.0\,\text{V}$, the mobile app must display:  
> `⚠️ Warning: High Neutral-to-Earth Voltage detected (>3V). Grounding enhancement or dedicated chemical earthing pit required prior to inverter commissioning.`

---

### TAB 3: Solar Plant & Hardware Cable Distances

| Field Label (Desktop UI) | Interface Key (`SiteSurveyChecklistData`) | Data Type | Autofill / Default | Mandatory | Mobile UI Component | Firestore Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Solar Panel Make & Watts** | `solarPanelMakeWattNumbers` | `string` | `p2.panelMakeWattsAndNos` | Optional | TextInput / Preset Selector | `leads/{id}.siteSurveyChecklist.solarPanelMakeWattNumbers` |
| **Inverter Make & Capacity** | `inverterMakeWattNumbers` | `string` | `p2.inverterMakeAndCapacity` | Optional | TextInput / Preset Selector | `leads/{id}.siteSurveyChecklist.inverterMakeWattNumbers` |
| **Inverter Mounting Location**| `solarInverterMountingLocation` | `string` | Empty (e.g. `Staircase head room`) | Optional | TextInput / Dropdown | `leads/{id}.siteSurveyChecklist.solarInverterMountingLocation` |
| **ACDB Mounting Location** | `acdbMountingLocation` | `string` | Empty (e.g. `Near Inverter wall`) | Optional | TextInput | `leads/{id}.siteSurveyChecklist.acdbMountingLocation` |
| **DCDB Mounting Location** | `dcdbMountingLocation` | `string` | Empty (e.g. `Under solar array`) | Optional | TextInput | `leads/{id}.siteSurveyChecklist.dcdbMountingLocation` |
| **Solar Meter Box Location** | `solarMeterBoxMountingLocation` | `string` | Empty (e.g. `Main EB meter board`) | Optional | TextInput | `leads/{id}.siteSurveyChecklist.solarMeterBoxMountingLocation` |
| **Number of Earth Pits** | `noOfEarthPits` | `string` | Default: `'3'` | Optional | Counter Stepper (`3`) | `leads/{id}.siteSurveyChecklist.noOfEarthPits` |
| **Array 1 to DCDB Distance** | `distanceArray1ToDcdb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceArray1ToDcdb` |
| **Array 2 to DCDB Distance** | `distanceArray2ToDcdb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceArray2ToDcdb` |
| **Array 3 to DCDB Distance** | `distanceArray3ToDcdb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceArray3ToDcdb` |
| **Array 4 to DCDB Distance** | `distanceArray4ToDcdb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceArray4ToDcdb` |
| **DCDB to Inverter Distance** | `distanceDcdbToInverter` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceDcdbToInverter` |
| **Inverter to ACDB Distance** | `distanceInverterToAcdb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceInverterToAcdb` |
| **ACDB to Solar Meter** | `distanceAcdbToSolarMeter` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceAcdbToSolarMeter` |
| **Solar Meter to Main MSB** | `distanceSolarMeterToMsb` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceSolarMeterToMsb` |
| **Structure to Ground Distance** | `distanceStructureToGround` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceStructureToGround` |
| **LA Spike to Ground** | `distanceLaSpikeToGround` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceLaSpikeToGround` |
| **DC SPD to Ground Distance**| `distanceDcSpdToGround` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceDcSpdToGround` |
| **AC SPD to Ground Distance**| `distanceAcSpdToGround` | `string` | Unmeasured / Empty | Optional | Distance Numeric + Meters | `leads/{id}.siteSurveyChecklist.distanceAcSpdToGround` |
| **Underground Cable Required?**| `ugCableRequired` | `'Yes' \| 'No' \| ''` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.ugCableRequired` |
| **Inverter WiFi Signal** | `wifiNetworkStrength` | `string` | Empty (e.g. `Good (4 Bars)`) | Optional | Signal Strength Selector | `leads/{id}.siteSurveyChecklist.wifiNetworkStrength` |

---

### TAB 4: Structural & Rooftop Feasibility

| Field Label (Desktop UI) | Interface Key (`SiteSurveyChecklistData`) | Data Type | Preload / Default | Mandatory | Mobile UI Component | Firestore Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Shadow-Free Area Length** | `shadowFreeAreaLength` | `string` (Feet) | Empty | Optional | Numeric Input (Feet) | `leads/{id}.siteSurveyChecklist.shadowFreeAreaLength` |
| **Shadow-Free Area Breadth** | `shadowFreeAreaBreadth` | `string` (Feet) | Empty | Optional | Numeric Input (Feet) | `leads/{id}.siteSurveyChecklist.shadowFreeAreaBreadth` |
| **Total Shadow-Free Area** | `shadowFreeAreaTotalSqFt` | `string` (Sq Ft) | Calculated ($L \times B$) | Optional | Calculated Read-Only Text | `leads/{id}.siteSurveyChecklist.shadowFreeAreaTotalSqFt` |
| **Type of Roof** | `typeOfRoof` | `string` | `p2.structureRoofTop` \|\| `'RCC Slab'` | Yes | Dropdown (`RCC Slab`, `Tin Sheet`, `Tile`) | `leads/{id}.siteSurveyChecklist.typeOfRoof` |
| **Roof Condition** | `roofCondition` | `string` | Default: `'Good RCC slab'` | Yes | Dropdown (`Good`, `Aging`, `Needs Repair`) | `leads/{id}.siteSurveyChecklist.roofCondition` |
| **Building Height** | `buildingHeight` | `string` | Default: `'G+1 (20 Feet)'` | Yes | Dropdown (`G`, `G+1`, `G+2`, `G+3+`) | `leads/{id}.siteSurveyChecklist.buildingHeight` |
| **Parapet Wall Height** | `parapetWallHeightFeet` | `string` | Empty (e.g. `3 Feet`) | Optional | Numeric Input | `leads/{id}.siteSurveyChecklist.parapetWallHeightFeet` |
| **100% Shade-Free Area?** | `shadeFreeArea` | `'Yes' \| 'No' \| ''` | Default: `'Yes'` | Yes | Segmented Radio | `leads/{id}.siteSurveyChecklist.shadeFreeArea` |
| **Structure Material Type** | `structureMaterialType` | `string` | Default: `'HDGI 80 Micron'` | Yes | Dropdown (`HDGI 80 Micron`, `Aluminum`) | `leads/{id}.siteSurveyChecklist.structureMaterialType` |
| **Structure Mounting Type** | `structureType` | `string` | Default: `'Rooftop Ballasted / Anchor'` | Yes | Dropdown | `leads/{id}.siteSurveyChecklist.structureType` |
| **Structure Height Clearance** | `structureHeight` | `string` | Default: `'South: 6 Ft, North: 8 Ft'` | Optional | TextInput | `leads/{id}.siteSurveyChecklist.structureHeight` |
| **Tilt Angle (Degrees)** | `structureTiltAngleDegrees` | `string` | Default: `'11 Degrees'` (TN standard) | Optional | Numeric Stepper ($10^\circ - 15^\circ$) | `leads/{id}.siteSurveyChecklist.structureTiltAngleDegrees` |
| **Foundation Type** | `structureFoundation` | `string` | Default: `'Chemical Anchor Fastener'` | Optional | Dropdown | `leads/{id}.siteSurveyChecklist.structureFoundation` |
| **Crane Access Available?** | `craneAccessAvailable` | `'Yes' \| 'No'` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.craneAccessAvailable` |
| **Water Pressure for Cleaning?**| `waterPressureAvailableForCleaning` | `'Yes' \| 'No'` | Default: `'Yes'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.waterPressureAvailableForCleaning` |
| **Access to Rooftop** | `accessToRoofTop` | `string` | Default: `'Staircase'` | Yes | Dropdown (`Staircase`, `Ladder`, `Trapdoor`) | `leads/{id}.siteSurveyChecklist.accessToRoofTop` |
| **Existing Materials on Roof** | `existingMaterialsOnRoof` | `string` | Default: `'None'` | Optional | TextInput | `leads/{id}.siteSurveyChecklist.existingMaterialsOnRoof` |
| **Walkway Platform Required?** | `walkWay` | `boolean \| string` | Default: `'No'` | Optional | Segmented Radio | `leads/{id}.siteSurveyChecklist.walkWay` |
| **Lightning Arrester Position**| `lightingArrestorPosition`| `string` | Default: `'Highest point parapet'` | Optional | TextInput | `leads/{id}.siteSurveyChecklist.lightingArrestorPosition` |
| **Technician Site Notes** | `notes` | `string` | Empty | Optional | Multiline TextInput | `leads/{id}.siteSurveyChecklist.notes` |

---

### Linked Discom PDF Consumption Meta (Read-Only Context Strip)

| Field Label | Interface Key | Source | Format | Mobile UI Display |
| :--- | :--- | :--- | :--- | :--- |
| **Average Monthly Consumption** | `averageMonthlyConsumption` | `pdf.averageMonthlyConsumption` | Units / month (e.g. `450`) | Metric badge in summary header |
| **Total Units Consumed (12 Mo)** | `totalUnitsConsumed` | `pdf.totalUnitsConsumed` | Units (e.g. `5400`) | Metric badge in summary header |
| **Months Considered** | `numberOfMonthsConsidered` | `pdf.numberOfMonthsConsidered` | Months (e.g. `12`) | Context chip |
| **Solar Eligibility Status** | `solarEligibilityStatus` | `pdf.solarEligibilityStatus` | Text (e.g. `Eligible`) | Green / Amber status pill |

---

## 3. Save vs Submit Validation Rules

### Save as Draft (`targetStatus: 'DRAFT'`)
- Allowed at any point.
- Does not block if measurements or capacity are blank.
- Immediately updates local AsyncStorage cache and syncs to Firestore `leads/{id}`:
  ```typescript
  siteSurveyFormStatus: 'DRAFT',
  siteSurveyStatus: 'DRAFT',
  siteSurveyUpdatedAt: new Date().toISOString()
  ```

### Submit as Completed (`targetStatus: 'COMPLETED'`)
- **Prerequisite Validation**:
  1. `proposedPlantCapacity` **must not be blank** (throws: `'Proposed Plant Capacity is required on Site Survey Checklist.'`).
  2. `customerName` and `contactNumber` must be valid.
  3. `location` and `district` must be valid.
  4. `surveyorName` must be present.
- **Side Effects**:
  - Sets `siteSurveyFormStatus = 'COMPLETED'`.
  - Evaluates `isQuotationReady = true`.
  - Sets `completedAt = now`, `completedBy = currentUser.uid`, `completedByName = currentUser.name`.
  - Automatically enables the **"Prepare Quotation"** action button on the lead card.
