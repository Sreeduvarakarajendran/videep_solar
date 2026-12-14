import fs from 'node:fs';

const version = process.env.RELEASE_VERSION || '';
const publishOta = process.env.PUBLISH_ANDROID_OTA === 'true';
const buildAab = process.env.BUILD_ANDROID_AAB === 'true';

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Invalid semantic version:', version);
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const toNum = (s) => s.split('.').map(Number);
const [a1, a2, a3] = toNum(version);
const [b1, b2, b3] = toNum(pkg.version);
const cmp = (a1 - b1) * 1e6 + (a2 - b2) * 1e3 + (a3 - b3);

if (cmp < 0) {
  console.error(`Downgrade blocked: ${version} < ${pkg.version}`);
  process.exit(1);
}

if (publishOta && buildAab) {
  console.error('Cannot publish Android OTA and build new native AAB simultaneously.');
  process.exit(1);
}

const appJson = JSON.parse(fs.readFileSync('mobile-app/app.json', 'utf8'));
if (publishOta && appJson.expo?.runtimeVersion?.policy !== 'appVersion') {
  console.error('OTA blocked: runtimeVersion.policy must be appVersion');
  process.exit(1);
}

console.log(`Version & compatibility guardrails passed: ${version}`);
