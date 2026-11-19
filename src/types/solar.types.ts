/**
 * Videep Solar Systems - Solar Domain Types & Configurable Contracts
 */

export type SolarSystemType = 
  | 'Off-Grid (Battery Only)'
  | 'Solar Heater'
  | 'Solar Street Light'
  | 'Heat Pump'
  | 'On-Grid (Net Meter)'
  | 'Hybrid (Battery + Grid)'
  | 'ON_GRID' 
  | 'OFF_GRID' 
  | 'HYBRID' 
  | 'SOLAR_PUMP'
  | string;

export type ElectricalPhase = 'SINGLE_PHASE' | 'THREE_PHASE';

export type NetMeteringStatus = 
  | 'NOT_APPLIED'
  | 'APPLICATION_SUBMITTED'
  | 'FEASIBILITY_APPROVED'
  | 'NET_METER_TESTING'
  | 'NET_METER_INSTALLED'
  | 'COMMISSIONED';

export type SubsidyStatus = 
  | 'NOT_ELIGIBLE'
  | 'ELIGIBLE_PENDING_APPLICATION'
  | 'APPLIED'
  | 'APPROVED'
  | 'DISBURSED'
  | 'REJECTED';

export type ConsumerCategory = 
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'INDUSTRIAL'
  | 'AGRICULTURAL'
  | 'INSTITUTIONAL';

export type RoofType = 
  | 'RCC_FLAT'
  | 'METAL_TIN_SHED'
  | 'CLAY_TILED'
  | 'GROUND_MOUNT';

/**
 * Site Electrical & DISCOM Configuration
 * Configurable & optional per project requirement
 */
export interface DiscomSiteDetails {
  discomName?: string;                   // e.g. "MGVCL", "DGVCL", "Tata Power", "MSEDCL"
  discomConsumerNumber?: string;         // Consumer connection number
  serviceConnectionNumber?: string;      // Tariff / connection identifier
  meterNumber?: string;                  // Physical meter serial
  consumerCategory?: ConsumerCategory;   // Residential / Commercial / etc.
  sanctionedLoadKw?: number;             // Existing sanctioned power in kW
  sanctionedLoadUnit?: 'KW' | 'HP' | 'KVA';
  tariffRatePerUnit?: number;            // Current grid cost per kWh
  avgMonthlyUnits?: number;              // Average monthly consumption in kWh
}

/**
 * Solar Technical Engineering Configuration
 */
export interface SolarTechnicalConfig {
  existingSystemCapacityKw?: number;     // Existing solar capacity if expansion
  proposedCapacityKw: number;            // Proposed DC/AC solar capacity (kWp)
  systemType: SolarSystemType;           // On-Grid / Off-Grid / Hybrid
  gridPhase: ElectricalPhase;            // Grid Phase: Single / Three
  inverterPhase: ElectricalPhase;        // Inverter Phase: Single / Three
  
  // Solar Modules
  panelBrand?: string;                   // e.g. "Waaree", "Adani", "Tata"
  panelWattage?: number;                 // e.g. 540W Mono PERC
  panelQuantity?: number;                // e.g. 10 panels = 5.4 kWp
  
  // Inverters
  inverterBrand?: string;                // e.g. "Growatt", "Solis", "Deye"
  inverterCapacityKw?: number;           // e.g. 5 kW
  inverterQuantity?: number;             // e.g. 1
  
  // Storage Batteries (Optional for Off-grid / Hybrid)
  batteryBrand?: string;                 // e.g. "Exide", "Luminous", "Lithium 48V"
  batteryCapacityAh?: number;            // Capacity in Ah or kWh
  batteryVoltage?: number;               // 48V / 96V
  batteryQuantity?: number;

  // Structure & Wiring
  structureType?: RoofType;
  structureMaterial?: string;            // e.g. "HDGI 80 Micron", "Aluminum"
  cableLengthMeters?: number;
}

/**
 * Site Survey & Roof Feasibility
 */
export interface SiteSurveyDetails {
  surveyDate?: string;
  surveyorUserId?: string;
  surveyorName?: string;
  roofType?: RoofType;
  availableRoofAreaSqFt?: number;
  roofOrientation?: 'SOUTH' | 'SOUTH_EAST' | 'SOUTH_WEST' | 'EAST' | 'WEST';
  shadowAnalysisRemarks?: string;        // Notes on trees, water tanks, parapet shadows
  structureMountingFeasibility?: string; // Anchor bolt / Ballast / Rail clip
  siteLatitude?: number;
  siteLongitude?: number;
  locationAccuracyMeters?: number;
  isLocationManuallyEntered?: boolean;
  locationCapturedAt?: string;
  sitePhotoUrls?: string[];
  siteVideoUrls?: string[];
  civilWorkRequired?: boolean;
  civilWorkNotes?: string;
}

/**
 * Regulatory, Net-Metering & Government Subsidy Reference
 * Manual/Configurable in V1 (No external API dependency)
 */
export interface RegulatoryAndSubsidyConfig {
  netMeteringRequired?: boolean;
  netMeteringStatus?: NetMeteringStatus;
  discomApplicationNumber?: string;
  feasibilityApprovedDate?: string;
  netMeterInstalledDate?: string;

  subsidyEligible?: boolean;
  subsidyStatus?: SubsidyStatus;
  subsidySchemeName?: string;            // e.g. "PM Surya Ghar: Muft Bijli Yojana", "State Subsidy"
  mnreReferenceNumber?: string;          // National Portal Application Number
  subsidyAmountEstimated?: number;       // Calculated subsidy credit
  subsidyDisbursedAmount?: number;
  subsidyDisbursedDate?: string;
}

/**
 * Quotation Page 3 Equipment & BOM Specifications
 * Fully editable in Desktop Software & Mobile App
 */
export interface Page3ProductDetails {
  solarModules?: {
    productName: string;
    brand: string;
    model: string;
    wattage: string;
    quantity: number;
    specifications?: string;
  };
  solarInverter?: {
    productName: string;
    brand: string;
    model: string;
    capacity: string;
    quantity: number;
    specifications?: string;
  };
  quantities?: {
    solarModules?: string;
    solarInverter?: string;
    acdb?: string;
    dcdb?: string;
    lightningArrester?: string;
    cables?: string;
    mountingStructure?: string;
    mc4Connectors?: string;
    accessories?: string;
    earthing?: string;
  };
  customRows?: Array<{
    itemNo: number;
    particulars: string;
    specifications: string;
    quantity: string;
  }>;
}
