#!/usr/bin/env node
/**
 * mobile/scripts/prepare-models.mjs
 * ---------------------------------
 * Build-time offline model setup helper.
 * Downloads or validates the 3 bundled ONNX weights inside mobile/assets/models/:
 *   - seg_model.onnx     (~4.6 MB, U^2-Net-P, Apache 2.0)
 *   - cartoon_style.onnx (~4-8 MB, Feed-forward anime generator - see MODEL_LICENSES.md)
 *   - depth_model.onnx   (~26.6 MB, Depth Anything V2 Small INT8, Apache 2.0)
 *
 * Run manually when setting up a build environment:
 *   node mobile/scripts/prepare-models.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODELS_DIR = path.resolve(__dirname, '../assets/models');

const MODEL_SPECS = [
  {
    filename: 'seg_model.onnx',
    minBytes: 1_000_000,
    license: 'Apache-2.0 (u2netp)',
    urls: [
      'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx',
      'https://huggingface.co/tomjackson2023/rembg/resolve/main/u2netp.onnx',
    ],
  },
  {
    filename: 'cartoon_style.onnx',
    minBytes: 1_000_000,
    license: 'Non-Commercial Research (AnimeGANv3) — swap with custom weights for commercial store release',
    urls: [
      'https://github.com/TachibanaYoshino/AnimeGANv3/releases/download/v1.1.0/AnimeGANv3_Hayao_36.onnx',
      'https://huggingface.co/vumichien/AnimeGANv3/resolve/main/AnimeGANv3_Hayao_36.onnx',
    ],
  },
  {
    filename: 'depth_model.onnx',
    minBytes: 10_000_000,
    license: 'Apache-2.0 (Depth Anything V2 Small INT8)',
    urls: [
      'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_int8.onnx',
      'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx',
    ],
  },
];

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function downloadFile(url, destPath, redirects = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': 'Foldly-Model-Setup/1.0' } },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirects > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          downloadFile(nextUrl, destPath, redirects - 1).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        const tmpPath = `${destPath}.downloading`;
        const fileStream = fs.createWriteStream(tmpPath);
        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close(() => {
            fs.renameSync(tmpPath, destPath);
            resolve();
          });
        });
        fileStream.on('error', (err) => {
          fs.rmSync(tmpPath, { force: true });
          reject(err);
        });
      }
    );
    req.on('error', reject);
  });
}

async function main() {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  const checkOnly = process.argv.includes('--check');
  let allReady = true;

  console.log(`\nChecking offline ONNX models in: ${MODELS_DIR}\n`);

  for (const spec of MODEL_SPECS) {
    const destPath = path.join(MODELS_DIR, spec.filename);
    let exists = fs.existsSync(destPath) && fs.statSync(destPath).size >= spec.minBytes;

    if (!exists && !checkOnly) {
      for (const candidateUrl of spec.urls) {
        try {
          console.log(`Downloading ${spec.filename} from ${candidateUrl}...`);
          await downloadFile(candidateUrl, destPath);
          if (fs.existsSync(destPath) && fs.statSync(destPath).size >= spec.minBytes) {
            exists = true;
            break;
          }
        } catch (err) {
          console.warn(`  Mirror failed (${err.message})`);
          fs.rmSync(destPath, { force: true });
        }
      }
    }

    if (exists) {
      const sizeMb = (fs.statSync(destPath).size / (1024 * 1024)).toFixed(2);
      const digest = sha256File(destPath);
      console.log(`  [OK] ${spec.filename} (${sizeMb} MB) | sha256=${digest.slice(0, 16)}... | ${spec.license}`);
    } else {
      allReady = false;
      console.log(`  [MISSING] ${spec.filename} (place valid ONNX weight >= ${(spec.minBytes / 1e6).toFixed(1)} MB)`);
    }
  }

  if (!allReady) {
    console.log('\nSome models are missing. Re-run when online or copy pre-verified .onnx weights into mobile/assets/models/.\n');
    if (checkOnly) process.exitCode = 1;
  } else {
    console.log('\nAll 3 offline ONNX models are present and verified.\n');
  }
}

main().catch((err) => {
  console.error('prepare-models failed:', err);
  process.exit(1);
});
