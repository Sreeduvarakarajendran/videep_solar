import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json', '.mjs', '.cjs'];

function tryFile(filePath) {
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return filePath;
  }
  for (const ext of extensions) {
    if (fs.existsSync(filePath + ext) && fs.statSync(filePath + ext).isFile()) {
      return filePath + ext;
    }
  }
  for (const ext of extensions) {
    const indexFile = path.join(filePath, 'index' + ext);
    if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
      return indexFile;
    }
  }
  return null;
}

export async function resolve(specifier, context, defaultResolve) {
  if (specifier === 'undici') {
    return {
      url: 'data:text/javascript,export default {}; export const fetch = globalThis.fetch;',
      shortCircuit: true,
    };
  }
  if (specifier === '@firebase/auth' || specifier === 'firebase/auth') {
    const authPath = path.resolve('node_modules', '@firebase', 'auth', 'dist', 'node', 'index.js');
    return {
      url: pathToFileURL(authPath).href,
      shortCircuit: true,
    };
  }
  if (specifier === '@firebase/firestore' || specifier === 'firebase/firestore') {
    const firestorePath = path.resolve('node_modules', '@firebase', 'firestore', 'dist', 'index.node.cjs.js');
    return {
      url: pathToFileURL(firestorePath).href,
      shortCircuit: true,
    };
  }
  let target = specifier;
  if (target.startsWith('@/')) {
    target = path.resolve('src', target.slice(2));
  } else if (context.parentURL && (target.startsWith('./') || target.startsWith('../'))) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    target = path.resolve(parentDir, target);
  }

  if (path.isAbsolute(target)) {
    const found = tryFile(target);
    if (found) {
      return {
        url: pathToFileURL(found).href,
        shortCircuit: true,
      };
    }
  }

  return defaultResolve(specifier, context);
}

export async function load(url, context, defaultLoad) {
  if (url.endsWith('.ts') || url.endsWith('.tsx')) {
    const filePath = fileURLToPath(url);
    const dir = path.dirname(filePath);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const { code } = esbuild.transformSync(raw, {
      loader: url.endsWith('.tsx') ? 'tsx' : 'ts',
      format: 'esm',
      target: 'node22',
      sourcemap: 'inline',
      define: {
        __dirname: JSON.stringify(dir),
        __filename: JSON.stringify(filePath),
      },
    });
    return {
      format: 'module',
      source: code,
      shortCircuit: true,
    };
  }
  return defaultLoad(url, context);
}
