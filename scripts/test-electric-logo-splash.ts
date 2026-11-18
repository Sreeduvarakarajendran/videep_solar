import fs from 'fs';
import { ELECTRIC_LOGO_BUNDLE } from '../mobile-app/src/components/common/electric-logo/bundleSource';
import { VIDEEP_EMBLEM_DATA_URI } from '../mobile-app/src/components/common/electric-logo/emblemBase64';

function runTests() {
  console.log('\n======================================================');
  console.log('   VIDEEP SOLAR MOBILE — ELECTRIC LOGO TEST SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let total = 0;

  function assert(name: string, condition: boolean, details?: string) {
    total++;
    if (condition) {
      console.log(`  ✓ [PASS] ${name}${details ? ` (${details})` : ''}`);
      passed++;
    } else {
      console.error(`  ✗ [FAIL] ${name}${details ? ` (${details})` : ''}`);
    }
  }

  // 1. Theme and Root Colors
  const themeSource = fs.readFileSync('mobile-app/src/config/theme.ts', 'utf8');
  const hasAmber500 = themeSource.includes("amber500: '#F59E0B'");
  const hasAmber200 = themeSource.includes("amber200: '#FDE68A'");
  assert('Root theme amber500 color is #F59E0B', hasAmber500, '#F59E0B');
  assert('Root theme amber200 glow color is #FDE68A', hasAmber200, '#FDE68A');

  // 2. OGL + ElectricLogo Engine Bundle
  assert(
    'Self-contained ElectricLogo bundle exists',
    typeof ELECTRIC_LOGO_BUNDLE === 'string' && ELECTRIC_LOGO_BUNDLE.length > 50000,
    `Bundle size: ${(ELECTRIC_LOGO_BUNDLE.length / 1024).toFixed(1)} KB`
  );
  assert(
    'Bundle defines window.createElectricLogo',
    ELECTRIC_LOGO_BUNDLE.includes('createElectricLogo')
  );
  assert(
    'Bundle contains WebGL2 version 300 es shaders',
    ELECTRIC_LOGO_BUNDLE.includes('#version 300 es')
  );
  assert(
    'Bundle contains OGL texture and mesh pipeline',
    ELECTRIC_LOGO_BUNDLE.includes('isWebgl2') && ELECTRIC_LOGO_BUNDLE.includes('tFieldTo')
  );

  // 3. Logo Emblem Asset
  assert(
    'Videep Solar emblem asset is embedded as data URI',
    VIDEEP_EMBLEM_DATA_URI.startsWith('data:image/png;base64,'),
    `Data URI length: ${VIDEEP_EMBLEM_DATA_URI.length} chars`
  );

  // 4. Verify syntax of generated bundle via Function instantiation
  let syntaxOk = false;
  try {
    new Function(ELECTRIC_LOGO_BUNDLE);
    syntaxOk = true;
  } catch (err: any) {
    console.error('Syntax error:', err.message);
  }
  assert('ElectricLogo bundle passes JavaScript syntax evaluation', syntaxOk);

  // 5. Verify ElectricLogo.tsx configuration
  const electricLogoSource = fs.readFileSync('mobile-app/src/components/common/ElectricLogo.tsx', 'utf8');
  assert('ElectricLogo component supports WebView and web fallback', electricLogoSource.includes('WebView') && electricLogoSource.includes('iframe'));
  assert('ElectricLogo uses React.memo to prevent unnecessary reloads on auth state changes', electricLogoSource.includes('React.memo'));
  assert('ElectricLogo includes resilient fallback if WebGL2 is not available', electricLogoSource.includes('electric-fallback') && electricLogoSource.includes('onFallback'));

  // 6. Verify BrandSplash structure
  const brandSplashSource = fs.readFileSync('mobile-app/src/components/common/BrandSplash.tsx', 'utf8');
  assert('BrandSplash imports ElectricLogo', brandSplashSource.includes("import { ElectricLogo } from './ElectricLogo'"));
  assert('BrandSplash preserves VIDEEP SOLAR title', brandSplashSource.includes('VIDEEP SOLAR'));
  assert('BrandSplash preserves SYSTEMS PRIVATE LIMITED subtitle', brandSplashSource.includes('SYSTEMS PRIVATE LIMITED'));
  assert('BrandSplash preserves Enterprise Mobile 2.0 badge', brandSplashSource.includes('Enterprise Mobile 2.0'));
  assert('BrandSplash preserves status message badge', brandSplashSource.includes('statusBadgeContainer') && brandSplashSource.includes('{statusMessage}'));
  assert('BrandSplash preserves Certified Solar Field Operations footer', brandSplashSource.includes('Certified Solar Field Operations'));
  assert('BrandSplash passes root colors to ElectricLogo', brandSplashSource.includes('colors.brand.amber500') && brandSplashSource.includes('colors.brand.amber200'));

  // 7. Verify Timing Preservation in app/index.tsx
  const indexSource = fs.readFileSync('mobile-app/app/index.tsx', 'utf8');
  assert('index.tsx defines MIN_SPLASH_DURATION = 2000ms', indexSource.includes('MIN_SPLASH_DURATION = 2000'));
  assert('index.tsx defines ROLE_TRANSITION_DELAY = 400ms', indexSource.includes('ROLE_TRANSITION_DELAY = 400'));
  assert('index.tsx defines LOGIN_TRANSITION_DELAY = 300ms', indexSource.includes('LOGIN_TRANSITION_DELAY = 300'));
  assert('index.tsx defines SAFETY_TIMEOUT = 3500ms', indexSource.includes('SAFETY_TIMEOUT = 3500'));
  assert('index.tsx calculates remaining minimum duration to prevent abrupt disappearance', indexSource.includes('Math.max(0, MIN_SPLASH_DURATION - elapsed)'));
  assert('index.tsx preserves status messages', indexSource.includes('Checking cloud authentication...') && indexSource.includes('Resolving role permissions...'));
  assert('index.tsx preserves role routing for ADMIN, SALES, and TECH', indexSource.includes('/(admin)/(tabs)/dashboard') && indexSource.includes('/(sales)/(tabs)/dashboard') && indexSource.includes('/(tech)/(tabs)/jobs'));

  console.log('\n------------------------------------------------------');
  console.log(`RESULTS: ${passed} passed, ${total - passed} failed (${total} total)`);
  console.log('------------------------------------------------------\n');

  if (passed !== total) {
    process.exit(1);
  }
}

runTests();
