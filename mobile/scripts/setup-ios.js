import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { patchIosInfoPlist } from './lib/ios-patchers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isCheckMode = process.argv.includes('--check');

const mobileRoot = path.resolve(__dirname, '..');
const infoPlistPath = path.join(mobileRoot, 'ios/App/App/Info.plist');

if (!fs.existsSync(path.join(mobileRoot, 'ios'))) {
  console.log('ℹ️ Pasta ios/ não encontrada — pulando verificação iOS.');
  process.exit(0);
}

if (!fs.existsSync(infoPlistPath)) {
  console.warn(`⚠️ Info.plist não encontrado em ${infoPlistPath}`);
  process.exit(0);
}

const original = fs.readFileSync(infoPlistPath, 'utf8');
const { content, changed } = patchIosInfoPlist(original);

if (!changed) {
  console.log('✓ ios/App/App/Info.plist em conformidade.');
  process.exit(0);
}

if (isCheckMode) {
  console.error('✗ Drift detectado em ios/App/App/Info.plist. Rode "node scripts/setup-ios.js" para corrigir.');
  process.exit(1);
}

fs.writeFileSync(infoPlistPath, content, 'utf8');
console.log('✓ ios/App/App/Info.plist atualizado com URL scheme habits://.');
