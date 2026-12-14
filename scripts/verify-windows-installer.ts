import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR WINDOWS DESKTOP INSTALLER & BRANDING VERIFICATION');
console.log('========================================================================\n');

let passed = 0;
let failed = 0;

function check(title: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`  ✔ [PASS] ${title}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${title}`);
    if (detail) console.error(`     Detail: ${detail}`);
    failed++;
  }
}

// 1. Check Installer Executables
const releaseDir = path.resolve('release');
const setupExe = path.join(releaseDir, 'Videep-Solar-Setup-1.0.0.exe');
const portableExe = path.join(releaseDir, 'Videep-Solar-1.0.0-portable.exe');
const unpackedDir = path.join(releaseDir, 'win-unpacked');
const appExe = path.join(unpackedDir, 'Videep Solar.exe');
const asarFile = path.join(unpackedDir, 'resources', 'app.asar');

check('NSIS Setup Installer (Videep-Solar-Setup-1.0.0.exe) exists on disk', fs.existsSync(setupExe));
if (fs.existsSync(setupExe)) {
  const stat = fs.statSync(setupExe);
  const sizeMb = (stat.size / (1024 * 1024)).toFixed(1);
  check(`NSIS Setup Installer has valid standalone binary payload (${sizeMb} MB > 50 MB)`, stat.size > 50 * 1024 * 1024);
}

check('Portable Windows executable (Videep-Solar-1.0.0-portable.exe) exists on disk', fs.existsSync(portableExe));
if (fs.existsSync(portableExe)) {
  const stat = fs.statSync(portableExe);
  const sizeMb = (stat.size / (1024 * 1024)).toFixed(1);
  check(`Portable executable has valid standalone binary payload (${sizeMb} MB > 50 MB)`, stat.size > 50 * 1024 * 1024);
}

// 2. Check Unpacked Executable and Windows Runtime
check('Unpacked directory (win-unpacked) exists', fs.existsSync(unpackedDir));
check('Main Windows application executable (Videep Solar.exe) exists', fs.existsSync(appExe));
check('Electron ASAR archive (app.asar) exists in resources', fs.existsSync(asarFile));

const winDlls = ['d3dcompiler_47.dll', 'ffmpeg.dll', 'libEGL.dll', 'libGLESv2.dll', 'vulkan-1.dll'];
for (const dll of winDlls) {
  check(`Windows runtime library bundled: ${dll}`, fs.existsSync(path.join(unpackedDir, dll)));
}

// 3. Inspect Electron-Builder Config & NSIS Rules
const builderConfigFile = path.resolve('electron-builder.json');
check('electron-builder.json exists', fs.existsSync(builderConfigFile));
const builderConfig = JSON.parse(fs.readFileSync(builderConfigFile, 'utf-8'));

check('Product name is "VIDEEP SOLAR"', builderConfig.productName === 'VIDEEP SOLAR');
check('Executable name configured as "Videep Solar"', builderConfig.win?.executableName === 'Videep Solar');
check('Artifact name configured as "Videep-Solar-Setup-${version}.${ext}"', builderConfig.nsis?.artifactName === 'Videep-Solar-Setup-${version}.${ext}');
check('NSIS allows user to change installation directory', builderConfig.nsis?.allowToChangeInstallationDirectory === true);
check('NSIS creates desktop shortcut', builderConfig.nsis?.createDesktopShortcut === true);
check('NSIS creates Start Menu shortcut', builderConfig.nsis?.createStartMenuShortcut === true);
check('NSIS shortcut name set to "VIDEEP SOLAR"', builderConfig.nsis?.shortcutName === 'VIDEEP SOLAR');
check('NSIS oneClick is disabled (interactive setup wizard)', builderConfig.nsis?.oneClick === false);
check('NSIS runAfterFinish enabled to launch post-install', builderConfig.nsis?.runAfterFinish === true);
check('NSIS installerIcon configured as "build/installerIcon.ico"', builderConfig.nsis?.installerIcon === 'build/installerIcon.ico');
check('NSIS uninstallerIcon configured as "build/uninstallerIcon.ico"', builderConfig.nsis?.uninstallerIcon === 'build/uninstallerIcon.ico');

// 4. Verify Icon Files
const iconIco = path.resolve('build/icon.ico');
const iconPng = path.resolve('build/icon.png');
const installerIco = path.resolve('build/installerIcon.ico');
const uninstallerIco = path.resolve('build/uninstallerIcon.ico');

check('Windows icon (build/icon.ico) exists', fs.existsSync(iconIco));
check('Application logo (build/icon.png) exists', fs.existsSync(iconPng));
check('NSIS Installer icon (build/installerIcon.ico) exists', fs.existsSync(installerIco));
check('NSIS Uninstaller icon (build/uninstallerIcon.ico) exists', fs.existsSync(uninstallerIco));

if (fs.existsSync(iconIco)) {
  const icoHeader = fs.readFileSync(iconIco, { encoding: null }).subarray(0, 4);
  // ICO header: 0x00 0x00 0x01 0x00
  const isIco = icoHeader[0] === 0 && icoHeader[1] === 0 && icoHeader[2] === 1 && icoHeader[3] === 0;
  check('build/icon.ico has valid Microsoft Icon header format', isIco);
}

// 5. Inspect Built React Frontend Bundle
const distIndex = path.resolve('dist/index.html');
check('Production React entry (dist/index.html) exists', fs.existsSync(distIndex));
const indexHtml = fs.readFileSync(distIndex, 'utf-8');
check('dist/index.html title set to "VIDEEP SOLAR - CRM, Inventory & Billing"', indexHtml.includes('VIDEEP SOLAR - CRM, Inventory & Billing'));
check('dist/index.html uses relative paths (./assets/) for local file:// loading', indexHtml.includes('src="./assets/') && indexHtml.includes('href="./assets/'));
check('dist/index.html contains Firebase CSP whitelist', indexHtml.includes('firebaseio.com') && indexHtml.includes('googleapis.com'));

// 6. Security & Invariant Guards
const mainTs = fs.readFileSync(path.resolve('electron/main.ts'), 'utf-8');
check('Electron main sets app.name = "VIDEEP SOLAR"', mainTs.includes("app.name = 'VIDEEP SOLAR'"));
check('Electron main sets appUserModelId for Windows taskbar grouping', mainTs.includes("app.setAppUserModelId('com.videepsolar.desktop')"));
check('Electron main configures icon for BrowserWindow', mainTs.includes('icon: iconPath'));
check('Electron main enforces contextIsolation: true', mainTs.includes('contextIsolation: true'));
check('Electron main enforces nodeIntegration: false', mainTs.includes('nodeIntegration: false'));
check('Electron main enforces sandbox: true', mainTs.includes('sandbox: true'));
check('Electron main loads production bundle via win.loadFile', mainTs.includes('win.loadFile('));
check('Electron main does not override userData on Windows in production', mainTs.includes("process.platform !== 'win32'"));

// 7. Check that Stackvisionz is completely eradicated from branding
check('electron-builder.json does not contain "Stackvisionz"', !JSON.stringify(builderConfig).includes('Stackvisionz'));
check('electron/main.ts does not contain "Stackvisionz"', !mainTs.includes('Stackvisionz'));
check('package.json does not contain "Stackvisionz"', !fs.readFileSync(path.resolve('package.json'), 'utf-8').includes('Stackvisionz'));

console.log('\n========================================================================');
console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('========================================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 VIDEEP SOLAR WINDOWS DESKTOP PACKAGING VERIFIED 100% SUCCESFULLY!\n');
  process.exit(0);
}
