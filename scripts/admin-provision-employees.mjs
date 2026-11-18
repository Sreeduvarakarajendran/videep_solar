import fs from 'node:fs';
import crypto from 'node:crypto';

const SERVICE_ACCOUNT_PATH = '/Users/suziesree/.gemini/antigravity/brain/19a7b54e-2071-4028-a33d-36872bc337e9/.user_uploaded/media_1795002590062_84b9e86f.json';
const sa = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));

const INITIAL_PASSWORD = process.env.INITIAL_EMPLOYEE_PASSWORD || 'Videep@2026';
const ORG_ID = 'org_videep_solar_main';

const EMPLOYEES = [
  {
    name: 'Prabha',
    phone: '+91 9566777367',
    rawPhone: '9566777367',
    e164Phone: '+919566777367',
    email: 'phone_9566777367@videepsolar.com',
    designation: 'Admin & Finance Manager',
    role: 'ADMIN',
  },
  {
    name: 'Jeyanthi',
    phone: '+91 9566777261',
    rawPhone: '9566777261',
    e164Phone: '+919566777261',
    email: 'phone_9566777261@videepsolar.com',
    designation: 'Managing Director',
    role: 'MANAGER',
  },
  {
    name: 'Balravi',
    phone: '+91 9944010555',
    rawPhone: '9944010555',
    e164Phone: '+919944010555',
    email: 'phone_9944010555@videepsolar.com',
    designation: 'Operations Manager',
    role: 'MANAGER',
  },
  {
    name: 'Prem',
    phone: '+91 9566777305',
    rawPhone: '9566777305',
    e164Phone: '+919566777305',
    email: 'phone_9566777305@videepsolar.com',
    designation: 'Installation Incharge',
    role: 'TECHNICAL',
  },
];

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

// Convert JS object to Firestore REST document representation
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
  console.log('☀️  PROVISIONING NEW EMPLOYEES VIA GOOGLE ADMIN SERVICE ACCOUNT');
  console.log('========================================================================\n');

  const token = await getAccessToken();
  console.log('✔ Authenticated with Google Cloud IAM service account.\n');

  for (const emp of EMPLOYEES) {
    console.log(`▶ Provisioning: ${emp.name} (${emp.designation})`);
    console.log(`  Phone: ${emp.phone} -> Internal Auth Email: ${emp.email}`);

    // 1. Look up existing Firebase Auth user by email
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: [emp.email] }),
      }
    );
    const lookupData = await lookupRes.json();
    let uid;

    if (lookupData.users && lookupData.users.length > 0) {
      const existing = lookupData.users[0];
      uid = existing.localId;
      console.log(`  ✔ Found existing Firebase Auth account: UID=${uid}`);

      // Ensure displayName and password match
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
            displayName: emp.name,
            password: INITIAL_PASSWORD,
          }),
        }
      );
      console.log(`  ✔ Updated displayName and reset temporary password.`);
    } else {
      // 2. Create user in Firebase Auth
      const createRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: emp.email,
            password: INITIAL_PASSWORD,
            displayName: emp.name,
            emailVerified: true,
          }),
        }
      );
      const createData = await createRes.json();
      if (!createData.localId) {
        throw new Error('Failed to create account: ' + JSON.stringify(createData));
      }
      uid = createData.localId;
      console.log(`  ✔ Created Firebase Auth account: UID=${uid}`);
    }

    // 3. Write Firestore Profile to /users/{uid} using Firestore REST API (Admin privilege)
    const now = new Date().toISOString();
    const profile = {
      uid,
      id: uid,
      organizationId: ORG_ID,
      name: emp.name,
      displayName: emp.name,
      email: emp.email,
      phone: emp.e164Phone,
      phoneNumber: emp.e164Phone,
      rawPhone: emp.rawPhone,
      designation: emp.designation,
      role: emp.role,
      roleId: `role_${emp.role.toLowerCase()}_${ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      mustChangePassword: true,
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
      throw new Error(`Firestore write failed for ${emp.name}: ${errText}`);
    }
    console.log(`  ✔ Firestore document /users/${uid} written with role=${emp.role}, mustChangePassword=true\n`);
  }

  console.log('========================================================================');
  console.log('🎉 ALL 4 EMPLOYEE ACCOUNTS ARE FULLY PROVISIONED IN AUTH & FIRESTORE!');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('❌ Provisioning script error:', err);
  process.exit(1);
});
