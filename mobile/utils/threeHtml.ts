import THREE_MIN_JS from './vendor/threeMinBundle';
import { ContourPoint } from './sampleTemplates';
import { PapercraftMeshData } from '../modules/papercraft-engine/src';

export interface Studio3DPayload {
  imageUri: string;
  contour?: ContourPoint[];
  edgeColorHex?: string;
  heightCm: number;
  depthCm: number;
  includeStand?: boolean;
  meshData?: PapercraftMeshData | null;
  unfoldProgress: number; // 0..100
  spin: boolean;
}

/**
 * 100% OFFLINE Three.js r128 WebView engine (bundled locally via threeMinBundle.js — ZERO CDN URLs).
 * - When `meshData` is present: renders true reconstructed 3D low-poly papercraft vertices/faces
 *   with affine UV mapping onto cartoon.png + clean solid rim skirt colors + Folded 3D <-> Unfolded 2D interpolation.
 * - Preserves custom GLSL matte cardstock shader, mipmap-free LinearFilter sharpness,
 *   daylight circular turntable, 850ms intro swoop, and damped touch inertia.
 */
export function buildStudio3DHtml(initial: Studio3DPayload): string {
  const safeJson = JSON.stringify(initial).replace(/<\/script>/gi, '<\\/script>');
  const safeThree = THREE_MIN_JS.replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: linear-gradient(180deg, #EAF6FF 0%, #FFFFFF 100%);
    touch-action: none;
    user-select: none;
    font-family: system-ui, -apple-system, sans-serif;
  }
  #host { width: 100%; height: 100%; }
  #fallbackMsg {
    display: none;
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #64748B;
    font-size: 13px;
    padding: 20px;
  }
</style>
</head>
<body>
<div id="host"></div>
<div id="fallbackMsg">Offline 3D engine failed to initialize WebGL.</div>
<script>${safeThree}</script>
<script>
(function() {
  var state = ${safeJson};
  if (typeof THREE === 'undefined') {
    document.getElementById('fallbackMsg').style.display = 'flex';
    return;
  }

  var host = document.getElementById('host');
  var w = window.innerWidth || 340;
  var h = window.innerHeight || 280;

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 2, 3));
  renderer.setSize(w, h);
  host.appendChild(renderer.domElement);

  var maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy
    ? renderer.capabilities.getMaxAnisotropy()
    : 4;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
  camera.position.set(0, 0.45, 7.6);

  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  var dir1 = new THREE.DirectionalLight(0xffffff, 0.55);
  dir1.position.set(3, 6, 6);
  scene.add(dir1);
  var dir2 = new THREE.DirectionalLight(0xEAF6FF, 0.42);
  dir2.position.set(-4, 3, -4);
  scene.add(dir2);

  var disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.86, 0.11, 48),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.38, metalness: 0.04 })
  );
  disc.position.y = -1.62;
  scene.add(disc);

  var discRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.62, 0.015, 48),
    new THREE.MeshBasicMaterial({ color: 0xD8EEFF })
  );
  discRim.position.y = -1.56;
  scene.add(discRim);

  var shadowMesh = (function() {
    var sc = document.createElement('canvas');
    sc.width = 256; sc.height = 256;
    var sctx = sc.getContext('2d');
    var g = sctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    g.addColorStop(0, 'rgba(15, 34, 56, 0.22)');
    g.addColorStop(0.55, 'rgba(15, 34, 56, 0.09)');
    g.addColorStop(1, 'rgba(15, 34, 56, 0.0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 256, 256);
    var stex = new THREE.CanvasTexture(sc);
    var mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.3),
      new THREE.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -1.548;
    return mesh;
  })();
  scene.add(shadowMesh);

  var root = new THREE.Group();
  scene.add(root);

  var VERT_SHADER = [
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vViewDir;',
    'void main() {',
    '  vUv = uv;',
    '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
    '  vNormal = normalize(normalMatrix * normal);',
    '  vViewDir = normalize(-mvPos.xyz);',
    '  gl_Position = projectionMatrix * mvPos;',
    '}'
  ].join('\\n');

  var FRAG_SHADER = [
    'uniform sampler2D uMap;',
    'uniform float uReveal;',
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vViewDir;',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    'void main() {',
    '  vec4 tex = texture2D(uMap, vUv);',
    '  if (tex.a < 0.08) discard;',
    '  float grain = (hash21(vUv * 420.0) - 0.5) * 0.024;',
    '  vec3 col = tex.rgb + vec3(grain);',
    '  float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));',
    '  float grazing = pow(1.0 - ndotv, 2.2) * 0.11;',
    '  float centerSheen = pow(ndotv, 6.0) * 0.03;',
    '  col += vec3(grazing + centerSheen);',
    '  if (uReveal < 0.999) {',
    '    float diag = vUv.x * 0.65 + (1.0 - vUv.y) * 0.35;',
    '    float sweep = mix(-0.25, 1.25, uReveal);',
    '    float band = exp(-pow((diag - sweep) / 0.12, 2.0));',
    '    col += vec3(0.32, 0.38, 0.34) * band * (1.0 - uReveal * 0.5);',
    '  }',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);',
    '}'
  ].join('\\n');

  var shaderUniforms = [];
  var polyMesh = null;
  var rimMesh = null;
  var polyEdges = null;
  var morph3dPos = null;
  var morph2dPos = null;
  var polyGeom = null;

  // Fallback legacy extrusion objects for built-in sample packs
  var extrudeBody = null;
  var edgeLines = null;
  var frontPlane = null;
  var backPlane = null;
  var standMesh = null;
  var flatStripMesh = null;
  var modelMetrics = { modelW: 2.0, clampedH: 2.4, depth: 0.35, baseHeightCm: 16 };

  var rotY = -0.35;
  var rotX = 0.06;
  var velY = 0;
  var velX = 0;
  var dragging = false;
  var lastX = 0, lastY = 0;
  var currentUnfold = state.unfoldProgress || 0;
  var targetUnfold = state.unfoldProgress || 0;
  var currentScale = 1.0;
  var targetScale = 1.0;
  var introStart = 0;
  var rafId = null;

  function notifyParent(type) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: type }));
    }
  }

  var el = renderer.domElement;
  el.addEventListener('touchstart', function(e) {
    if (e.touches[0]) {
      dragging = true;
      velY = 0; velX = 0;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
      notifyParent('dragStart');
    }
  }, { passive: true });
  el.addEventListener('touchmove', function(e) {
    if (!dragging || !e.touches[0]) return;
    var cx = e.touches[0].clientX, cy = e.touches[0].clientY;
    var dy = (cx - lastX) * 0.014, dx = (cy - lastY) * 0.009;
    rotY += dy;
    rotX = Math.max(-0.75, Math.min(0.75, rotX + dx));
    velY = dy; velX = dx;
    lastX = cx; lastY = cy;
  }, { passive: true });
  el.addEventListener('touchend', function() {
    dragging = false;
    notifyParent('dragEnd');
  });

  function disposeGroup(group) {
    while (group.children.length) {
      var ch = group.children[0];
      group.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) {
        if (ch.material.map) ch.material.map.dispose();
        if (ch.material.uniforms && ch.material.uniforms.uMap && ch.material.uniforms.uMap.value) {
          ch.material.uniforms.uMap.value.dispose();
        }
        ch.material.dispose();
      }
    }
    polyMesh = null; rimMesh = null; polyEdges = null; polyGeom = null;
    morph3dPos = null; morph2dPos = null;
    extrudeBody = null; edgeLines = null; frontPlane = null; backPlane = null;
    standMesh = null; flatStripMesh = null;
    shaderUniforms = [];
  }

  function makeSharpTexture(src, mirror, cb) {
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function() {
      var nw = img.naturalWidth || 512, nh = img.naturalHeight || 512;
      var scale = Math.min(1, 1024 / Math.max(nw, nh));
      var cw = Math.max(128, Math.round(nw * scale)), ch = Math.max(128, Math.round(nh * scale));
      var c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      var ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (mirror) {
        ctx.translate(cw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, 0, 0, cw, ch);
      var tex = new THREE.CanvasTexture(c);
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.flipY = false;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      cb(tex, nw / Math.max(1, nh), c);
    };
    img.onerror = function() { cb(null, 1.0, null); };
    img.src = src;
  }

  function createCardstockMat(tex) {
    var uniforms = { uMap: { value: tex }, uReveal: { value: 0.0 } };
    shaderUniforms.push(uniforms);
    return new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: VERT_SHADER,
      fragmentShader: FRAG_SHADER,
      transparent: true,
      side: THREE.DoubleSide
    });
  }

  function buildReconstructedLowPoly(cfg) {
    makeSharpTexture(cfg.imageUri, false, function(tex, aspect) {
      disposeGroup(root);
      var m = cfg.meshData;
      var scaleMmToWorld = 2.65 / Math.max(80, (m.heightCm || 16) * 10);

      // Map unfolded page 2D triangles by faceIndex so Folded <-> Unfolded morph works cleanly
      var unfoldedMap = {};
      var pages = m.pages || [];
      var maxPageW = 210, maxPageH = 297;
      for (var pi = 0; pi < pages.length; pi++) {
        maxPageW = pages[pi].widthMm || 210;
        maxPageH = pages[pi].heightMm || 297;
        var isls = pages[pi].islands || [];
        for (var ii = 0; ii < isls.length; ii++) {
          var tris = isls[ii].triangles || [];
          for (var ti = 0; ti < tris.length; ti++) {
            var ut = tris[ti];
            unfoldedMap[ut.faceIndex] = { p2d: ut.p2d, pageIndex: pi };
          }
        }
      }

      var pos3d = [];
      var pos2d = [];
      var uvArr = [];
      var rimPos3d = [];
      var rimCols = [];

      var verts = m.vertices;
      var faces = m.faces;
      var uvs = m.uvs;
      var kinds = m.faceKinds || [];
      var colors = m.faceColors || [];

      for (var fi = 0; fi < faces.length; fi++) {
        var f = faces[fi];
        var kind = kinds[fi] || 'front';
        var colObj = new THREE.Color(colors[fi] || '#2EC4B6');
        var uInfo = unfoldedMap[fi];

        if (kind === 'rim') {
          for (var vi = 0; vi < 3; vi++) {
            var v = verts[f[vi]];
            rimPos3d.push(v[0] * scaleMmToWorld, v[1] * scaleMmToWorld, v[2] * scaleMmToWorld);
            rimCols.push(colObj.r, colObj.g, colObj.b);
          }
        } else {
          for (var vi2 = 0; vi2 < 3; vi2++) {
            var v2 = verts[f[vi2]];
            var u2 = uvs[f[vi2]] || [0.5, 0.5];
            pos3d.push(v2[0] * scaleMmToWorld, v2[1] * scaleMmToWorld, v2[2] * scaleMmToWorld);
            uvArr.push(u2[0], u2[1]);
            if (uInfo && uInfo.p2d && uInfo.p2d[vi2]) {
              var pgOffX = (uInfo.pageIndex - (Math.max(1, pages.length) - 1) * 0.5) * 1.6;
              var px2 = ((uInfo.p2d[vi2][0] - maxPageW * 0.5) * 0.012) + pgOffX;
              var py2 = (maxPageH * 0.5 - uInfo.p2d[vi2][1]) * 0.012;
              pos2d.push(px2, py2, 0.0);
            } else {
              pos2d.push(v2[0] * scaleMmToWorld, v2[1] * scaleMmToWorld, 0.0);
            }
          }
        }
      }

      if (pos3d.length > 0 && tex) {
        polyGeom = new THREE.BufferGeometry();
        morph3dPos = new Float32Array(pos3d);
        morph2dPos = new Float32Array(pos2d);
        polyGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos3d), 3));
        polyGeom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvArr), 2));
        polyGeom.computeVertexNormals();
        polyMesh = new THREE.Mesh(polyGeom, createCardstockMat(tex));
        root.add(polyMesh);

        polyEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(polyGeom, 10),
          new THREE.LineBasicMaterial({ color: 0x17201d, transparent: true, opacity: 0.35 })
        );
        root.add(polyEdges);
      }

      if (rimPos3d.length > 0) {
        var rGeom = new THREE.BufferGeometry();
        rGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rimPos3d), 3));
        rGeom.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rimCols), 3));
        rGeom.computeVertexNormals();
        rimMesh = new THREE.Mesh(
          rGeom,
          new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
        );
        root.add(rimMesh);
      }

      introStart = performance.now();
      applyTransformState();
    });
  }

  function buildSampleSlab(cfg) {
    makeSharpTexture(cfg.imageUri, false, function(frontTex, aspect) {
      frontTex.flipY = true;
      makeSharpTexture(cfg.imageUri, true, function(backTex) {
        backTex.flipY = true;
        disposeGroup(root);
        var baseH = cfg.heightCm || 18;
        var modelH = 2.55 * (baseH / 18);
        var clampedH = Math.max(1.5, Math.min(2.95, modelH));
        var modelW = clampedH * (aspect || 1);
        var depth = Math.max(0.24, ((cfg.depthCm || 2.5) / Math.max(10, baseH)) * clampedH * 1.45);
        modelMetrics = { modelW: modelW, clampedH: clampedH, depth: depth, baseHeightCm: baseH };

        var pts = (cfg.contour && cfg.contour.length >= 3)
          ? cfg.contour
          : [{x:0.12,y:0.08},{x:0.88,y:0.08},{x:0.88,y:0.92},{x:0.12,y:0.92}];
        var shape = new THREE.Shape();
        for (var i = 0; i < pts.length; i++) {
          var px = (pts[i].x - 0.5) * modelW;
          var py = (0.5 - pts[i].y) * clampedH;
          if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
        }
        shape.closePath();

        var extrudeGeom = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: 8 });
        extrudeGeom.translate(0, 0, -depth / 2);
        extrudeBody = new THREE.Mesh(
          extrudeGeom,
          new THREE.MeshLambertMaterial({ color: new THREE.Color(cfg.edgeColorHex || '#2ec4b6') })
        );
        root.add(extrudeBody);
        edgeLines = new THREE.LineSegments(
          new THREE.EdgesGeometry(extrudeGeom, 24),
          new THREE.LineBasicMaterial({ color: 0x17201d, transparent: true, opacity: 0.48 })
        );
        root.add(edgeLines);

        var faceZ = depth / 2 + 0.008;
        if (frontTex) {
          frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(modelW, clampedH), createCardstockMat(frontTex));
          frontPlane.position.z = faceZ;
          root.add(frontPlane);
        }
        if (backTex) {
          backPlane = new THREE.Mesh(new THREE.PlaneGeometry(modelW, clampedH), createCardstockMat(backTex));
          backPlane.position.z = -faceZ;
          backPlane.rotation.y = Math.PI;
          root.add(backPlane);
        }
        introStart = performance.now();
        applyTransformState();
      });
    });
  }

  function applyTransformState() {
    var t = Math.max(0, Math.min(1, currentUnfold / 100));
    root.scale.setScalar(currentScale);

    if (polyGeom && morph3dPos && morph2dPos) {
      var attr = polyGeom.getAttribute('position');
      var arr = attr.array;
      for (var i = 0; i < arr.length; i++) {
        arr[i] = morph3dPos[i] * (1.0 - t) + morph2dPos[i] * t;
      }
      attr.needsUpdate = true;
      polyGeom.computeVertexNormals();
      if (rimMesh) rimMesh.visible = t < 0.14;
      if (polyEdges) polyEdges.visible = t < 0.2;
    } else if (extrudeBody) {
      var foldedVis = t < 0.18;
      extrudeBody.visible = foldedVis;
      if (edgeLines) edgeLines.visible = foldedVis;
      var faceZ = modelMetrics.depth / 2 + 0.008;
      var spread = Math.max(0.95, modelMetrics.modelW * 0.58);
      if (frontPlane) frontPlane.position.set(-spread * t, 0.28 * t, faceZ * (1 - t));
      if (backPlane) {
        backPlane.position.set(spread * t, 0.28 * t, -faceZ * (1 - t));
        backPlane.rotation.y = Math.PI * (1 - t);
      }
    }

    var matVis = t < 0.15;
    disc.visible = matVis;
    discRim.visible = matVis;
    shadowMesh.visible = matVis;
  }

  function rebuildScene(cfg) {
    state = cfg;
    if (cfg.meshData && cfg.meshData.vertices && cfg.meshData.faces) {
      buildReconstructedLowPoly(cfg);
    } else {
      buildSampleSlab(cfg);
    }
  }

  var lastUri = '';
  var lastMeshTri = 0;
  window.updateStudio3D = function(nextCfg) {
    var triCnt = nextCfg.meshData ? (nextCfg.meshData.faces ? nextCfg.meshData.faces.length : 0) : 0;
    var needsRebuild = nextCfg.imageUri !== lastUri || triCnt !== lastMeshTri;
    state.spin = !!nextCfg.spin;
    targetUnfold = nextCfg.unfoldProgress || 0;
    if (needsRebuild) {
      lastUri = nextCfg.imageUri;
      lastMeshTri = triCnt;
      rebuildScene(nextCfg);
    }
  };

  window.setStudioSpin = function(spin) { state.spin = !!spin; };
  window.resetStudioCam = function() { rotY = -0.35; rotX = 0.06; velY = 0; velX = 0; targetUnfold = 0; };

  window.addEventListener('resize', function() {
    var nw = window.innerWidth || 340, nh = window.innerHeight || 280;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  function animate(now) {
    if (document.hidden) { rafId = null; return; }
    rafId = requestAnimationFrame(animate);
    var elapsed = introStart ? (now - introStart) : 9999;
    var introT = Math.min(1, Math.max(0, elapsed / 850));
    var easeOut = 1 - Math.pow(1 - introT, 3);
    camera.position.z = 7.6 - 1.4 * easeOut;
    camera.position.y = 0.45 - 0.27 * easeOut;
    for (var u = 0; u < shaderUniforms.length; u++) shaderUniforms[u].uReveal.value = easeOut;

    currentUnfold += (targetUnfold - currentUnfold) * 0.16;
    currentScale += (targetScale - currentScale) * 0.18;
    applyTransformState();

    var unfoldT = currentUnfold / 100;
    if (unfoldT <= 0.05) {
      if (!dragging) {
        rotY += velY;
        rotX = Math.max(-0.75, Math.min(0.75, rotX + velX));
        velY *= 0.93; velX *= 0.88;
        if (state.spin && Math.abs(velY) < 0.004) rotY += 0.007;
      }
      root.rotation.y = rotY;
      root.rotation.x = rotX;
    } else {
      root.rotation.y = rotY * (1 - Math.min(1, unfoldT * 1.5));
      root.rotation.x = rotX * (1 - Math.min(1, unfoldT * 1.5));
    }
    renderer.render(scene, camera);
  }

  lastUri = state.imageUri;
  lastMeshTri = state.meshData && state.meshData.faces ? state.meshData.faces.length : 0;
  rebuildScene(state);
  rafId = requestAnimationFrame(animate);
})();
</script>
</body>
</html>`;
}
