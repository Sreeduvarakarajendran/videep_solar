export interface BankDetailsConfig {
  accountName: string;
  accountNumber: string;
  bankName: string;
  ifscCode: string;
  branch: string;
}

export interface CompanyLocationConfig {
  id: string;
  name: string; // e.g. "Coimbatore", "Tirunelveli", "Chennai"
  label: string; // e.g. "COIMBATORE", "TIRUNELVELI", "CHENNAI"
  isDefault?: boolean;
  companyName: string; // "VIDEEP SOLAR SYSTEMS"
  address: string;
  contactPerson: string; // e.g. "BALRAVI" or "Sakthikumaran"
  designation: string; // e.g. "Operations Head" or "Sales Head"
  phone: string; // "99244010555" or "9566777436"
  secondaryPhone?: string; // "7010024251"
  email: string; // "BALRAVI.OPERATIONS@VIDEEPSOLAR.COM"
  gstin: string; // "33AWHPJ4746N1Z6"
  pan?: string; // "AWHPJ4746N"
  approvedBy?: string; // "BALRAVI"
  managingDirector?: string; // "K JEYANTHI"
  managingDirectorPhone?: string; // "7010128898"
  bankDetails?: BankDetailsConfig;
}

export const DEFAULT_BANK_DETAILS: BankDetailsConfig = {
  accountName: 'VIDEEP SOLAR SYSTEMS',
  accountNumber: '1748010000000750',
  bankName: 'KARUR VYSYA BANK',
  ifscCode: 'KVBL0001748',
  branch: 'SARAVANAMPATTI, COIMBATORE',
};

export const DEFAULT_COMPANY_LOCATIONS: CompanyLocationConfig[] = [
  {
    id: 'loc_coimbatore',
    name: 'Coimbatore',
    label: 'COIMBATORE',
    isDefault: true,
    companyName: 'VIDEEP SOLAR SYSTEMS',
    address: 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
    contactPerson: 'BALRAVI',
    designation: 'Operations Head',
    phone: '99244010555',
    secondaryPhone: '7010024251',
    email: 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
    gstin: '33AWHPJ4746N1Z6',
    pan: 'AWHPJ4746N',
    approvedBy: 'BALRAVI',
    managingDirector: 'K JEYANTHI',
    managingDirectorPhone: '7010128898',
    bankDetails: DEFAULT_BANK_DETAILS,
  },
  {
    id: 'loc_tirunelveli',
    name: 'Tirunelveli',
    label: 'TIRUNELVELI',
    isDefault: false,
    companyName: 'VIDEEP SOLAR SYSTEMS',
    address: 'VIDEEP SOLAR SYSTEMS, TIRUNELVELI, TAMIL NADU',
    contactPerson: 'Sakthikumaran',
    designation: 'Sales Head',
    phone: '9566777436',
    secondaryPhone: '7010024251',
    email: 'sakthikumaran.saleshead@videepsolar.com',
    gstin: '33AWHPJ4746N1Z6',
    pan: 'AWHPJ4746N',
    approvedBy: 'Sakthikumaran',
    managingDirector: 'K JEYANTHI',
    managingDirectorPhone: '7010128898',
    bankDetails: DEFAULT_BANK_DETAILS,
  },
  {
    id: 'loc_chennai',
    name: 'Chennai',
    label: 'CHENNAI',
    isDefault: false,
    companyName: 'VIDEEP SOLAR SYSTEMS',
    address: 'VIDEEP SOLAR SYSTEMS, CHENNAI, TAMIL NADU',
    contactPerson: 'BALRAVI',
    designation: 'Operations',
    phone: '99244010555',
    secondaryPhone: '7010024251',
    email: 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
    gstin: '33AWHPJ4746N1Z6',
    pan: 'AWHPJ4746N',
    approvedBy: 'BALRAVI',
    managingDirector: 'K JEYANTHI',
    managingDirectorPhone: '7010128898',
    bankDetails: DEFAULT_BANK_DETAILS,
  },
];

export const DEFAULT_COMPANY_INFO = {
  name: 'VIDEEP SOLAR SYSTEMS',
  defaultLocation: 'COIMBATORE',
  contactPerson: 'BALRAVI',
  designation: 'Operations Head',
  phone: '99244010555',
  secondaryPhone: '7010024251',
  email: 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
  gstin: '33AWHPJ4746N1Z6',
  pan: 'AWHPJ4746N',
  approvedBy: 'BALRAVI',
  managingDirector: 'K JEYANTHI',
  managingDirectorPhone: '7010128898',
  website: 'https://videepsolar.com',
  address: 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
  bankDetails: DEFAULT_BANK_DETAILS,
};

export function getCompanyLocationConfig(locationName: string): CompanyLocationConfig | undefined {
  return DEFAULT_COMPANY_LOCATIONS.find(
    (l) => l.name.toUpperCase() === locationName.toUpperCase() || l.label.toUpperCase() === locationName.toUpperCase()
  );
}
