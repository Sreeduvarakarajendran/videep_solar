/**
 * Provision / Synchronize Approved 9-Employee Roster via Service Account Admin REST API.
 * Preserves existing UIDs and passwords (e.g. BALRAVI), never stores plaintext passwords in Firestore.
 * Default mode is --dry-run (read-only). Pass --apply to execute writes.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=... node --experimental-strip-types scripts/provision-roster-employees.ts --dry-run
 *   GOOGLE_APPLICATION_CREDENTIALS=... INITIAL_EMPLOYEE_PASSWORD=videep@2026 node --experimental-strip-types scripts/provision-roster-employees.ts --apply
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const APPLY = process.argv.includes('--apply');
const TEMP_PASSWORD = process.env.INITIAL_EMPLOYEE_PASSWORD || 'videep@2026';
const ORG_ID = 'org_videep_solar_main';
const SA_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS;

export interface RosterEmployee {
  name: string;
  position: string;
  phone: string;
  branch: 'COVAI' | 'TVL';
  role: 'ADMIN' | 'TECHNICAL' | 'SALES';
}

export const APPROVED_ROSTER: RosterEmployee[] = [
  { name: 'BALRAVI', position: 'Operation Manager', phone: '9944010555', branch: 'COVAI', role: 'ADMIN' },
  { name: 'JEYANTHI', position: 'MD', phone: '7010128898', branch: 'COVAI', role: 'ADMIN' },
  { name: 'PREM', position: 'Technical Head', phone: '8760335226', branch: 'COVAI', role: 'TECHNICAL' },
  { name: 'ARUL', position: 'Field Executive', phone: '6385332529', branch: 'COVAI', role: 'TECHNICAL' },
  { name: 'GOWTHAM', position: 'Field Engineer', phone: '8078819422', branch: 'COVAI', role: 'TECHNICAL' },
  { name: 'BHUVANESHWARI', position: 'Onboarding Executive', phone: '9080656130', branch: 'COVAI', role: 'SALES' },
  { name: 'SAKTHI KUMARAN', position: 'Sales Head', phone: '8883777455', branch: 'TVL', role: 'SALES' },
  { name: 'AANAND', position: 'Area Sales Manager', phone: '8838343710', branch: 'TVL', role: 'SALES' },
  { name: 'LAKSHMI NARAYANA PERUMAL', position: 'Promoter', phone: '6374998706', branch: 'TVL', role: 'SALES' },
];

function b64u(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

async function getAccessToken(sa: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const hdr = b64u({ alg: 'RS256', typ: 'JWT' });
  const claim = b64u({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/firebase',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const sig = crypto.createSign('RSA-SHA256').update(`${hdr}.${claim}`).sign(sa.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${hdr}.${claim}.${sig}`,
  });
  const data = (await res.json()) as any;
  if (!data.access_token) throw new Error(`OAuth token error: ${JSON.stringify(data)}`);
  return data.access_token;
}

function toFsFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (typeof v === 'number') fields[k] = { integerValue: String(v) };
    else fields[k] = { stringValue: String(v) };
  }
  return fields;
}

async function main() {
  if (!SA_PATH || !fs.existsSync(SA_PATH)) {
    throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to the videep-solar service account JSON path.');
  }
  const sa = JSON.parse(fs.readFileSync(SA_PATH, 'utf8'));
  const token = await getAccessToken(sa);
  const projectId = sa.project_id;

  const authRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:batchGet?maxResults=200`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const authData = (await authRes.json()) as any;
  const byEmail = new Map<string, any>((authData.users || []).map((u: any) => [String(u.email || '').toLowerCase(), u]));

  console.log(`Mode: ${APPLY ? 'APPLY (writes enabled)' : 'DRY-RUN (read-only)'}\n`);

  for (const emp of APPROVED_ROSTER) {
    const authEmail = `phone_${emp.phone}@videepsolar.com`;
    const e164 = `+91${emp.phone}`;
    const existingAuth = byEmail.get(authEmail.toLowerCase());

    if (existingAuth) {
      const uid = existingAuth.localId;
      if (!APPLY) {
        console.log(`[DRY-RUN UPDATE] ${emp.name} (${e164}) | Preserve UID=${uid} & existing password | Update Firestore role=${emp.role}, branch=${emp.branch}`);
        continue;
      }
      const fsGet = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const fsDoc = fsGet.ok ? ((await fsGet.json()) as any) : null;
      const now = new Date().toISOString();
      const createdAt = fsDoc?.fields?.createdAt?.stringValue || now;
      const active = fsDoc?.fields?.active?.booleanValue ?? true;
      const mustChangePassword = fsDoc?.fields?.mustChangePassword?.booleanValue ?? false;

      const payload = {
        fields: toFsFields({
          uid,
          id: uid,
          organizationId: ORG_ID,
          name: emp.name,
          displayName: emp.name,
          email: authEmail,
          phone: e164,
          phoneNumber: e164,
          designation: emp.position,
          branch: emp.branch,
          role: emp.role,
          roleId: `role_${emp.role.toLowerCase()}`,
          active,
          status: active ? 'ACTIVE' : 'SUSPENDED',
          mustChangePassword,
          isTeamMember: true,
          createdAt,
          updatedAt: now,
        }),
      };
      const patchRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!patchRes.ok) throw new Error(`Failed updating ${emp.name}: ${await patchRes.text()}`);
      console.log(`[UPDATED] ${emp.name} (${e164}) UID=${uid} role=${emp.role} (password preserved)`);
    } else {
      if (!APPLY) {
        console.log(`[DRY-RUN CREATE] ${emp.name} (${e164}) | Create Auth user ${authEmail} (mustChangePassword=true) + Firestore users/{uid} role=${emp.role}, branch=${emp.branch}`);
        continue;
      }
      const createAuthRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: authEmail,
            password: TEMP_PASSWORD,
            displayName: emp.name,
            emailVerified: true,
            disabled: false,
          }),
        }
      );
      const createdAuth = (await createAuthRes.json()) as any;
      if (!createdAuth.localId) throw new Error(`Auth create failed for ${emp.name}: ${JSON.stringify(createdAuth)}`);
      const uid = createdAuth.localId;
      const now = new Date().toISOString();
      const payload = {
        fields: toFsFields({
          uid,
          id: uid,
          organizationId: ORG_ID,
          name: emp.name,
          displayName: emp.name,
          email: authEmail,
          phone: e164,
          phoneNumber: e164,
          designation: emp.position,
          branch: emp.branch,
          role: emp.role,
          roleId: `role_${emp.role.toLowerCase()}`,
          active: true,
          status: 'ACTIVE',
          mustChangePassword: true,
          isTeamMember: true,
          createdAt: now,
          updatedAt: now,
        }),
      };
      const patchRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (!patchRes.ok) throw new Error(`Firestore create failed for ${emp.name}: ${await patchRes.text()}`);
      console.log(`[CREATED] ${emp.name} (${e164}) UID=${uid} role=${emp.role} mustChangePassword=true`);
    }
  }
}

main().catch((e) => {
  console.error('❌ ERROR:', e);
  process.exit(1);
});
