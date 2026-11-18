export type SolarSystemType = 'ON_GRID' | 'OFF_GRID' | 'HYBRID' | 'SOLAR_PUMP';
export type ElectricalPhase = 'SINGLE_PHASE' | 'THREE_PHASE';

export interface DiscomSiteDetails {
  discomName?: string;
  discomConsumerNumber?: string;
  serviceConnectionNumber?: string;
  meterNumber?: string;
  consumerCategory?: string;
  sanctionedLoadKw?: number;
  sanctionedLoadUnit?: 'KW' | 'HP' | 'KVA';
  tariffRatePerUnit?: number;
  avgMonthlyUnits?: number;
}

export interface SolarTechnicalConfig {
  proposedCapacityKw: number;
  systemType: SolarSystemType;
  gridPhase: ElectricalPhase;
  inverterPhase: ElectricalPhase;
  panelBrand?: string;
  panelWattage?: number;
  panelQuantity?: number;
  inverterBrand?: string;
  inverterCapacityKw?: number;
  inverterQuantity?: number;
  structureType?: string;
  cableLengthMeters?: number;
}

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
