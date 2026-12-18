/**
 * Pure, idempotent patchers for iOS native files.
 * Each patcher returns `{ content, changed }`.
 */

const URL_TYPES_BLOCK = `\t<key>CFBundleURLTypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>CFBundleURLName</key>
\t\t\t<string>br.dev.davidfreitas.habitus</string>
\t\t\t<key>CFBundleURLSchemes</key>
\t\t\t<array>
\t\t\t\t<string>habits</string>
\t\t\t</array>
\t\t</dict>
\t</array>
`;

export function patchIosInfoPlist(plistContent) {
  if (plistContent.includes('<string>habits</string>')) {
    return { content: plistContent, changed: false };
  }

  const closingDictPattern = /<\/dict>\s*<\/plist>/;
  if (!closingDictPattern.test(plistContent)) {
    throw new Error('Estrutura </dict></plist> não encontrada no Info.plist');
  }

  const next = plistContent.replace(closingDictPattern, `${URL_TYPES_BLOCK}</dict>\n</plist>`);
  return { content: next, changed: next !== plistContent };
}
