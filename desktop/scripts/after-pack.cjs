const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { signApp } = require('@electron/osx-sign');

/**
 * Applies and verifies an inside-out ad-hoc macOS code signature via `@electron/osx-sign`
 * after electron-builder modifies the Electron bundle (executable rename, Info.plist, icon, app.asar)
 * when no Apple Developer ID certificate (`CSC_LINK`) is configured.
 * Without proper inside-out re-signing, Apple Silicon macOS rejects the mutated bundle as "damaged".
 */
exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin' || process.platform !== 'darwin') {
    return;
  }
  if (process.env.CSC_LINK) {
    return;
  }

  const productFilename = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${productFilename}.app`);
  if (!fs.existsSync(appPath)) {
    throw new Error(`Expected macOS app bundle not found at ${appPath}`);
  }

  const entitlementsPath = path.resolve(__dirname, '..', 'entitlements.mac.plist');
  const hasEntitlements = fs.existsSync(entitlementsPath);
  execFileSync('xattr', ['-cr', appPath], { stdio: 'inherit' });

  await signApp({
    app: appPath,
    platform: 'darwin',
    identity: '-',
    identityValidation: false,
    preAutoEntitlements: false,
    preEmbedProvisioningProfile: false,
    strictVerify: true,
    optionsForFile: (filePath) => ({
      hardenedRuntime: false,
      timestamp: 'none',
      ...(filePath === appPath && hasEntitlements ? { entitlements: entitlementsPath } : {}),
    }),
  });
};
