import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

console.log('========================================================================');
console.log('🔒  VIDEEP SOLAR — ORGANIZATION & RELEASE METADATA SECURITY TESTS');
console.log('========================================================================\n');

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rules = fs.readFileSync(rulesPath, 'utf8');

// 1. Verify field-level releaseMetadata protection in firestore.rules
assert.ok(
  rules.includes("affectedKeys().hasAny(['releaseMetadata'])"),
  'firestore.rules must guard releaseMetadata via diff(resource.data).affectedKeys()'
);
assert.ok(
  rules.includes("getUserOrgId() == orgId") && rules.includes("hasPermission('SETTINGS_MANAGE')"),
  'firestore.rules must require both org membership and SETTINGS_MANAGE for releaseMetadata updates'
);
console.log('  ✔ [PASS] firestore.rules enforces orgId isolation + SETTINGS_MANAGE for releaseMetadata');

// 2. Verify non-releaseMetadata organization updates (e.g. saveCompanyLocations) remain permitted for org users
assert.ok(
  rules.includes("!request.resource.data.diff(resource.data).affectedKeys().hasAny(['releaseMetadata'])"),
  'firestore.rules must preserve non-releaseMetadata organization updates for authorized org users'
);
console.log('  ✔ [PASS] firestore.rules preserves existing organization workflows (companyLocations)');

// 3. Verify releaseService.ts enforces ADMIN check on updateReleaseMetadata
const releaseSvcPath = path.resolve(process.cwd(), 'src/services/releaseService.ts');
const releaseSvc = fs.readFileSync(releaseSvcPath, 'utf8');
assert.ok(
  releaseSvc.includes("callerRole !== 'ADMIN'"),
  'releaseService.updateReleaseMetadata must reject non-ADMIN callers'
);
assert.ok(
  !releaseSvc.includes('AIzaSy') && !releaseSvc.includes('private_key'),
  'releaseService must not contain any secrets'
);
console.log('  ✔ [PASS] releaseService.ts enforces ADMIN role guard and contains zero secrets');

console.log('\n🎉 ALL ORGANIZATION & RELEASE METADATA SECURITY TESTS PASSED!');
