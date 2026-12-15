/**
 * Non-destructive Backfill for Legacy Products Missing totalPhysicalStock/totalReservedStock/totalAvailableStock.
 * Reconciles directly from locationStock sums. Default mode is --dry-run (read-only).
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=... node --experimental-strip-types scripts/backfill-legacy-product-stock.ts --dry-run
 *   GOOGLE_APPLICATION_CREDENTIALS=... node --experimental-strip-types scripts/backfill-legacy-product-stock.ts --apply
 */
import crypto from 'node:crypto';
import fs from 'node:fs';

const APPLY = process.argv.includes('--apply');
const SA_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS;

function b64u(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

async function getAccessToken(sa: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const hdr = b64u({ alg: 'RS256', typ: 'JWT' });
  const claim = b64u({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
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

function numField(f: any): number | undefined {
  if (!f) return undefined;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return Number(f.doubleValue);
  return undefined;
}

async function listCol(token: string, projectId: string, col: string) {
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${col}?pageSize=300`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const data = (await res.json()) as any;
  return data.documents || [];
}

async function main() {
  if (!SA_PATH || !fs.existsSync(SA_PATH)) {
    throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to the videep-solar service account JSON path.');
  }
  const sa = JSON.parse(fs.readFileSync(SA_PATH, 'utf8'));
  const token = await getAccessToken(sa);
  const projectId = sa.project_id;

  const products = await listCol(token, projectId, 'products');
  const locStocks = await listCol(token, projectId, 'locationStock');

  console.log(`Mode: ${APPLY ? 'APPLY (writes enabled)' : 'DRY-RUN (read-only)'}`);
  console.log(`Scanned ${products.length} products and ${locStocks.length} locationStock docs.\n`);

  let affected = 0;
  for (const doc of products) {
    const id = doc.name.split('/').pop();
    const f = doc.fields || {};
    const docPhys = numField(f.totalPhysicalStock);
    const docRes = numField(f.totalReservedStock);
    const docAvail = numField(f.totalAvailableStock);

    if (docPhys !== undefined && docRes !== undefined && docAvail !== undefined) {
      continue;
    }

    const matchingLoc = locStocks.filter((l: any) => l.fields?.productId?.stringValue === id);
    const locPhys = matchingLoc.reduce((s: number, l: any) => s + (numField(l.fields?.physicalStock) ?? 0), 0);
    const locRes = matchingLoc.reduce((s: number, l: any) => s + (numField(l.fields?.reservedStock) ?? 0), 0);
    const available = locPhys - locRes;
    const reorderLevel = numField(f.reorderLevel) ?? 10;
    const status = available <= 0 ? 'OUT_OF_STOCK' : available <= reorderLevel ? 'LOW_STOCK' : 'ACTIVE';
    affected++;

    const name = f.name?.stringValue || id;
    if (!APPLY) {
      console.log(`[DRY-RUN BACKFILL] ${id} (${name}) -> totalPhysicalStock=${locPhys}, totalReservedStock=${locRes}, totalAvailableStock=${available}, status=${status}`);
      continue;
    }

    const now = new Date().toISOString();
    const patchUrl =
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/products/${id}` +
      `?updateMask.fieldPaths=totalPhysicalStock&updateMask.fieldPaths=totalReservedStock&updateMask.fieldPaths=totalAvailableStock&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          totalPhysicalStock: { integerValue: String(locPhys) },
          totalReservedStock: { integerValue: String(locRes) },
          totalAvailableStock: { integerValue: String(available) },
          status: { stringValue: status },
          updatedAt: { stringValue: now },
        },
      }),
    });
    if (!patchRes.ok) throw new Error(`Backfill failed for ${id}: ${await patchRes.text()}`);
    console.log(`[BACKFILLED] ${id} (${name}) -> Physical=${locPhys}, Reserved=${locRes}, Available=${available}`);
  }

  console.log(`\nTotal products requiring backfill: ${affected}`);
}

main().catch((e) => {
  console.error('❌ ERROR:', e);
  process.exit(1);
});
