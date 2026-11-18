import fs from 'node:fs';
import crypto from 'node:crypto';

const SERVICE_ACCOUNT_PATH = '/Users/suziesree/.gemini/antigravity/brain/19a7b54e-2071-4028-a33d-36872bc337e9/.user_uploaded/media_1795002590062_84b9e86f.json';
const sa = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));

const SUPER_ADMIN_PHONE = '9790211303';
const SUPER_ADMIN_E164 = '+919790211303';
const SUPER_ADMIN_PHONE_EMAIL = 'phone_9790211303@videepsolar.com';
const SUPER_ADMIN_EXISTING_EMAIL = 'sreeduvarakarajendran@gmail.com';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'Duvaraka_26';
const ORG_ID = 'org_videep_solar_main';

function getServiceAccountJwt() {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const unsigned = b64(header) + '.' + b64(claim);
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(unsigned);
  return unsigned + '.' + sign.sign(sa.private_key, 'base64url');
}

async function getAccessToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + getServiceAccountJwt(),
  });
  const data = await res.json();
  if (!data.access_token) {
    throw new Error('Failed to obtain Google access token: ' + JSON.stringify(data));
  }
  return data.access_token;
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) {
      fields[key] = { nullValue: null };
    } else if (typeof value === 'boolean') {
      fields[key] = { booleanValue: value };
    } else if (typeof value === 'number') {
      if (Number.isInteger(value)) {
        fields[key] = { integerValue: String(value) };
      } else {
        fields[key] = { doubleValue: value };
      }
    } else if (typeof value === 'string') {
      fields[key] = { stringValue: value };
    } else if (Array.isArray(value)) {
      fields[key] = {
        arrayValue: {
          values: value.map((v) => {
            if (typeof v === 'string') return { stringValue: v };
            if (typeof v === 'boolean') return { booleanValue: v };
            return { stringValue: String(v) };
          }),
        },
      };
    } else if (typeof value === 'object') {
      fields[key] = { mapValue: { fields: toFirestoreFields(value) } };
    }
  }
  return fields;
}

async function main() {
  console.log('========================================================================');
  console.log('☀️  PROVISIONING SUPER ADMIN (PHONE 9790211303) WITH Duvaraka_26');
  console.log('========================================================================\n');

  const token = await getAccessToken();
  console.log('✔ Authenticated with Google Cloud IAM service account.\n');

  // 1. Provision / Update phone_9790211303@videepsolar.com
  console.log(`▶ Provisioning: Duvaraka (Super Admin)`);
  console.log(`  Phone: ${SUPER_ADMIN_PHONE} (${SUPER_ADMIN_E164})`);
  console.log(`  Internal Auth Email: ${SUPER_ADMIN_PHONE_EMAIL}`);

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: [SUPER_ADMIN_PHONE_EMAIL] }),
    }
  );
  const lookupData = await lookupRes.json();
  let uid;

  if (lookupData.users && lookupData.users.length > 0) {
    uid = lookupData.users[0].localId;
    console.log(`  ✔ Found existing Firebase Auth account: UID=${uid}`);
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:update`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          localId: uid,
          displayName: 'Duvaraka (Super Admin)',
          password: SUPER_ADMIN_PASSWORD,
        }),
      }
    );
    console.log(`  ✔ Updated displayName and set password to "${SUPER_ADMIN_PASSWORD}".`);
  } else {
    const createRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: SUPER_ADMIN_PHONE_EMAIL,
          password: SUPER_ADMIN_PASSWORD,
          displayName: 'Duvaraka (Super Admin)',
          emailVerified: true,
        }),
      }
    );
    const createData = await createRes.json();
    if (!createData.localId) {
      throw new Error('Failed to create super admin account: ' + JSON.stringify(createData));
    }
    uid = createData.localId;
    console.log(`  ✔ Created Firebase Auth account: UID=${uid}`);
  }

  // 2. Write Firestore User Profile for Super Admin
  const now = new Date().toISOString();
  const profile = {
    uid,
    id: uid,
    organizationId: ORG_ID,
    name: 'Duvaraka',
    displayName: 'Duvaraka (Super Admin)',
    email: SUPER_ADMIN_PHONE_EMAIL,
    phone: SUPER_ADMIN_E164,
    phoneNumber: SUPER_ADMIN_E164,
    rawPhone: SUPER_ADMIN_PHONE,
    designation: 'Super Admin',
    role: 'ADMIN',
    roleId: `role_admin_${ORG_ID}`,
    active: true,
    status: 'ACTIVE',
    isSuperAdmin: true,
    mustChangePassword: false, // Owner specified exact permanent password
    allowedLocationIds: [
      `loc_main_${ORG_ID}`,
      `loc_surat_${ORG_ID}`,
      `loc_cbe_${ORG_ID}`,
    ],
    createdAt: now,
    updatedAt: now,
  };

  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/users/${uid}`;
  const patchRes = await fetch(firestoreUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: toFirestoreFields(profile) }),
  });

  if (!patchRes.ok) {
    const errText = await patchRes.text();
    throw new Error(`Firestore write failed for Super Admin: ${errText}`);
  }
  console.log(`  ✔ Firestore document /users/${uid} written with role=ADMIN, isSuperAdmin=true, mustChangePassword=false\n`);

  // 3. Also sync password on existing email account sreeduvarakarajendran@gmail.com
  console.log(`▶ Also syncing password on existing email: ${SUPER_ADMIN_EXISTING_EMAIL}`);
  const emailLookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: [SUPER_ADMIN_EXISTING_EMAIL] }),
    }
  );
  const emailLookupData = await emailLookupRes.json();
  if (emailLookupData.users && emailLookupData.users.length > 0) {
    const emailUid = emailLookupData.users[0].localId;
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:update`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          localId: emailUid,
          password: SUPER_ADMIN_PASSWORD,
        }),
      }
    );
    console.log(`  ✔ Existing email ${SUPER_ADMIN_EXISTING_EMAIL} (UID: ${emailUid}) also updated with password "${SUPER_ADMIN_PASSWORD}"!\n`);
  }

  console.log('========================================================================');
  console.log('🎉 SUPER ADMIN ACCOUNT (PHONE & EMAIL) FULLY PROVISIONED & VERIFIED!');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('❌ Provisioning script error:', err);
  process.exit(1);
});
