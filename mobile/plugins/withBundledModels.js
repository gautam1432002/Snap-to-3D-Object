const fs = require('fs');
const path = require('path');
const {
  withAppBuildGradle,
  withDangerousMod,
  withXcodeProject,
} = require('@expo/config-plugins');

const MODEL_FILES = ['seg_model.onnx', 'cartoon_style.onnx', 'depth_model.onnx'];

/**
 * Expo Config Plugin:
 * 1. Adds `androidResources { noCompress += listOf("onnx") }` in Android app/build.gradle
 *    so ONNX Runtime Mobile can memory-map/load bundled `.onnx` files directly from AssetManager.
 * 2. Copies any `.onnx` weights found in `mobile/assets/models/` into Android
 *    `app/src/main/assets/models/` and links them into the iOS bundle resources at prebuild time.
 */
function withBundledModels(config) {
  config = withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('noCompress') || !contents.includes('"onnx"')) {
      const target = 'android {';
      const idx = contents.indexOf(target);
      if (idx !== -1) {
        const snippet = `\n    androidResources {\n        noCompress += listOf("onnx")\n    }\n`;
        contents =
          contents.slice(0, idx + target.length) +
          snippet +
          contents.slice(idx + target.length);
        cfg.modResults.contents = contents;
      }
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const srcDir = path.join(projectRoot, 'assets', 'models');
      const dstDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'assets',
        'models'
      );
      fs.mkdirSync(dstDir, { recursive: true });
      for (const file of MODEL_FILES) {
        const src = path.join(srcDir, file);
        const dst = path.join(dstDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dst);
        }
      }
      return cfg;
    },
  ]);

  config = withXcodeProject(config, (cfg) => {
    const projectRoot = cfg.modRequest.projectRoot;
    const platformRoot = cfg.modRequest.platformProjectRoot;
    const srcDir = path.join(projectRoot, 'assets', 'models');
    const dstDir = path.join(platformRoot, cfg.modRequest.projectName || 'Foldly', 'models');
    fs.mkdirSync(dstDir, { recursive: true });

    const xcodeProj = cfg.modResults;
    const firstTarget = xcodeProj.getFirstTarget && xcodeProj.getFirstTarget().uuid;

    for (const file of MODEL_FILES) {
      const src = path.join(srcDir, file);
      const dst = path.join(dstDir, file);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dst);
        if (xcodeProj.addResourceFile && firstTarget) {
          const relPath = path.join(cfg.modRequest.projectName || 'Foldly', 'models', file);
          try {
            xcodeProj.addResourceFile(relPath, { target: firstTarget });
          } catch {}
        }
      }
    }
    return cfg;
  });

  return config;
}

module.exports = withBundledModels;
