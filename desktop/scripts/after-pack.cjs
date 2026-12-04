const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

/**
 * Applies and verifies a clean ad-hoc macOS code signature after electron-builder
 * modifies the Electron bundle (executable rename, Info.plist, icon, app.asar)
 * when no Apple Developer ID certificate (`CSC_LINK`) is configured.
 * Without re-signing, Apple Silicon macOS rejects the mutated bundle as "damaged".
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
  execFileSync('xattr', ['-cr', appPath], { stdio: 'inherit' });

  const signArgs = ['--force', '--deep', '--sign', '-', '--timestamp=none'];
  if (fs.existsSync(entitlementsPath)) {
    signArgs.push('--entitlements', entitlementsPath);
  }
  signArgs.push(appPath);

  execFileSync('codesign', signArgs, { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath], {
    stdio: 'inherit',
  });
};
