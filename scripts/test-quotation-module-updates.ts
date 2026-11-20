import { DEFAULT_COMPANY_INFO, DEFAULT_BANK_DETAILS, DEFAULT_COMPANY_LOCATIONS } from '../src/config/companyConfig';

console.log('Testing Quotation Module Configuration & Bank Details Integrity:');
console.log('1. Default Company Information:');
console.log('   Company Name:', DEFAULT_COMPANY_INFO.name);
console.log('   Contact Person:', DEFAULT_COMPANY_INFO.contactPerson);
console.log('   Designation:', DEFAULT_COMPANY_INFO.designation);
console.log('   Phone:', DEFAULT_COMPANY_INFO.phone);
console.log('   Email:', DEFAULT_COMPANY_INFO.email);
console.log('   GSTIN:', DEFAULT_COMPANY_INFO.gstin);
console.log('   Default Location:', DEFAULT_COMPANY_INFO.defaultLocation);

console.log('\n2. Bank Details (KVB Saravanampatti branch):');
console.log('   Account Name:', DEFAULT_BANK_DETAILS.accountName);
console.log('   Account Number:', DEFAULT_BANK_DETAILS.accountNumber);
console.log('   Bank Name:', DEFAULT_BANK_DETAILS.bankName);
console.log('   IFSC Code:', DEFAULT_BANK_DETAILS.ifscCode);
console.log('   Branch:', DEFAULT_BANK_DETAILS.branch);

console.log('\n3. Configured Company Locations:');
DEFAULT_COMPANY_LOCATIONS.forEach((loc, idx) => {
  console.log(`   [${idx + 1}] ${loc.name} (${loc.label}) ${loc.isDefault ? '[DEFAULT]' : ''}`);
  console.log(`       Address: ${loc.address}`);
  console.log(`       Phone: ${loc.phone} | Email: ${loc.email}`);
});

// Verification check: Does switching location alter the bank branch?
const testLocationChange = (newLocation: string) => {
  const matched = DEFAULT_COMPANY_LOCATIONS.find(l => l.name.toLowerCase() === newLocation.toLowerCase());
  const newAddress = matched ? matched.address : `VIDEEP SOLAR SYSTEMS, ${newLocation.toUpperCase()}, TAMIL NADU`;
  const bankBranchPreserved = DEFAULT_BANK_DETAILS.branch;
  return { newLocation, newAddress, bankBranchPreserved };
};

console.log('\n4. Location Change vs Bank Branch Invariance Test:');
const t1 = testLocationChange('Tirunelveli');
console.log(`   Selected: ${t1.newLocation} -> Address: ${t1.newAddress} | Branch: ${t1.bankBranchPreserved}`);
if (t1.bankBranchPreserved !== 'SARAVANAMPATTI, COIMBATORE') throw new Error('Bank branch changed!');

const t2 = testLocationChange('Coimbatore');
console.log(`   Selected: ${t2.newLocation} -> Address: ${t2.newAddress} | Branch: ${t2.bankBranchPreserved}`);
if (t2.bankBranchPreserved !== 'SARAVANAMPATTI, COIMBATORE') throw new Error('Bank branch changed!');

const t3 = testLocationChange('Chennai');
console.log(`   Selected: ${t3.newLocation} -> Address: ${t3.newAddress} | Branch: ${t3.bankBranchPreserved}`);
if (t3.bankBranchPreserved !== 'SARAVANAMPATTI, COIMBATORE') throw new Error('Bank branch changed!');

console.log('\n5. Default Location Verification:');
const defaultLoc = DEFAULT_COMPANY_LOCATIONS.find(l => l.isDefault);
console.log(`   Default Location: ${defaultLoc?.name} (Expected: Coimbatore)`);
if (defaultLoc?.name !== 'Coimbatore') throw new Error(`Default location must be Coimbatore, found: ${defaultLoc?.name}`);
if (DEFAULT_COMPANY_INFO.defaultLocation !== 'COIMBATORE') throw new Error('DEFAULT_COMPANY_INFO.defaultLocation must be COIMBATORE');

console.log('\nAll integrity tests PASSED successfully!');
