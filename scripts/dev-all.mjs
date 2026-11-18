#!/usr/bin/env node
/**
 * Run the Desktop CRM (Vite + Electron) and the Mobile App (Expo Metro) together
 * from ONE terminal.
 *
 *   npm run dev:all              -> Desktop Electron app + Expo (port 8081)
 *   npm run dev:all:web          -> Desktop in browser (http://localhost:5173) + Expo
 *   npm run dev:all -- --offline -> extra args after "--" are forwarded to `expo start`
 *
 * Desktop logs are prefixed with [desktop]. Expo keeps the terminal (QR code and
 * keyboard shortcuts such as "a", "r", "j" keep working). Ctrl+C stops both.
 */
import { spawn, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mobileRoot = path.join(root, 'mobile-app');
const isWin = process.platform === 'win32';
const bin = (dir, name) => path.join(dir, 'node_modules', '.bin', isWin ? `${name}.cmd` : name);

const rawArgs = process.argv.slice(2);
const webMode = rawArgs.includes('--web');
const expoArgs = rawArgs.filter((a) => a !== '--web');
if (!expoArgs.includes('--port')) expoArgs.push('--port', '8081');

// Ensure port 8081 is clear so Expo never gets stuck prompting for 8082
if (!isWin) {
  try {
    execSync('lsof -ti :8081 -ti :8082 | xargs kill -9 2>/dev/null || true');
  } catch {}
}

const viteBin = bin(root, 'vite');
const expoBin = bin(mobileRoot, 'expo');
for (const [label, file] of [['Desktop (vite)', viteBin], ['Mobile (expo)', expoBin]]) {
  if (!existsSync(file)) {
    console.error(`✖ ${label} binary not found at ${file}. Run "npm install" in that folder first.`);
    process.exit(1);
  }
}

const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';
const prefix = `${CYAN}[desktop]${RESET} `;

// ---- Desktop CRM (Vite dev server, optionally launching Electron) ----
const desktopEnv = { ...process.env };
delete desktopEnv.ELECTRON_RUN_AS_NODE;
if (webMode) desktopEnv.NO_ELECTRON = '1';

const desktop = spawn(viteBin, [], {
  cwd: root,
  env: desktopEnv,
  stdio: ['ignore', 'pipe', 'pipe'], // stdin stays with Expo's interactive UI
});

const pipeWithPrefix = (stream, out) => {
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim()) out.write(prefix + line + '\n');
    }
  });
  stream.on('end', () => {
    if (buffer.trim()) out.write(prefix + buffer + '\n');
  });
};
pipeWithPrefix(desktop.stdout, process.stdout);
pipeWithPrefix(desktop.stderr, process.stderr);

console.log(
  `${prefix}Starting Desktop CRM ${webMode ? 'in browser → http://localhost:5173' : '(Electron window will open)'}`
);

// ---- Mobile App (Expo Metro) ----
const mobileEnv = { ...process.env };
delete mobileEnv.ELECTRON_RUN_AS_NODE;
mobileEnv.EXPO_NO_TELEMETRY = '1';
mobileEnv.__UNSAFE_EXPO_HOME_DIRECTORY = path.join(mobileRoot, '.expo-home');

const mobile = spawn(expoBin, ['start', ...expoArgs], {
  cwd: mobileRoot,
  env: mobileEnv,
  stdio: 'inherit',
});

// ---- Shared lifecycle: if one stops, stop the other ----
let shuttingDown = false;
const shutdown = (code = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of [desktop, mobile]) {
    if (child.exitCode === null && !child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 1500).unref();
};

desktop.on('exit', (code) => {
  if (!shuttingDown) console.log(`${prefix}Desktop dev server exited (code ${code}). Stopping mobile too.`);
  shutdown(code ?? 0);
});
mobile.on('exit', (code) => {
  if (!shuttingDown) console.log(`${prefix}Expo exited (code ${code}). Stopping desktop too.`);
  shutdown(code ?? 0);
});
desktop.on('error', (err) => {
  console.error(`${prefix}Failed to start desktop: ${err.message}`);
  shutdown(1);
});
mobile.on('error', (err) => {
  console.error(`Failed to start Expo: ${err.message}`);
  shutdown(1);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

