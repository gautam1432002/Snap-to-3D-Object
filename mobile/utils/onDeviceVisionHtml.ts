import { VisionToolMode } from '../services/localVision';

export interface OnDeviceVisionInitConfig {
  imageDataUri: string;
  tolerance: number;
  enhanceQuality: boolean;
  toolMode: VisionToolMode;
}

/**
 * Builds a 100% self-contained, zero-CDN HTML5 <canvas> + TypedArray computer vision WebView:
 * 1. Downsamples input to 420px working Lab + Sobel edge buffer while retaining <=900px sharp source canvas.
 * 2. Clusters 4 image borders into 5 CIE-Lab background clusters, builds 3x3 Sobel gradient barrier,
 *    and runs edge-guided 4-border BFS flood fill + 3x3 morphological close + largest CC cleanup.
 * 3. Interactive touch tools (`auto`, `wand`, `keep`, `erase`) with visual brush ring + 10-step Undo stack.
 * 4. Toggleable foreground-only DSP enhancement (Gray-World WB, vibrance/contrast S-curve, 3x3 unsharp).
 * 5. Exports tight auto-cropped `trimmedBase64`, `mirroredBase64`, `solidBackBase64`, Moore-Neighbor ->
 *    Douglas-Peucker -> Chaikin contourNorm, 6px band k-bucket swatches, and convex-hull/aspect 3D dims.
 */
export function buildOnDeviceVisionHtml(initial: OnDeviceVisionInitConfig): string {
  const safeJson = JSON.stringify(initial).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #F6FBFF;
    background-image:
      linear-gradient(45deg, #E6F3FF 25%, transparent 25%),
      linear-gradient(-45deg, #E6F3FF 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #E6F3FF 75%),
      linear-gradient(-45deg, transparent 75%, #E6F3FF 75%);
    background-size: 20px 20px;
    background-position: 0 0, 0 10px, 10px -10px, -10px 0;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: system-ui, -apple-system, sans-serif;
  }
  #stageWrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
  }
  #viewCanvas {
    max-width: 96%;
    max-height: 94%;
    object-fit: contain;
    touch-action: none;
    filter: drop-shadow(0 8px 16px rgba(15, 45, 85, 0.16));
  }
  #brushRing {
    position: fixed;
    pointer-events: none;
    border-radius: 999px;
    border: 2.5px solid #246BFD;
    background: rgba(36, 107, 253, 0.16);
    transform: translate(-50%, -50%);
    display: none;
    z-index: 20;
    box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.9);
  }
  #busyPill {
    position: fixed;
    top: 10px;
    right: 10px;
    background: rgba(15, 34, 56, 0.86);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
    display: none;
    z-index: 30;
  }
</style>
</head>
<body>
  <div id="stageWrap">
    <canvas id="viewCanvas"></canvas>
  </div>
  <div id="brushRing"></div>
  <div id="busyPill">Processing...</div>

<script>
(function() {
  var cfg = ${safeJson};
  var toolMode = cfg.toolMode || 'auto';
  var tolerance = typeof cfg.tolerance === 'number' ? cfg.tolerance : 28;
  var enhanceQuality = cfg.enhanceQuality !== false;

  var viewCanvas = document.getElementById('viewCanvas');
  var viewCtx = viewCanvas.getContext('2d', { willReadFrequently: true });
  var brushRing = document.getElementById('brushRing');
  var busyPill = document.getElementById('busyPill');

  // High-res source (<= 900px) & fast 420px working mask state
  var srcCanvas = document.createElement('canvas');
  var srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  var srcW = 0, srcH = 0;
  var srcOrigData = null;

  var workW = 0, workH = 0, workN = 0;
  var workRGBA = null;
  var labL = null, labA = null, labB = null;
  var sobelG = null;
  var mask = null;
  var bfsQueue = null;
  var bfsVisited = null;
  var tempBuf = null;
  var bgClusters = [];
  var undoStack = [];
  var MAX_UNDO = 10;
  var BRUSH_RADIUS_WORK = 15;

  function postRN(obj) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(obj));
    }
  }

  // Precomputed sRGB -> Linear LUT
  var SRGB_LUT = new Float32Array(256);
  for (var li = 0; li < 256; li++) {
    var v = li / 255.0;
    SRGB_LUT[li] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  function labF(t) {
    return t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16.0 / 116.0);
  }

  function buildWorkFeatures() {
    var i, p;
    labL = new Float32Array(workN);
    labA = new Float32Array(workN);
    labB = new Float32Array(workN);
    sobelG = new Float32Array(workN);
    bfsQueue = new Int32Array(workN);
    bfsVisited = new Uint8Array(workN);
    tempBuf = new Uint8Array(workN);

    for (i = 0, p = 0; i < workN; i++, p += 4) {
      var r = SRGB_LUT[workRGBA[p]];
      var g = SRGB_LUT[workRGBA[p + 1]];
      var b = SRGB_LUT[workRGBA[p + 2]];
      var x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
      var y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750);
      var z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
      var fx = labF(x), fy = labF(y), fz = labF(z);
      labL[i] = 116.0 * fy - 16.0;
      labA[i] = 500.0 * (fx - fy);
      labB[i] = 200.0 * (fy - fz);
    }

    // 3x3 Sobel gradient magnitude on L* channel
    for (var wy = 1; wy < workH - 1; wy++) {
      var row = wy * workW;
      for (var wx = 1; wx < workW - 1; wx++) {
        var c = row + wx;
        var tl = labL[c - workW - 1], tc = labL[c - workW], tr = labL[c - workW + 1];
        var ml = labL[c - 1],                              mr = labL[c + 1];
        var bl = labL[c + workW - 1], bc = labL[c + workW], br = labL[c + workW + 1];
        var gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        var gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        sobelG[c] = Math.sqrt(gx * gx + gy * gy) * 0.32;
      }
    }

    // 4-border adaptive background clustering into 5 Lab clusters
    var samples = [];
    var stepX = Math.max(1, Math.floor(workW / 44));
    var stepY = Math.max(1, Math.floor(workH / 44));
    var insetX = Math.min(2, workW - 1);
    var insetY = Math.min(2, workH - 1);
    for (var xk = insetX; xk < workW - insetX; xk += stepX) {
      samples.push(insetY * workW + xk);
      samples.push((workH - 1 - insetY) * workW + xk);
    }
    for (var yk = insetY; yk < workH - insetY; yk += stepY) {
      samples.push(yk * workW + insetX);
      samples.push(yk * workW + (workW - 1 - insetX));
    }

    bgClusters = [];
    if (samples.length > 0) {
      // Farthest-first 5 seeds
      var s0 = samples[0];
      bgClusters.push({ L: labL[s0], a: labA[s0], b: labB[s0] });
      while (bgClusters.length < 5) {
        var bestIdx = samples[0], bestDist = -1;
        for (var si = 0; si < samples.length; si++) {
          var idx = samples[si];
          var md = 1e9;
          for (var ci = 0; ci < bgClusters.length; ci++) {
            var dL = labL[idx] - bgClusters[ci].L;
            var da = labA[idx] - bgClusters[ci].a;
            var db = labB[idx] - bgClusters[ci].b;
            var d2 = dL * dL + da * da + db * db;
            if (d2 < md) md = d2;
          }
          if (md > bestDist) { bestDist = md; bestIdx = idx; }
        }
        bgClusters.push({ L: labL[bestIdx], a: labA[bestIdx], b: labB[bestIdx] });
      }
      // 5 k-means refinement iterations
      var sumsL = new Float64Array(5), sumsA = new Float64Array(5), sumsB = new Float64Array(5);
      var cnts = new Int32Array(5);
      for (var it = 0; it < 5; it++) {
        sumsL.fill(0); sumsA.fill(0); sumsB.fill(0); cnts.fill(0);
        for (var si2 = 0; si2 < samples.length; si2++) {
          var id2 = samples[si2];
          var bestK = 0, minK = 1e9;
          for (var k = 0; k < 5; k++) {
            var dL2 = labL[id2] - bgClusters[k].L;
            var da2 = labA[id2] - bgClusters[k].a;
            var db2 = labB[id2] - bgClusters[k].b;
            var dist2 = dL2 * dL2 + da2 * da2 + db2 * db2;
            if (dist2 < minK) { minK = dist2; bestK = k; }
          }
          sumsL[bestK] += labL[id2];
          sumsA[bestK] += labA[id2];
          sumsB[bestK] += labB[id2];
          cnts[bestK]++;
        }
        for (var k2 = 0; k2 < 5; k2++) {
          if (cnts[k2] > 0) {
            bgClusters[k2].L = sumsL[k2] / cnts[k2];
            bgClusters[k2].a = sumsA[k2] / cnts[k2];
            bgClusters[k2].b = sumsB[k2] / cnts[k2];
          }
        }
      }
    }
  }

  function minClusterDistSq(idx) {
    var l = labL[idx], a = labA[idx], b = labB[idx];
    var minD = 1e9;
    for (var k = 0; k < bgClusters.length; k++) {
      var c = bgClusters[k];
      var dL = l - c.L, da = a - c.a, db = b - c.b;
      var d2 = dL * dL + da * da + db * db;
      if (d2 < minD) minD = d2;
    }
    return minD;
  }

  function runMorphCloseAndLargestCC() {
    var i, x, y;
    // Fast 3x3 Dilate -> Erode (morphological close fills tiny interior pinholes)
    tempBuf.fill(0);
    for (y = 1; y < workH - 1; y++) {
      var r = y * workW;
      for (x = 1; x < workW - 1; x++) {
        var idx = r + x;
        if (
          mask[idx] > 127 ||
          mask[idx - 1] > 127 || mask[idx + 1] > 127 ||
          mask[idx - workW] > 127 || mask[idx + workW] > 127 ||
          mask[idx - workW - 1] > 127 || mask[idx - workW + 1] > 127 ||
          mask[idx + workW - 1] > 127 || mask[idx + workW + 1] > 127
        ) {
          tempBuf[idx] = 255;
        }
      }
    }
    for (y = 1; y < workH - 1; y++) {
      var r2 = y * workW;
      for (x = 1; x < workW - 1; x++) {
        var idx2 = r2 + x;
        if (
          tempBuf[idx2] &&
          tempBuf[idx2 - 1] && tempBuf[idx2 + 1] &&
          tempBuf[idx2 - workW] && tempBuf[idx2 + workW] &&
          tempBuf[idx2 - workW - 1] && tempBuf[idx2 - workW + 1] &&
          tempBuf[idx2 + workW - 1] && tempBuf[idx2 + workW + 1]
        ) {
          mask[idx2] = 255;
        } else {
          mask[idx2] = 0;
        }
      }
    }

    // Connected components: discard specks < 1.5% of dominant component area
    bfsVisited.fill(0);
    var comps = [];
    var maxArea = 0;
    for (i = 0; i < workN; i++) {
      if (mask[i] <= 127 || bfsVisited[i]) continue;
      var qh = 0, qt = 0;
      bfsQueue[qt++] = i;
      bfsVisited[i] = 1;
      var members = [];
      while (qh < qt) {
        var cur = bfsQueue[qh++];
        members.push(cur);
        var cx = cur % workW;
        var cy = (cur / workW) | 0;
        if (cx > 0 && !bfsVisited[cur - 1] && mask[cur - 1] > 127) { bfsVisited[cur - 1] = 1; bfsQueue[qt++] = cur - 1; }
        if (cx + 1 < workW && !bfsVisited[cur + 1] && mask[cur + 1] > 127) { bfsVisited[cur + 1] = 1; bfsQueue[qt++] = cur + 1; }
        if (cy > 0 && !bfsVisited[cur - workW] && mask[cur - workW] > 127) { bfsVisited[cur - workW] = 1; bfsQueue[qt++] = cur - workW; }
        if (cy + 1 < workH && !bfsVisited[cur + workW] && mask[cur + workW] > 127) { bfsVisited[cur + workW] = 1; bfsQueue[qt++] = cur + workW; }
      }
      if (members.length > maxArea) maxArea = members.length;
      comps.push(members);
    }

    var minKeep = Math.max(16, maxArea * 0.015);
    for (var cIdx = 0; cIdx < comps.length; cIdx++) {
      var list = comps[cIdx];
      if (list.length < minKeep) {
        for (var m = 0; m < list.length; m++) {
          mask[list[m]] = 0;
        }
      }
    }
  }

  function runAutoSegmentation(tolVal) {
    if (!workN) return;
    var tolSq = tolVal * tolVal;
    var seedTolSq = (tolVal * 1.18) * (tolVal * 1.18);
    var edgeBarrier = 17.0 + tolVal * 0.55;

    bfsVisited.fill(0);
    var qh = 0, qt = 0;
    var x, y, idx;

    // Seed from 4 borders
    for (x = 0; x < workW; x++) {
      idx = x;
      if (!bfsVisited[idx] && minClusterDistSq(idx) < seedTolSq) { bfsVisited[idx] = 1; bfsQueue[qt++] = idx; }
      idx = (workH - 1) * workW + x;
      if (!bfsVisited[idx] && minClusterDistSq(idx) < seedTolSq) { bfsVisited[idx] = 1; bfsQueue[qt++] = idx; }
    }
    for (y = 1; y < workH - 1; y++) {
      idx = y * workW;
      if (!bfsVisited[idx] && minClusterDistSq(idx) < seedTolSq) { bfsVisited[idx] = 1; bfsQueue[qt++] = idx; }
      idx = y * workW + (workW - 1);
      if (!bfsVisited[idx] && minClusterDistSq(idx) < seedTolSq) { bfsVisited[idx] = 1; bfsQueue[qt++] = idx; }
    }

    while (qh < qt) {
      var cur = bfsQueue[qh++];
      var cx = cur % workW;
      var cy = (cur / workW) | 0;
      var n;
      if (cx > 0) {
        n = cur - 1;
        if (!bfsVisited[n] && sobelG[n] < edgeBarrier && minClusterDistSq(n) < tolSq) {
          bfsVisited[n] = 1; bfsQueue[qt++] = n;
        }
      }
      if (cx + 1 < workW) {
        n = cur + 1;
        if (!bfsVisited[n] && sobelG[n] < edgeBarrier && minClusterDistSq(n) < tolSq) {
          bfsVisited[n] = 1; bfsQueue[qt++] = n;
        }
      }
      if (cy > 0) {
        n = cur - workW;
        if (!bfsVisited[n] && sobelG[n] < edgeBarrier && minClusterDistSq(n) < tolSq) {
          bfsVisited[n] = 1; bfsQueue[qt++] = n;
        }
      }
      if (cy + 1 < workH) {
        n = cur + workW;
        if (!bfsVisited[n] && sobelG[n] < edgeBarrier && minClusterDistSq(n) < tolSq) {
          bfsVisited[n] = 1; bfsQueue[qt++] = n;
        }
      }
    }

    var fgCount = 0;
    for (var i = 0; i < workN; i++) {
      if (bfsVisited[i]) {
        mask[i] = 0;
      } else {
        mask[i] = 255;
        fgCount++;
      }
    }

    // Fallback protection: if almost everything was erased, keep central region intact
    if (fgCount < workN * 0.025) {
      for (var yy = 0; yy < workH; yy++) {
        for (var xx = 0; xx < workW; xx++) {
          var dx = (xx - workW * 0.5) / (workW * 0.38);
          var dy = (yy - workH * 0.5) / (workH * 0.42);
          mask[yy * workW + xx] = (dx * dx + dy * dy <= 1.0) ? 255 : 0;
        }
      }
    }

    runMorphCloseAndLargestCC();
    renderWorkPreview();
  }

  function pushUndo() {
    if (!mask) return;
    undoStack.push(new Uint8Array(mask));
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    notifyStats();
  }

  function runMagicWandAt(wx, wy) {
    if (!mask || wx < 0 || wx >= workW || wy < 0 || wy >= workH) return;
    pushUndo();
    var seedIdx = wy * workW + wx;
    var sL = labL[seedIdx], sA = labA[seedIdx], sB = labB[seedIdx];
    var tol = Math.max(12, Math.min(65, tolerance)) * 1.08;
    var tolSq = tol * tol;
    var edgeBarrier = 20.0 + tolerance * 0.58;

    bfsVisited.fill(0);
    var qh = 0, qt = 0;
    bfsVisited[seedIdx] = 1;
    bfsQueue[qt++] = seedIdx;
    mask[seedIdx] = 0;

    while (qh < qt) {
      var cur = bfsQueue[qh++];
      var cx = cur % workW;
      var cy = (cur / workW) | 0;
      var nbrs = [];
      if (cx > 0) nbrs.push(cur - 1);
      if (cx + 1 < workW) nbrs.push(cur + 1);
      if (cy > 0) nbrs.push(cur - workW);
      if (cy + 1 < workH) nbrs.push(cur + workW);
      for (var k = 0; k < nbrs.length; k++) {
        var n = nbrs[k];
        if (bfsVisited[n] || mask[n] === 0) continue;
        if (sobelG[n] >= edgeBarrier) continue;
        var dL = labL[n] - sL, da = labA[n] - sA, db = labB[n] - sB;
        if (dL * dL + da * da + db * db < tolSq) {
          bfsVisited[n] = 1;
          mask[n] = 0;
          bfsQueue[qt++] = n;
        }
      }
    }
    renderWorkPreview();
    notifyStats();
  }

  function paintBrushSegment(x0, y0, x1, y1, val) {
    var dist = Math.hypot(x1 - x0, y1 - y0);
    var steps = Math.max(1, Math.ceil(dist / 3));
    var r = BRUSH_RADIUS_WORK;
    var rSq = r * r;
    for (var s = 0; s <= steps; s++) {
      var t = s / steps;
      var cx = Math.round(x0 + (x1 - x0) * t);
      var cy = Math.round(y0 + (y1 - y0) * t);
      var minY = Math.max(0, cy - r), maxY = Math.min(workH - 1, cy + r);
      var minX = Math.max(0, cx - r), maxX = Math.min(workW - 1, cx + r);
      for (var yy = minY; yy <= maxY; yy++) {
        var dy = yy - cy;
        var row = yy * workW;
        for (var xx = minX; xx <= maxX; xx++) {
          var dx = xx - cx;
          if (dx * dx + dy * dy <= rSq) {
            mask[row + xx] = val;
          }
        }
      }
    }
  }

  function renderWorkPreview() {
    if (!workRGBA || !mask) return;
    viewCanvas.width = workW;
    viewCanvas.height = workH;
    var out = viewCtx.createImageData(workW, workH);
    var od = out.data;
    var showGhost = (toolMode === 'keep' || toolMode === 'erase');

    for (var i = 0, p = 0; i < workN; i++, p += 4) {
      var m = mask[i];
      var r = workRGBA[p], g = workRGBA[p + 1], b = workRGBA[p + 2];
      if (m > 127) {
        // Highlight crisp perimeter halo for clear visual cut line feedback
        var x = i % workW, y = (i / workW) | 0;
        var isEdge = (
          x === 0 || x === workW - 1 || y === 0 || y === workH - 1 ||
          mask[i - 1] <= 127 || mask[i + 1] <= 127 ||
          mask[i - workW] <= 127 || mask[i + workW] <= 127
        );
        if (isEdge) {
          od[p] = Math.round(r * 0.45 + 36 * 0.55);
          od[p + 1] = Math.round(g * 0.45 + 107 * 0.55);
          od[p + 2] = Math.round(b * 0.45 + 253 * 0.55);
          od[p + 3] = 255;
        } else {
          od[p] = r;
          od[p + 1] = g;
          od[p + 2] = b;
          od[p + 3] = 255;
        }
      } else if (showGhost) {
        od[p] = r;
        od[p + 1] = g;
        od[p + 2] = b;
        od[p + 3] = 34; // faint ghost so user can see where to brush Keep
      } else {
        od[p] = 0; od[p + 1] = 0; od[p + 2] = 0; od[p + 3] = 0;
      }
    }
    viewCtx.putImageData(out, 0, 0);
  }

  function notifyStats() {
    var fg = 0;
    if (mask) {
      for (var i = 0; i < workN; i++) if (mask[i] > 127) fg++;
    }
    postRN({
      type: 'maskUpdated',
      undoCount: undoStack.length,
      fgPct: workN ? Math.round((fg / workN) * 100) : 0
    });
  }

  // Interactive pointer / touch bindings
  function canvasCoordsFromClient(cx, cy) {
    var rect = viewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    var nx = (cx - rect.left) / rect.width;
    var ny = (cy - rect.top) / rect.height;
    return {
      x: Math.max(0, Math.min(workW - 1, Math.round(nx * workW))),
      y: Math.max(0, Math.min(workH - 1, Math.round(ny * workH)))
    };
  }

  function showBrushRing(cx, cy) {
    if (toolMode !== 'keep' && toolMode !== 'erase') {
      brushRing.style.display = 'none';
      return;
    }
    var rect = viewCanvas.getBoundingClientRect();
    var pxScale = rect.width ? (rect.width / Math.max(1, workW)) : 1;
    var dia = Math.max(22, Math.round(BRUSH_RADIUS_WORK * 2 * pxScale));
    brushRing.style.width = dia + 'px';
    brushRing.style.height = dia + 'px';
    brushRing.style.left = cx + 'px';
    brushRing.style.top = cy + 'px';
    brushRing.style.borderColor = toolMode === 'keep' ? '#246BFD' : '#FF5A6E';
    brushRing.style.background = toolMode === 'keep'
      ? 'rgba(36, 107, 253, 0.16)'
      : 'rgba(255, 90, 110, 0.18)';
    brushRing.style.display = 'block';
  }

  var stroking = false;
  var prevWorkPt = null;

  function onTouchDown(cx, cy) {
    postRN({ type: 'touchStart' });
    var pt = canvasCoordsFromClient(cx, cy);
    if (toolMode === 'wand') {
      runMagicWandAt(pt.x, pt.y);
      return;
    }
    if (toolMode === 'keep' || toolMode === 'erase') {
      pushUndo();
      stroking = true;
      prevWorkPt = pt;
      paintBrushSegment(pt.x, pt.y, pt.x, pt.y, toolMode === 'keep' ? 255 : 0);
      showBrushRing(cx, cy);
      renderWorkPreview();
    }
  }

  function onTouchMove(cx, cy) {
    if (!stroking || !prevWorkPt) return;
    var pt = canvasCoordsFromClient(cx, cy);
    paintBrushSegment(prevWorkPt.x, prevWorkPt.y, pt.x, pt.y, toolMode === 'keep' ? 255 : 0);
    prevWorkPt = pt;
    showBrushRing(cx, cy);
    renderWorkPreview();
  }

  function onTouchUp() {
    if (stroking) {
      stroking = false;
      prevWorkPt = null;
      notifyStats();
    }
    brushRing.style.display = 'none';
    postRN({ type: 'touchEnd' });
  }

  viewCanvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    if (e.touches[0]) onTouchDown(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  viewCanvas.addEventListener('touchmove', function(e) {
    e.preventDefault();
    if (e.touches[0]) onTouchMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  viewCanvas.addEventListener('touchend', function(e) {
    e.preventDefault();
    onTouchUp();
  }, { passive: false });
  viewCanvas.addEventListener('touchcancel', function() {
    onTouchUp();
  }, { passive: true });

  // Mouse fallback for Expo web preview
  var mouseDown = false;
  viewCanvas.addEventListener('mousedown', function(e) {
    mouseDown = true;
    onTouchDown(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', function(e) {
    if (mouseDown) onTouchMove(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', function() {
    if (mouseDown) {
      mouseDown = false;
      onTouchUp();
    }
  });

  // ── Pure-JS DSP, Tight Crop, Contour Trace & 3D Geometric Guesser ─────────
  function clamp255(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }

  function rgbToHex(r, g, b) {
    return '#' +
      clamp255(r).toString(16).padStart(2, '0') +
      clamp255(g).toString(16).padStart(2, '0') +
      clamp255(b).toString(16).padStart(2, '0');
  }

  function traceMooreBoundary(binMask, sz) {
    var sx = -1, sy = -1;
    outer: for (var y = 1; y < sz - 1; y++) {
      for (var x = 1; x < sz - 1; x++) {
        if (binMask[y * sz + x]) { sx = x; sy = y; break outer; }
      }
    }
    if (sx < 0) return [];
    // Clockwise 8-neighbor offsets starting West (6)
    var dx = [0, 1, 1, 1, 0, -1, -1, -1];
    var dy = [-1, -1, 0, 1, 1, 1, 0, -1];
    var cx = sx, cy = sy;
    var backDir = 6; // entered from left (blank pixel)
    var pts = [{ x: sx, y: sy }];
    var startNextX = -1, startNextY = -1;
    var maxSteps = 48000;

    for (var step = 0; step < maxSteps; step++) {
      var found = false;
      var scanStart = (backDir + 1) & 7;
      for (var k = 0; k < 8; k++) {
        var dir = (scanStart + k) & 7;
        var nx = cx + dx[dir];
        var ny = cy + dy[dir];
        if (nx >= 0 && nx < sz && ny >= 0 && ny < sz && binMask[ny * sz + nx]) {
          var prevDir = (dir + 4) & 7; // opposite of entry direction
          // Next pixel's backtrack comes from pixel just before dir in clockwise scan
          var enterFrom = (dir + 7) & 7;
          // Compute direction index from (nx,ny) back to last empty pixel (cx + dx[enterFrom], cy + dy[enterFrom])
          var ex = cx + dx[enterFrom] - nx;
          var ey = cy + dy[enterFrom] - ny;
          for (var bd = 0; bd < 8; bd++) {
            if (dx[bd] === ex && dy[bd] === ey) { backDir = bd; break; }
          }
          cx = nx; cy = ny;
          if (step === 0) { startNextX = cx; startNextY = cy; }
          else if (cx === sx && cy === sy) { found = false; break; }
          pts.push({ x: cx, y: cy });
          found = true;
          break;
        }
      }
      if (!found) break;
    }
    return pts;
  }

  function perpDist(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
    return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / Math.sqrt(len2);
  }

  function rdpSlice(pts, start, end, eps, keep) {
    var maxD = 0, idx = start;
    var a = pts[start], b = pts[end];
    for (var i = start + 1; i < end; i++) {
      var d = perpDist(pts[i], a, b);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps && idx > start && idx < end) {
      keep[idx] = 1;
      rdpSlice(pts, start, idx, eps, keep);
      rdpSlice(pts, idx, end, eps, keep);
    }
  }

  function simplifyClosedContour(rawPts) {
    if (!rawPts || rawPts.length < 8) {
      return [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }];
    }
    // Find two antipodal extreme points on closed loop to split into two open chains
    var minIdx = 0, maxIdx = 0;
    for (var i = 1; i < rawPts.length; i++) {
      if (rawPts[i].y < rawPts[minIdx].y) minIdx = i;
      if (rawPts[i].y > rawPts[maxIdx].y) maxIdx = i;
    }
    if (minIdx === maxIdx) maxIdx = Math.floor(rawPts.length / 2);

    function runPass(eps) {
      var chainA = [], chainB = [];
      var cur = minIdx;
      while (true) {
        chainA.push(rawPts[cur]);
        if (cur === maxIdx) break;
        cur = (cur + 1) % rawPts.length;
      }
      cur = maxIdx;
      while (true) {
        chainB.push(rawPts[cur]);
        if (cur === minIdx) break;
        cur = (cur + 1) % rawPts.length;
      }
      function simplifyOpen(arr) {
        if (arr.length < 3) return arr;
        var keep = new Uint8Array(arr.length);
        keep[0] = 1; keep[arr.length - 1] = 1;
        rdpSlice(arr, 0, arr.length - 1, eps, keep);
        var out = [];
        for (var k = 0; k < arr.length; k++) if (keep[k]) out.push(arr[k]);
        return out;
      }
      var sA = simplifyOpen(chainA);
      var sB = simplifyOpen(chainB);
      return sA.slice(0, -1).concat(sB.slice(0, -1));
    }

    // Tune epsilon to land neatly between 16 and 26 clean foldable paper edges
    var lo = 0.8, hi = 18.0, best = runPass(3.2);
    for (var iter = 0; iter < 7; iter++) {
      var mid = (lo + hi) * 0.5;
      var cand = runPass(mid);
      if (cand.length >= 16 && cand.length <= 26) {
        best = cand;
        break;
      }
      if (cand.length > 26) lo = mid;
      else hi = mid;
      if (cand.length >= 8) best = cand;
    }

    // Subtle 1-pass Chaikin smoothing if <= 14 vertices, then clamp <= 28 points
    if (best.length >= 5 && best.length <= 14) {
      var smooth = [];
      for (var j = 0; j < best.length; j++) {
        var p0 = best[j];
        var p1 = best[(j + 1) % best.length];
        smooth.push({ x: p0.x * 0.75 + p1.x * 0.25, y: p0.y * 0.75 + p1.y * 0.25 });
        smooth.push({ x: p0.x * 0.25 + p1.x * 0.75, y: p0.y * 0.25 + p1.y * 0.75 });
      }
      best = smooth;
    }
    return best;
  }

  function convexHullArea(pts) {
    if (!pts || pts.length < 3) return 1;
    var sorted = pts.slice().sort(function(a, b) {
      return a.x !== b.x ? a.x - b.x : a.y - b.y;
    });
    function cross(o, a, b) {
      return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    }
    var lower = [];
    for (var i = 0; i < sorted.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], sorted[i]) <= 0) {
        lower.pop();
      }
      lower.push(sorted[i]);
    }
    var upper = [];
    for (var j = sorted.length - 1; j >= 0; j--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], sorted[j]) <= 0) {
        upper.pop();
      }
      upper.push(sorted[j]);
    }
    var hull = lower.slice(0, -1).concat(upper.slice(0, -1));
    if (hull.length < 3) return 1;
    var area2 = 0;
    for (var k = 0; k < hull.length; k++) {
      var a = hull[k], b = hull[(k + 1) % hull.length];
      area2 += a.x * b.y - b.x * a.y;
    }
    return Math.max(1, Math.abs(area2) * 0.5);
  }

  function extractBandPalette(imgData, w, h, alphaThresh) {
    var d = imgData.data;
    var buckets = {};
    // Scan foreground pixels within 6px of boundary
    for (var y = 0; y < h; y += 2) {
      for (var x = 0; x < w; x += 2) {
        var idx = (y * w + x) * 4;
        if (d[idx + 3] < alphaThresh) continue;
        // Fast 6px axis/diag neighborhood check for non-opaque edge
        var nearEdge = (
          x < 6 || y < 6 || x >= w - 6 || y >= h - 6 ||
          d[(y * w + (x - 5)) * 4 + 3] < alphaThresh ||
          d[(y * w + (x + 5)) * 4 + 3] < alphaThresh ||
          d[((y - 5) * w + x) * 4 + 3] < alphaThresh ||
          d[((y + 5) * w + x) * 4 + 3] < alphaThresh
        );
        if (!nearEdge) continue;
        var r = d[idx], g = d[idx + 1], b = d[idx + 2];
        var qr = (r >> 4) << 4, qg = (g >> 4) << 4, qb = (b >> 4) << 4;
        var key = (qr << 16) | (qg << 8) | qb;
        if (!buckets[key]) {
          buckets[key] = { r: 0, g: 0, b: 0, count: 0, satSum: 0 };
        }
        var maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        var sat = maxC - minC;
        buckets[key].r += r;
        buckets[key].g += g;
        buckets[key].b += b;
        buckets[key].satSum += sat;
        buckets[key].count++;
      }
    }

    var list = Object.keys(buckets).map(function(k) {
      var bkt = buckets[k];
      var avgSat = bkt.satSum / bkt.count;
      return {
        r: Math.round(bkt.r / bkt.count),
        g: Math.round(bkt.g / bkt.count),
        b: Math.round(bkt.b / bkt.count),
        score: bkt.count * (1 + avgSat / 140.0)
      };
    });
    list.sort(function(a, b) { return b.score - a.score; });

    var chosen = [];
    for (var i = 0; i < list.length && chosen.length < 5; i++) {
      var cand = list[i];
      var distinct = true;
      for (var c = 0; c < chosen.length; c++) {
        var dist = Math.hypot(cand.r - chosen[c].r, cand.g - chosen[c].g, cand.b - chosen[c].b);
        if (dist < 42) { distinct = false; break; }
      }
      if (distinct) chosen.push(cand);
    }

    var hexes = chosen.map(function(c) { return rgbToHex(c.r, c.g, c.b); });
    var primary = hexes[0] || '#2ec4b6';
    var fallbacks = [primary, '#3b78f0', '#f97316', '#10b981', '#0f2238'];
    for (var f = 0; f < fallbacks.length && hexes.length < 5; f++) {
      if (hexes.indexOf(fallbacks[f]) === -1) hexes.push(fallbacks[f]);
    }
    return { primary: primary, swatches: hexes.slice(0, 5) };
  }

  function exportCutoutAssets() {
    if (!srcOrigData || !mask || !srcW || !srcH) {
      postRN({ type: 'error', message: 'Image not loaded yet.' });
      return;
    }
    busyPill.textContent = 'Building Crisp 3D...';
    busyPill.style.display = 'block';

    setTimeout(function() {
      try {
        var hiLen = srcW * srcH;
        var hiAlpha = new Uint8Array(hiLen);
        var hr = new Uint8ClampedArray(hiLen * 4);
        hr.set(srcOrigData);

        // 1. Bilinear upsample 420px mask -> srcW x srcH + thresholded crisp feather
        var sxRatio = workW / srcW;
        var syRatio = workH / srcH;
        var x0 = srcW, y0 = srcH, x1 = -1, y1 = -1;

        for (var y = 0; y < srcH; y++) {
          var wy = Math.min(workH - 1.001, Math.max(0, y * syRatio));
          var iy = wy | 0;
          var fy = wy - iy;
          var r0 = iy * workW;
          var r1 = Math.min(workH - 1, iy + 1) * workW;
          for (var x = 0; x < srcW; x++) {
            var wx = Math.min(workW - 1.001, Math.max(0, x * sxRatio));
            var ix = wx | 0;
            var fx = wx - ix;
            var m00 = mask[r0 + ix], m10 = mask[r0 + Math.min(workW - 1, ix + 1)];
            var m01 = mask[r1 + ix], m11 = mask[r1 + Math.min(workW - 1, ix + 1)];
            var interp = (m00 * (1 - fx) + m10 * fx) * (1 - fy) + (m01 * (1 - fx) + m11 * fx) * fy;
            // Crisp S-ramp to prevent halo blur while anti-aliasing outer pixel
            var a = interp <= 90 ? 0 : (interp >= 185 ? 255 : Math.round(((interp - 90) / 95) * 255));
            var hiIdx = y * srcW + x;
            hiAlpha[hiIdx] = a;
            var p = hiIdx * 4;
            hr[p + 3] = a;
            if (a > 24) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
          }
        }

        if (x1 <= x0 || y1 <= y0) {
          x0 = 0; y0 = 0; x1 = srcW - 1; y1 = srcH - 1;
        }

        // Foreground color decontamination on semi-transparent boundary pixels
        for (var dy = Math.max(2, y0); dy <= Math.min(srcH - 3, y1); dy++) {
          for (var dx = Math.max(2, x0); dx <= Math.min(srcW - 3, x1); dx++) {
            var di = dy * srcW + dx;
            var aa = hiAlpha[di];
            if (aa > 0 && aa < 250) {
              var sumR = 0, sumG = 0, sumB = 0, cnt = 0;
              var offs = [-2, 2, -2 * srcW, 2 * srcW, -srcW - 1, -srcW + 1, srcW - 1, srcW + 1];
              for (var oi = 0; oi < offs.length; oi++) {
                var ni = di + offs[oi];
                if (ni >= 0 && ni < hiLen && hiAlpha[ni] === 255) {
                  var np = ni * 4;
                  sumR += hr[np]; sumG += hr[np + 1]; sumB += hr[np + 2]; cnt++;
                }
              }
              if (cnt > 0) {
                var dp = di * 4;
                var ir = sumR / cnt, ig = sumG / cnt, ib = sumB / cnt;
                hr[dp] = clamp255(hr[dp] * 0.35 + ir * 0.65);
                hr[dp + 1] = clamp255(hr[dp + 1] * 0.35 + ig * 0.65);
                hr[dp + 2] = clamp255(hr[dp + 2] * 0.35 + ib * 0.65);
              }
            }
          }
        }

        // Tight bounding-box auto-crop + 12px clean studio margin
        var margin = 12;
        var cropW = (x1 - x0 + 1) + margin * 2;
        var cropH = (y1 - y0 + 1) + margin * 2;
        var cropCanvas = document.createElement('canvas');
        cropCanvas.width = cropW;
        cropCanvas.height = cropH;
        var cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
        var cropImg = cropCtx.createImageData(cropW, cropH);
        var cd = cropImg.data;

        for (var cy = y0; cy <= y1; cy++) {
          var dstY = cy - y0 + margin;
          for (var cx = x0; cx <= x1; cx++) {
            var dstX = cx - x0 + margin;
            var sp = (cy * srcW + cx) * 4;
            var tp = (dstY * cropW + dstX) * 4;
            cd[tp] = hr[sp];
            cd[tp + 1] = hr[sp + 1];
            cd[tp + 2] = hr[sp + 2];
            cd[tp + 3] = hr[sp + 3];
          }
        }

        // 2. Toggleable On-Device Quality Enhancement (foreground only)
        if (enhanceQuality) {
          var meanR = 0, meanG = 0, meanB = 0, fgCnt = 0;
          var totalCropPx = cropW * cropH;
          for (var pi = 0; pi < totalCropPx; pi++) {
            var idxP = pi * 4;
            if (cd[idxP + 3] > 200) {
              meanR += cd[idxP]; meanG += cd[idxP + 1]; meanB += cd[idxP + 2]; fgCnt++;
            }
          }
          if (fgCnt > 40) {
            meanR /= fgCnt; meanG /= fgCnt; meanB /= fgCnt;
            var avgGray = (meanR + meanG + meanB) / 3.0;
            var gR = Math.max(0.84, Math.min(1.18, avgGray / Math.max(1, meanR)));
            var gG = Math.max(0.84, Math.min(1.18, avgGray / Math.max(1, meanG)));
            var gB = Math.max(0.84, Math.min(1.18, avgGray / Math.max(1, meanB)));
            // Subtle 60% blend to keep natural warmth while fixing severe indoor casts
            gR = 1 + (gR - 1) * 0.6;
            gG = 1 + (gG - 1) * 0.6;
            gB = 1 + (gB - 1) * 0.6;

            for (var pi2 = 0; pi2 < totalCropPx; pi2++) {
              var p2 = pi2 * 4;
              if (cd[p2 + 3] < 24) continue;
              var rr = cd[p2] * gR;
              var gg = cd[p2 + 1] * gG;
              var bb = cd[p2 + 2] * gB;

              // Midtone adaptive S-curve + +12% vibrance lift
              var luma = (rr + gg + bb) / 3.0;
              var normL = luma / 255.0;
              var sL = normL + 0.065 * Math.sin(normL * Math.PI * 2.0 - Math.PI) * -1.0;
              var boost = luma > 8 ? (sL * 255.0) / luma : 1.0;
              rr *= boost; gg *= boost; bb *= boost;

              var mid = (rr + gg + bb) / 3.0;
              var vib = 1.12;
              cd[p2] = clamp255(mid + (rr - mid) * vib);
              cd[p2 + 1] = clamp255(mid + (gg - mid) * vib);
              cd[p2 + 2] = clamp255(mid + (bb - mid) * vib);
            }

            // 3x3 Unsharp Mask (amount 0.45) strictly on opaque foreground
            var blurCopy = new Uint8ClampedArray(cd);
            var amt = 0.45;
            for (var uy = 1; uy < cropH - 1; uy++) {
              for (var ux = 1; ux < cropW - 1; ux++) {
                var ui = (uy * cropW + ux) * 4;
                if (blurCopy[ui + 3] < 220) continue;
                var up = ((uy - 1) * cropW + ux) * 4;
                var dn = ((uy + 1) * cropW + ux) * 4;
                var lf = (uy * cropW + (ux - 1)) * 4;
                var rt = (uy * cropW + (ux + 1)) * 4;
                if (blurCopy[up + 3] < 200 || blurCopy[dn + 3] < 200 || blurCopy[lf + 3] < 200 || blurCopy[rt + 3] < 200) continue;
                for (var ch = 0; ch < 3; ch++) {
                  var avgN = (blurCopy[up + ch] + blurCopy[dn + ch] + blurCopy[lf + ch] + blurCopy[rt + ch] + blurCopy[ui + ch]) * 0.2;
                  cd[ui + ch] = clamp255(blurCopy[ui + ch] + (blurCopy[ui + ch] - avgN) * amt);
                }
              }
            }
          }
        }

        cropCtx.putImageData(cropImg, 0, 0);
        var trimmedBase64 = cropCanvas.toDataURL('image/png');

        // 3. Extract 6px Perimeter Color Band + 5 Swatches
        var pal = extractBandPalette(cropImg, cropW, cropH, 160);
        var edgeColorHex = pal.primary;
        var er = parseInt(edgeColorHex.slice(1, 3), 16) || 46;
        var eg = parseInt(edgeColorHex.slice(3, 5), 16) || 196;
        var eb = parseInt(edgeColorHex.slice(5, 7), 16) || 182;

        // 4. Mirrored Back PNG
        var mirCanvas = document.createElement('canvas');
        mirCanvas.width = cropW;
        mirCanvas.height = cropH;
        var mirCtx = mirCanvas.getContext('2d');
        mirCtx.translate(cropW, 0);
        mirCtx.scale(-1, 1);
        mirCtx.drawImage(cropCanvas, 0, 0);
        var mirroredBase64 = mirCanvas.toDataURL('image/png');

        // 5. Solid Color Back Silhouette PNG (matching exact mirrored alpha shape)
        var solCanvas = document.createElement('canvas');
        solCanvas.width = cropW;
        solCanvas.height = cropH;
        var solCtx = solCanvas.getContext('2d');
        var mirImg = mirCanvas.getContext('2d').getImageData(0, 0, cropW, cropH);
        var sd = mirImg.data;
        for (var si = 0; si < cropW * cropH * 4; si += 4) {
          if (sd[si + 3] > 0) {
            sd[si] = er;
            sd[si + 1] = eg;
            sd[si + 2] = eb;
          }
        }
        solCtx.putImageData(mirImg, 0, 0);
        var solidBackBase64 = solCanvas.toDataURL('image/png');

        // 6. 256x256 Contour Trace + Convex-Hull Solidity + Geometric Guesser
        var C_SZ = 256;
        var cCanvas = document.createElement('canvas');
        cCanvas.width = C_SZ;
        cCanvas.height = C_SZ;
        var cCtx = cCanvas.getContext('2d', { willReadFrequently: true });
        cCtx.drawImage(cropCanvas, 2, 2, C_SZ - 4, C_SZ - 4);
        var cData = cCtx.getImageData(0, 0, C_SZ, C_SZ).data;
        var binMask = new Uint8Array(C_SZ * C_SZ);
        var fgArea = 0;
        for (var bi = 0; bi < C_SZ * C_SZ; bi++) {
          if (cData[bi * 4 + 3] >= 96) {
            binMask[bi] = 1;
            fgArea++;
          }
        }

        var rawBoundary = traceMooreBoundary(binMask, C_SZ);
        var simpPts = simplifyClosedContour(rawBoundary);
        var hullArea = convexHullArea(rawBoundary.length >= 3 ? rawBoundary : simpPts);
        var solidity = Math.max(0.1, Math.min(1.0, fgArea / Math.max(1, hullArea)));

        // Normalize into 0..1 relative to crop area
        var contourNorm = simpPts.map(function(pt) {
          var nx = Math.max(0.01, Math.min(0.99, (pt.x - 2) / (C_SZ - 4)));
          var ny = Math.max(0.01, Math.min(0.99, (pt.y - 2) / (C_SZ - 4)));
          return { x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)) };
        });

        var aspect = cropW / Math.max(1, cropH);
        var guessedHeightCm = 18;
        var guessedDepthCm = 3.2;
        if (aspect < 0.58 || solidity < 0.72) {
          guessedHeightCm = 20;
          guessedDepthCm = 2.0;
        } else if (aspect > 1.35) {
          guessedHeightCm = 14;
          guessedDepthCm = 3.0;
        }

        var objH = guessedHeightCm * 10;
        var objW = objH * Math.max(0.35, Math.min(2.5, aspect));
        var perim = 0;
        for (var k = 0; k < contourNorm.length; k++) {
          var pa = contourNorm[k];
          var pb = contourNorm[(k + 1) % contourNorm.length];
          perim += Math.hypot((pb.x - pa.x) * objW, (pb.y - pa.y) * objH);
        }

        busyPill.style.display = 'none';
        postRN({
          type: 'exported',
          payload: {
            trimmedBase64: trimmedBase64,
            mirroredBase64: mirroredBase64,
            solidBackBase64: solidBackBase64,
            contourNorm: contourNorm,
            edgeColorHex: edgeColorHex,
            paletteSwatches: pal.swatches,
            guessedHeightCm: guessedHeightCm,
            guessedDepthCm: guessedDepthCm,
            suggestStand: true,
            perimeterMm: Math.max(120, Math.round(perim)),
            aspectRatio: Number(aspect.toFixed(3))
          }
        });
      } catch (err) {
        busyPill.style.display = 'none';
        postRN({ type: 'error', message: (err && err.message) || 'Export failed.' });
      }
    }, 20);
  }

  // Expose React Native WebView control hooks
  window.setVisionTool = function(mode) {
    toolMode = mode || 'auto';
    brushRing.style.display = 'none';
    renderWorkPreview();
  };

  window.setVisionTolerance = function(tol) {
    var nextTol = Math.max(12, Math.min(65, Number(tol) || 28));
    if (Math.abs(nextTol - tolerance) < 0.5) return;
    tolerance = nextTol;
    runAutoSegmentation(tolerance);
    notifyStats();
  };

  window.setVisionEnhance = function(on) {
    enhanceQuality = !!on;
  };

  window.visionUndo = function() {
    if (!undoStack.length) return;
    mask = undoStack.pop();
    renderWorkPreview();
    notifyStats();
  };

  window.requestVisionExport = function() {
    exportCutoutAssets();
  };

  window.loadVisionImage = function(dataUri, nextTol, nextEnhance) {
    if (typeof nextTol === 'number') tolerance = nextTol;
    if (typeof nextEnhance === 'boolean') enhanceQuality = nextEnhance;
    undoStack = [];
    busyPill.textContent = 'Lifting subject...';
    busyPill.style.display = 'block';

    var img = new Image();
    img.onload = function() {
      var nw = img.naturalWidth || 512;
      var nh = img.naturalHeight || 512;
      var maxSrc = 900;
      var sScale = Math.min(1, maxSrc / Math.max(nw, nh));
      srcW = Math.max(64, Math.round(nw * sScale));
      srcH = Math.max(64, Math.round(nh * sScale));
      srcCanvas.width = srcW;
      srcCanvas.height = srcH;
      srcCtx.clearRect(0, 0, srcW, srcH);
      srcCtx.drawImage(img, 0, 0, srcW, srcH);
      srcOrigData = srcCtx.getImageData(0, 0, srcW, srcH).data;

      var maxWork = 420;
      var wScale = Math.min(1, maxWork / Math.max(nw, nh));
      workW = Math.max(48, Math.round(nw * wScale));
      workH = Math.max(48, Math.round(nh * wScale));
      workN = workW * workH;

      var wc = document.createElement('canvas');
      wc.width = workW;
      wc.height = workH;
      var wctx = wc.getContext('2d');
      wctx.drawImage(img, 0, 0, workW, workH);
      workRGBA = wctx.getImageData(0, 0, workW, workH).data;
      mask = new Uint8Array(workN);

      buildWorkFeatures();
      runAutoSegmentation(tolerance);
      busyPill.style.display = 'none';
      postRN({ type: 'ready', width: srcW, height: srcH });
      notifyStats();
    };
    img.onerror = function() {
      busyPill.style.display = 'none';
      postRN({ type: 'error', message: 'Failed to decode photo on canvas.' });
    };
    img.src = dataUri;
  };

  if (cfg.imageDataUri) {
    window.loadVisionImage(cfg.imageDataUri, tolerance, enhanceQuality);
  }
})();
</script>
</body>
</html>`;
}
