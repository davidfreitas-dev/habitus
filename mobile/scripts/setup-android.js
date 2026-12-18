import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  patchAndroidGradle,
  patchAndroidManifest,
  patchAndroidStyles,
} from './lib/android-patchers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isCheckMode = process.argv.includes('--check');

const mobileRoot = path.resolve(__dirname, '..');
const packageJsonPath = path.join(mobileRoot, 'package.json');
const manifestPath = path.join(mobileRoot, 'android/app/src/main/AndroidManifest.xml');
const stylesPath = path.join(mobileRoot, 'android/app/src/main/res/values/styles.xml');
const gradlePath = path.join(mobileRoot, 'android/app/build.gradle');

if (!fs.existsSync(path.join(mobileRoot, 'android'))) {
  console.log('ℹ️ Pasta android/ não encontrada — pulando verificação Android.');
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const drifts = [];

function processFile(label, filePath, patchFn) {
  if (!fs.existsSync(filePath)) {
    console.warn(`⚠️ ${label} não encontrado em ${filePath}`);
    return;
  }

  const original = fs.readFileSync(filePath, 'utf8');
  const { content, changed } = patchFn(original);

  if (!changed) {
    console.log(`✓ ${label} em conformidade.`);
    return;
  }

  if (isCheckMode) {
    drifts.push(label);
    console.error(`✗ Drift detectado em ${label}. Rode "npm run setup:android:patch" para corrigir.`);
  } else {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ ${label} atualizado.`);
  }
}

processFile('AndroidManifest.xml', manifestPath, patchAndroidManifest);
processFile('styles.xml', stylesPath, patchAndroidStyles);
processFile('android/app/build.gradle', gradlePath, (content) => patchAndroidGradle(content, pkg.version));

if (isCheckMode && drifts.length > 0) {
  console.error(`\nFalha no setup:android:check (${drifts.length} arquivo(s) fora do padrão).`);
  process.exit(1);
}
