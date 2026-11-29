<div align="center">

# Foldly — Photo-to-3D Papercraft Studio

<h3>Turn any real-world photo into a crisp, fold-ready 3D papercraft template and millimeter-accurate printable PDF.</h3>

<p>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-0F2238?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88.1-246BFD?style=for-the-badge&logo=react&logoColor=white" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/Reanimated-v4-4FC3FF?style=for-the-badge" alt="Reanimated v4" />
  <img src="https://img.shields.io/badge/Three.js-r128%20GLSL-111827?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js r128" />
  <img src="https://img.shields.io/badge/FastAPI-Python-10B981?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/ONNX-rembg%20%2B%20OpenCV-FFB020?style=for-the-badge" alt="rembg + OpenCV" />
  <img src="https://img.shields.io/badge/Gemini-GenAI%20SDK-FF5A6E?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google GenAI" />
</p>

<p>
  <a href="#system-architecture">Architecture</a> •
  <a href="#workflow-flowcharts">Flowcharts</a> •
  <a href="#css-ui-prototypes--3d-models">CSS Prototypes &amp; 3D Models</a> •
  <a href="#end-to-end-working-flow">Working Flow</a> •
  <a href="#tech-stack-breakdown">Tech Stack</a> •
  <a href="#ui--interaction-engineering">3D Clay UI &amp; Gestures</a> •
  <a href="#api-reference">API Reference</a> •
  <a href="#quick-start-windows-powershell">Quick Start</a>
</p>

</div>

---

## Visual Overview

<table>
  <thead>
    <tr>
      <th width="25%" align="center">1. Snap / Packs</th>
      <th width="25%" align="center">2. Neural Lift</th>
      <th width="25%" align="center">3. Crisp 3D &amp; Unfold</th>
      <th width="25%" align="center">4. Millimeter PDF</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <b>Camera / Gallery / 4 Packs</b><br/>
        <code>expo-image-picker</code> + <code>ImageManipulator</code> resize (1024px JPEG @ 0.9, Base64)
      </td>
      <td align="center">
        <b>rembg ONNX + OpenCV</b><br/>
        Alpha matting, CC denoising, halo cleanup, Chaikin contours &amp; Gemini metadata
      </td>
      <td align="center">
        <b>Three.js r128 WebView</b><br/>
        Non-puffed <code>ExtrudeGeometry</code>, custom GLSL cardstock shader &amp; damped 0–100% unfold
      </td>
      <td align="center">
        <b>300-DPI Exact Blueprints</b><br/>
        A4 / Letter HTML→PDF with 50 mm scale bar, mirrored back, glue pins &amp; side strip
      </td>
    </tr>
  </tbody>
</table>

---

## System Architecture

**Foldly** decouples a native **60–120 FPS React Native UI / Three.js WebView client** (`/mobile`) from an asynchronous **FastAPI Computer-Vision & AI pipeline** (`/backend`):

```mermaid
flowchart LR
    subgraph Mobile ["Mobile Client (/mobile · Expo SDK 58 · RN 0.88)"]
        UI["4-Tab Panoramic Shell<br/>Home · Packs · Vault · Setup"]
        DOCK["UI-Thread Liquid Glass Dock<br/>Gesture.Race(Pan, Tap) + Reanimated"]
        WF["4-Step Studio (/workflow)"]
        GL["Three.js r128 WebView<br/>Custom GLSL ShaderMaterial"]
        PDF["Blueprint PDF Engine<br/>pdfTemplate.ts + expo-print"]
        STORE["AsyncStorage<br/>Creations · Badges · Stats · API URL"]
    end

    subgraph Backend ["Vision & AI Backend (/backend · FastAPI + aiosqlite)"]
        API["REST API Router<br/>routes.py"]
        BG["Background Task Pipeline<br/>_run_scan_pipeline"]
        SEG["Segmentation Engine<br/>rembg (u2net ONNX) + GrabCut Fallback"]
        CON["Contour Extractor<br/>OpenCV findContours + Chaikin + k-means"]
        AI["Gemini Service<br/>google-genai Fallback Chains"]
        DB["SQLite + Disk Storage<br/>foldly.db + storage/{project_id}/"]
    end

    DOCK -->|"Free-drag → Drop-to-trigger"| UI
    UI --> WF
    WF -->|"JSON Base64 POST /scan-base64"| API
    API --> BG
    BG --> SEG --> CON --> AI --> DB
    WF -->|"Poll /jobs/{id} → Fetch /assets"| API
    WF --> GL
    WF --> PDF
    WF --> STORE
```

---

## Workflow Flowcharts

### 1. Complete 4-Step Studio Flow (`workflow.tsx`)

```mermaid
flowchart TD
    START(["User Opens Studio<br/>Tap Camera Orb or Pack Card"]) --> S1["Step 1: Snap Object<br/>(Step1Snap.tsx)"]

    S1 -->|"Camera / Gallery"| IMG["ImageManipulator<br/>Resize 1024px · JPEG 0.9 · Base64"]
    S1 -->|"Instant Pack"| TPL["Load sampleTemplates.ts<br/>Crossing · Sneaker · Fox · Boba"]

    IMG -->|"POST /api/v1/projects/scan-base64"| PIPE["FastAPI Background Job<br/>_run_scan_pipeline"]
    PIPE --> SEG["rembg (u2net ONNX)<br/>or OpenCV GrabCut Fallback"]
    SEG --> CLEAN["CC Denoise + Sigmoid Alpha<br/>+ Halo Decontamination"]
    CLEAN --> CNT["256px findContours + approxPolyDP<br/>+ Chaikin Smooth + k-means Edge Color"]
    CNT --> GEM["google-genai Metadata<br/>Name · Category · Height · Colors"]
    GEM -->|"GET /projects/{id}/assets"| S2["Step 2: Crisp Cutout<br/>(Step2Cutout.tsx)"]
    TPL --> S2

    S2 -->|"Optional Polish"| POL["POST /polish<br/>Gemini Edge Heal + Updated Contour"]
    POL --> S2
    S2 -->|"Confirm Lift & Name"| S3["Step 3: Crisp 3D &amp; Unfold<br/>(Step3Studio3D.tsx + threeHtml.ts)"]

    S3 --> GL3D["Three.js r128 WebView<br/>bevelEnabled: false ExtrudeGeometry<br/>+ Custom GLSL Cardstock Shader"]
    GL3D --> CTRL["Height 12/18/24 cm · Desk Stand<br/>360° Spin · 0–100% Damped Unfold"]
    CTRL --> S4["Step 4: Print &amp; Fold<br/>(Step4Print.tsx)"]

    S4 --> GEN["pdfTemplate.ts<br/>Sheet 1 Model + Sheet 2 Side Strip<br/>+ Optional Sheet 3 Gemini Sheet"]
    GEN --> EXP["pdfExport.ts<br/>Print.printToFileAsync → FileSystem Cache Copy<br/>→ Sharing.shareAsync / System Print"]
    EXP --> TIMER["5-Step Fold Guide + 20s Glue Timer<br/>Mark Craft 'Built' → Save to Vault"]
```

### 2. UI-Thread Navbar Gesture & Panoramic Parallax Flow

```mermaid
flowchart LR
    TOUCH["Touch / Drag on Dock<br/>Gesture.Race(Pan, Tap)"] --> WORK["Reanimated Worklet (UI Thread)<br/>clamp(e.x - slotW/2, 0, slotW*3)"]
    WORK --> STRETCH["Elastic Droplet Physics<br/>velStretch + lift(-3px) + selectionAsync()"]
    WORK --> MORPH["LiquidTabSlot Crossfade<br/>#000000 Skeleton → 3D Clay Color + Label"]
    WORK -->|"Finger Released / Tapped"| DROP["Spring Snap pointerX → targetIdx * slotW<br/>Run onSelectTab(targetIdx)"]
    DROP --> PAGER["scrollEnabled={false} Pager<br/>pagerRef.scrollTo({ x: idx * width, animated: true })"]
    PAGER --> PAR["Multi-Layer World Sync (scrollProgress 0..3)<br/>4 Sky Gradients · Clouds 0.22x · Far Hills 0.45x · Near Hills 0.75x"]
```

---

## CSS UI Prototypes & 3D Models

<div align="center">
  <p><i>Pure HTML + CSS prototypes visualizing Foldly's Sunlit Claymorphism UI, CSS 3D Extruded Cardstock Model, Pack Cards, and A4 Print Blueprint Sheets.</i></p>
</div>

<table align="center" width="100%">
  <thead>
    <tr>
      <th width="42%" align="center">Mobile Home &amp; Liquid Glass Dock Prototype</th>
      <th width="58%" align="center">CSS 3D Cardstock Slab Model &amp; Craft Packs</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center" valign="top">
        <!-- PROTOTYPE 1: SUNLIT PHONE MOCKUP IN CSS -->
        <div style="width:270px; border-radius:36px; padding:14px 12px 14px; background:linear-gradient(180deg,#4FC3FF 0%,#C9EEFF 42%,#E5F9EA 78%,#84E496 100%); box-shadow:0 18px 40px rgba(15,45,85,0.22); border:4px solid #0F2238; text-align:left; font-family:system-ui,-apple-system,sans-serif; color:#0F2238;">
          <!-- Greeting Bar -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <div style="width:30px; height:30px; border-radius:15px; background:linear-gradient(135deg,#FFD166,#FF9F1C); border:2px solid #FFFFFF; box-shadow:0 4px 8px rgba(15,45,85,0.16); display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:900; color:#FFFFFF;">★</div>
              <div>
                <div style="font-size:13px; font-weight:800; line-height:1.1;">Hey, Maker!</div>
                <div style="font-size:9px; font-weight:600; color:#2A4E6E;">Ready to craft in 3D?</div>
              </div>
            </div>
            <div style="width:28px; height:28px; border-radius:14px; background:#FFFFFF; box-shadow:0 4px 8px rgba(15,45,85,0.12); display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:800; color:#10B981;">●</div>
          </div>
          <!-- Royal Blue Hero Clay Card -->
          <div style="border-radius:22px; padding:12px; background:linear-gradient(135deg,#5EA8FF 0%,#2B6EF5 55%,#1D55D8 100%); box-shadow:0 10px 20px rgba(29,78,216,0.28); color:#FFFFFF; margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="font-size:9px; font-weight:700; opacity:0.9;">WEEKLY CRAFT GOAL</div>
                <div style="font-size:24px; font-weight:900; line-height:1.1;">3 <span style="font-size:13px; opacity:0.75;">/ 5</span></div>
              </div>
              <div style="width:46px; height:46px; border-radius:23px; border:5px solid #FFB020; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:900; background:rgba(255,255,255,0.12);">60%</div>
            </div>
            <div style="display:flex; gap:5px; margin-top:9px;">
              <div style="flex:1; background:linear-gradient(135deg,#FFFFFF,#EEF5FF); color:#0F2238; font-size:8px; font-weight:800; text-align:center; padding:4px 2px; border-radius:99px;">3 Lifted</div>
              <div style="flex:1; background:linear-gradient(135deg,#FFFFFF,#EEF5FF); color:#0F2238; font-size:8px; font-weight:800; text-align:center; padding:4px 2px; border-radius:99px;">3 Built</div>
              <div style="flex:1; background:linear-gradient(135deg,#FFFFFF,#EEF5FF); color:#0F2238; font-size:8px; font-weight:800; text-align:center; padding:4px 2px; border-radius:99px;">3d Streak</div>
            </div>
          </div>
          <!-- Spotlight CTA Card -->
          <div style="border-radius:20px; padding:11px; background:linear-gradient(135deg,#FFFFFF,#F3F8FF); border:1.5px solid #FFFFFF; box-shadow:0 8px 16px rgba(15,45,85,0.12); text-align:center; margin-bottom:10px;">
            <div style="font-size:13px; font-weight:800;">Snap &amp; Fold in 3D!</div>
            <div style="font-size:8.5px; color:#64748B; margin:3px 0 8px;">Turn any photo into a crisp papercraft template.</div>
            <div style="border-radius:99px; background:linear-gradient(135deg,#222B3B,#0D121C); color:#FFFFFF; padding:6px 8px 6px 14px; display:flex; align-items:center; justify-content:space-between; font-size:10px; font-weight:800; box-shadow:0 6px 14px rgba(9,13,22,0.3);">
              <span></span><span>Scan Real Object</span><span style="width:20px; height:20px; border-radius:10px; background:#FFFFFF; color:#111827; display:inline-flex; align-items:center; justify-content:center; font-weight:900;">→</span>
            </div>
          </div>
          <!-- 3 Bento Clay Tiles -->
          <div style="display:flex; gap:6px; margin-bottom:12px;">
            <div style="flex:1; background:#FFFFFF; border-radius:16px; padding:7px 4px; text-align:center; box-shadow:0 6px 12px rgba(15,45,85,0.1);">
              <div style="width:24px; height:24px; margin:0 auto 4px; border-radius:9px; background:linear-gradient(135deg,#E4F2FF,#CBE6FF);"></div>
              <div style="font-size:8.5px; font-weight:800;">Neural Lift</div>
            </div>
            <div style="flex:1; background:#FFFFFF; border-radius:16px; padding:7px 4px; text-align:center; box-shadow:0 6px 12px rgba(15,45,85,0.1);">
              <div style="width:24px; height:24px; margin:0 auto 4px; border-radius:9px; background:linear-gradient(135deg,#FFF3D6,#FFE2A8);"></div>
              <div style="font-size:8.5px; font-weight:800;">Crisp 3D</div>
            </div>
            <div style="flex:1; background:#FFFFFF; border-radius:16px; padding:7px 4px; text-align:center; box-shadow:0 6px 12px rgba(15,45,85,0.1);">
              <div style="width:24px; height:24px; margin:0 auto 4px; border-radius:9px; background:linear-gradient(135deg,#E3F9EB,#C4F2D7);"></div>
              <div style="font-size:8.5px; font-weight:800;">Exact PDF</div>
            </div>
          </div>
          <!-- Floating Liquid Glass Navbar + Black Camera Orb -->
          <div style="display:flex; align-items:center; gap:7px;">
            <div style="flex:1; height:40px; border-radius:20px; padding:3px; background:rgba(255,255,255,0.94); border:1px solid rgba(15,34,56,0.08); box-shadow:0 10px 20px rgba(10,30,56,0.26); display:flex; align-items:center;">
              <div style="flex:1; height:100%; border-radius:17px; background:linear-gradient(135deg,#263042,#0D121C); color:#FFFFFF; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:7.5px; font-weight:800;"><span>⌂</span><span>Home</span></div>
              <div style="flex:1; text-align:center; color:#000000; font-size:11px; font-weight:900;">⬡</div>
              <div style="flex:1; text-align:center; color:#000000; font-size:11px; font-weight:900;">▭</div>
              <div style="flex:1; text-align:center; color:#000000; font-size:11px; font-weight:900;">⊶</div>
            </div>
            <div style="width:40px; height:40px; border-radius:20px; background:linear-gradient(135deg,#2C3547,#0B0F18); border:2px solid rgba(255,255,255,0.92); box-shadow:0 10px 20px rgba(10,30,56,0.28); display:flex; align-items:center; justify-content:center; color:#FFFFFF; font-size:12px;">◉</div>
          </div>
        </div>
      </td>
      <td align="center" valign="top">
        <!-- PROTOTYPE 2: CSS 3D EXTRUDED MODEL + PACKS -->
        <div style="padding:14px; border-radius:22px; background:linear-gradient(180deg,#EAF6FF 0%,#FFFFFF 100%); border:1px solid #D5ECFF; text-align:left; font-family:system-ui,-apple-system,sans-serif; margin-bottom:12px;">
          <div style="font-size:12px; font-weight:800; color:#0F2238; margin-bottom:10px;">CSS 3D Cardstock Extrusion Prototype (<code>bevelEnabled: false</code>)</div>
          <div style="display:flex; align-items:center; justify-content:space-around; flex-wrap:wrap; gap:14px; padding:8px 0;">
            <!-- Isometric 3D Slab -->
            <div style="position:relative; width:116px; height:136px; transform:perspective(520px) rotateY(-24deg) rotateX(8deg);">
              <!-- Side Depth Wall (Extrusion) -->
              <div style="position:absolute; top:8px; left:18px; width:96px; height:118px; border-radius:8px; background:linear-gradient(180deg,#2EC4B6,#1F9D91); border:2px solid #0F2238; box-shadow:10px 14px 18px rgba(15,34,56,0.2);"></div>
              <!-- Crisp Front Cardstock Face -->
              <div style="position:relative; width:96px; height:118px; border-radius:8px; background:linear-gradient(135deg,#FFFFFF,#F8FBFF); border:2px dashed #246BFD; outline:2px solid #FF5A6E; outline-offset:3px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:8px; text-align:center;">
                <div style="width:44px; height:44px; border-radius:12px; background:linear-gradient(135deg,#60A5FA,#246BFD); margin-bottom:6px;"></div>
                <div style="font-size:9px; font-weight:800; color:#0F2238;">FRONT TEXTURE</div>
                <div style="font-size:8px; color:#64748B;">GLSL Micro-Grain</div>
              </div>
            </div>
            <!-- Legend Pills -->
            <div style="flex:1; min-width:170px; font-size:11px; color:#0F2238;">
              <div style="margin-bottom:6px; padding:6px 10px; border-radius:12px; background:#FFFFFF; border:1px solid #D5ECFF;">
                <b style="color:#FF5A6E;">━━ Solid Red</b>: Outer Cut Silhouette
              </div>
              <div style="margin-bottom:6px; padding:6px 10px; border-radius:12px; background:#FFFFFF; border:1px solid #D5ECFF;">
                <b style="color:#246BFD;">╌╌ Dashed Blue</b>: 90° Fold Crease
              </div>
              <div style="padding:6px 10px; border-radius:12px; background:#FFFFFF; border:1px solid #D5ECFF;">
                <b style="color:#10B981;">■ Edge Color</b>: K-Means Perimeter Wall
              </div>
            </div>
          </div>
        </div>
        <!-- 4 Built-in Sample Pack Prototypes -->
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; text-align:left; font-family:system-ui,-apple-system,sans-serif;">
          <div style="padding:10px; border-radius:16px; background:#FFFFFF; border:1px solid #D5ECFF; box-shadow:0 6px 14px rgba(15,45,85,0.08);">
            <div style="font-size:11.5px; font-weight:800; color:#0F2238;">Retro Sneaker</div>
            <div style="font-size:9.5px; color:#64748B;">16 × 3.2 cm · Medium · ~18m</div>
            <div style="margin-top:5px; display:inline-block; padding:2px 7px; border-radius:99px; background:#DBEAFE; color:#1D4ED8; font-size:8.5px; font-weight:800;">#3B78F0 Edge</div>
          </div>
          <div style="padding:10px; border-radius:16px; background:#FFFFFF; border:1px solid #D5ECFF; box-shadow:0 6px 14px rgba(15,45,85,0.08);">
            <div style="font-size:11.5px; font-weight:800; color:#0F2238;">Fox Sticker</div>
            <div style="font-size:9.5px; color:#64748B;">15 × 2.2 cm · Easy · ~12m</div>
            <div style="margin-top:5px; display:inline-block; padding:2px 7px; border-radius:99px; background:#FFEDD5; color:#C2410C; font-size:8.5px; font-weight:800;">#F97316 Edge</div>
          </div>
          <div style="padding:10px; border-radius:16px; background:#FFFFFF; border:1px solid #D5ECFF; box-shadow:0 6px 14px rgba(15,45,85,0.08);">
            <div style="font-size:11.5px; font-weight:800; color:#0F2238;">Boba Tea Cup</div>
            <div style="font-size:9.5px; color:#64748B;">16 × 2.8 cm · Easy · ~13m</div>
            <div style="margin-top:5px; display:inline-block; padding:2px 7px; border-radius:99px; background:#FEF3C7; color:#B45309; font-size:8.5px; font-weight:800;">#D97706 Edge</div>
          </div>
          <div style="padding:10px; border-radius:16px; background:#FFFFFF; border:1px solid #D5ECFF; box-shadow:0 6px 14px rgba(15,45,85,0.08);">
            <div style="font-size:11.5px; font-weight:800; color:#0F2238;">Crossing Sign</div>
            <div style="font-size:9.5px; color:#64748B;">18 × 2.5 cm · Easy · ~14m</div>
            <div style="margin-top:5px; display:inline-block; padding:2px 7px; border-radius:99px; background:#FFE4E6; color:#E11D48; font-size:8.5px; font-weight:800;">#E63946 Edge</div>
          </div>
        </div>
      </td>
    </tr>
  </tbody>
</table>

<br/>

<!-- PROTOTYPE 3: MILLIMETER-ACCURATE PDF BLUEPRINT MOCKUP IN CSS -->
<table align="center" width="100%">
  <thead>
    <tr>
      <th width="50%" align="center">PDF Blueprint Prototype — Sheet 1: Front, Mirrored Back &amp; Stand</th>
      <th width="50%" align="center">PDF Blueprint Prototype — Sheet 2: Perimeter Side Strip</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center" valign="top">
        <div style="max-width:300px; padding:12px; border-radius:14px; background:#FFFFFF; border:1.5px dashed #CBD5E1; box-shadow:0 10px 22px rgba(15,45,85,0.1); text-align:left; font-family:system-ui,-apple-system,sans-serif;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span style="font-size:9px; font-weight:800; color:#0F2238;">FOLDLY · 210×297 mm (A4)</span>
            <span style="padding:2px 8px; background:#FFB020; border:1px solid #0F2238; font-size:8px; font-weight:800; color:#0F2238;">5 cm Scale Bar</span>
          </div>
          <div style="display:flex; gap:10px; margin-bottom:10px;">
            <div style="flex:1; height:104px; border:1.8px solid #FF5A6E; border-radius:12px; background:#F8FBFF; position:relative; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:800; color:#0F2238;">
              FRONT MODEL
              <span style="position:absolute; top:6px; right:6px; width:14px; height:14px; border-radius:7px; background:#246BFD; color:#FFFFFF; font-size:8px; display:flex; align-items:center; justify-content:center;">1</span>
            </div>
            <div style="flex:1; height:104px; border:1.8px solid #FF5A6E; border-radius:12px; background:#F8FBFF; position:relative; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:800; color:#0F2238;">
              MIRRORED BACK
              <span style="position:absolute; top:6px; left:6px; width:14px; height:14px; border-radius:7px; background:#246BFD; color:#FFFFFF; font-size:8px; display:flex; align-items:center; justify-content:center;">1</span>
            </div>
          </div>
          <div style="height:34px; border:1.5px solid #FF5A6E; background:#F8FAFC; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:8.5px; font-weight:800; color:#0F2238;">
            <span>DESK STAND</span>
            <div style="width:92%; border-top:1.5px dashed #246BFD; margin-top:4px;"></div>
          </div>
        </div>
      </td>
      <td align="center" valign="top">
        <div style="max-width:300px; padding:12px; border-radius:14px; background:#FFFFFF; border:1.5px dashed #CBD5E1; box-shadow:0 10px 22px rgba(15,45,85,0.1); text-align:left; font-family:system-ui,-apple-system,sans-serif;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
            <span style="font-size:9px; font-weight:800; color:#0F2238;">SHEET 2 · SIDE DEPTH STRIP</span>
            <span style="font-size:8px; font-weight:700; color:#64748B;">Exact Perimeter mm</span>
          </div>
          <!-- Strip Row 1 -->
          <div style="margin-bottom:14px;">
            <div style="display:flex; gap:4px; padding:0 8px;">
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
            </div>
            <div style="height:28px; background:rgba(36,107,253,0.16); border:1.5px dashed #246BFD; display:flex; align-items:center; justify-content:center;">
              <span style="width:16px; height:16px; border-radius:8px; background:#246BFD; color:#FFFFFF; font-size:8.5px; font-weight:800; display:flex; align-items:center; justify-content:center;">1</span>
            </div>
            <div style="display:flex; gap:4px; padding:0 8px;">
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-top:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-top:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-top:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-top:none;"></div>
            </div>
          </div>
          <!-- Strip Row 2 -->
          <div>
            <div style="display:flex; gap:4px; padding:0 8px;">
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
              <div style="flex:1; height:8px; background:#FFE4E6; border:1px solid #FF5A6E; border-bottom:none;"></div>
            </div>
            <div style="height:28px; background:rgba(36,107,253,0.16); border:1.5px dashed #246BFD; display:flex; align-items:center; justify-content:center;">
              <span style="width:16px; height:16px; border-radius:8px; background:#246BFD; color:#FFFFFF; font-size:8.5px; font-weight:800; display:flex; align-items:center; justify-content:center;">2</span>
            </div>
          </div>
        </div>
      </td>
    </tr>
  </tbody>
</table>

---

## End-to-End Working Flow

### Stage 1 — Capture & Android-Safe Base64 Encoding (`Step1Snap.tsx`)
1. The user either launches the camera / gallery via `expo-image-picker` or selects a ready-to-fold vector template from **Craft Packs** (`Crossing`, `Retro Sneaker`, `Fox Sticker`, `Boba Tea Cup` in `mobile/utils/sampleTemplates.ts`).
2. Real photos pass through `ImageManipulator.manipulateAsync` (`width: 1024`, JPEG quality `0.90`, `base64: true`) in `mobile/app/workflow.tsx`.
3. Uploading via **JSON Base64** (`POST /api/v1/projects/scan-base64`) instead of multipart `FormData` eliminates Android React Native `Unsupported FormDataPart implementation` crashes.

### Stage 2 — Asynchronous Segmentation, Contour & AI Metadata (`backend/app/api/routes.py`)

```mermaid
sequenceDiagram
    participant App as Mobile App (workflow.tsx)
    participant API as FastAPI Router (routes.py)
    participant Seg as rembg / OpenCV (segmentation.py)
    participant Cnt as Contour Service (contour.py)
    participant AI as Gemini Service (gemini_service.py)

    App->>API: POST /api/v1/projects/scan-base64 (image_base64, X-Device-ID)
    API-->>App: 202 Accepted { project_id, job_id, status: "queued" }

    loop Poll Progress
        App->>API: GET /api/v1/jobs/{job_id}
        API-->>App: { stage, status, progress: 20..100 }
    end

    Note over API,Seg: Background Task (_run_scan_pipeline)
    API->>Seg: run_segmentation(original_path) [progress: 20%]
    Seg-->>API: trimmed.png (1024px) + preview.png (512px) + QualityMetrics
    API->>Cnt: extract_contour(trimmed.png, "Medium") [progress: 50%]
    Cnt-->>API: normalized points [{x,y}], perimeter_mm, edge_color_hex
    API->>AI: get_object_metadata(trimmed_bytes) [progress: 75%]
    AI-->>API: name, category, complexity, height_cm, colors, ai_source

    App->>API: GET /api/v1/projects/{project_id}/assets
    API-->>App: Inline trimmed_base64 + contour + edge_color + metrics
```

*Inside the Python Vision Pipeline:*
- **Primary & Fallback Segmentation (`segmentation.py`):** Runs `rembg` (`u2net` ONNX runtime); if unavailable or low-confidence, seamlessly falls back to **OpenCV GrabCut + 4-border Euclidean flood-fill**. Post-processing drops connected components `< 0.5%` of image area, applies sigmoid alpha contrast sharpening, removes semi-transparent border halos, and computes `solidity`, Laplacian `sharpness`, `crop_edge_quality`, and `pixel_coverage`.
- **Vector Contour & Edge Sampling (`contour.py`):** Renders the alpha mask at `256×256`, extracts the outer polygon via `cv2.findContours` + `approxPolyDP` (epsilon tuned to `Easy` / `Medium` / `Hard`), applies 2 rounds of **Chaikin corner-cutting**, computes true physical `perimeter_mm`, and runs **k-means (`k=3`)** along opaque boundary pixels to pick `edge_color_hex`.
- **AI Enrichment (`gemini_service.py`):** Calls `google-genai` (`gemini-2.5-flash` → `gemini-2.0-flash`) for structured naming/sizing metadata, plus optional **AI Edge Polish** (`/polish`) and **AI Illustrated Sheet** (`/cutout-sheet`) with transparent `"gemini"` / `"fallback"` status reporting.

### Stage 3 — Real-Time GLSL Cardstock 3D Preview & Unfold (`Step3Studio3D.tsx` + `threeHtml.ts`)
- Renders inside an isolated `react-native-webview` running **Three.js r128** over a daylight circular studio turntable (`disc` + `discRim` + radial contact shadow).
- Builds a **razor-sharp, non-puffed** 3D papercraft slab (`THREE.ExtrudeGeometry` with `bevelEnabled: false`), `EdgesGeometry` crease lines, mirrored back artwork plane, and toggleable Desk Stand.
- Uses a custom GLSL **`ShaderMaterial`** featuring:
  - Mipmap-free anisotropic texture sharpness (`maxAniso`).
  - Matte cardstock paper fiber micro-grain + subtle vignette.
  - View-dependent sheen using `abs(dot(normalize(vNormal), normalize(vViewDir)))` so both front and mirrored back faces light vividly with true-to-photo colors.
- Supports `850 ms` cubic-ease intro swoop, inertia-damped 360° touch rotation, physical height scaling (`12 / 18 / 24 cm`), and a smooth damped **0–100% 3D-to-2D Unfold Scrubber**.

### Stage 4 — Exact-Scale Printable PDF & Android Safe Share (`Step4Print.tsx` + `pdfTemplate.ts` + `pdfExport.ts`)
1. `buildBlueprintGeometry` computes exact millimeter layouts matching **A4 (`210 × 297 mm`)** or **US Letter (`215.9 × 279.4 mm`)**.
2. `generatePrintHtml` outputs vector SVG + inline Base64 artwork across 2 (or 3 with Gemini AI Sheet) `@page` sheets:
   - **Sheet 1 (Model):** 50 mm golden scale verification bar, Front & Mirrored Back cut contours (`#FF5A6E`), 6 numbered blue glue alignment pins (`1..6`), and optional Desk Stand with dashed blue fold line.
   - **Sheet 2 (Side Depth Strip):** Auto-wrapped perimeter strip segmented into rows matching true `perimeter_mm` and `depth_cm`, complete with trapezoidal pink glue tabs and dashed blue fold scores.
3. `sharePrintablePdf` in `mobile/utils/pdfExport.ts` prints HTML to PDF via `Print.printToFileAsync`, copies it into `FileSystem.cacheDirectory` via `expo-file-system/legacy` (preventing Android `Not allowed to read file under given URL` errors), and shares cleanly via `Sharing.shareAsync`.
4. Includes an interactive **5-Step Fold Guide & 20-second Haptic Glue Timer** modal before marking crafts `Built` in `AsyncStorage` (`Craft Vault`).

---

## Tech Stack Breakdown

<table>
  <thead>
    <tr>
      <th width="22%">Layer</th>
      <th width="34%">Technologies &amp; Libraries</th>
      <th width="44%">Exact Role in Foldly</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>Mobile Core</b></td>
      <td>Expo SDK 58 (<code>^58.1.0</code>)<br/>React <code>19.3.0</code> · RN <code>0.88.1</code><br/><code>expo-router ~58.0.33</code></td>
      <td>Cross-platform Android/Web app runtime, typed file-based stack + modal routing (<code>(tabs)/index.tsx</code> &amp; <code>workflow.tsx</code>).</td>
    </tr>
    <tr>
      <td><b>UI Motion &amp; Gestures</b></td>
      <td><code>react-native-reanimated 4.7.1</code><br/><code>react-native-gesture-handler</code><br/><code>react-native-worklets 0.13.0</code></td>
      <td>100% native UI-thread animations: navbar drag/drop springs, parallax sky/hills interpolation, Bento press physics, and Step 2 Subject Lift shimmer.</td>
    </tr>
    <tr>
      <td><b>3D &amp; Vector Graphics</b></td>
      <td><code>three.js r128</code> (WebView + GLSL)<br/><code>react-native-svg 15.16.0</code><br/><code>expo-linear-gradient</code></td>
      <td>Live 3D extruded cardstock studio with custom GLSL shaders, sculpted 3D claymorphic SVG icons (<code>CraftIcons.tsx</code>), and multi-layer sky/meadow parallax.</td>
    </tr>
    <tr>
      <td><b>Media &amp; PDF Engine</b></td>
      <td><code>expo-image-picker</code> · <code>expo-image-manipulator</code><br/><code>expo-print</code> · <code>expo-sharing</code> · <code>expo-file-system</code></td>
      <td>1024px JPEG Base64 capture compression, millimeter-exact A4/Letter HTML blueprint generation, cache-safe Android PDF sharing, and direct printing.</td>
    </tr>
    <tr>
      <td><b>Backend API &amp; DB</b></td>
      <td><code>fastapi &gt;=0.111</code> · <code>uvicorn</code><br/><code>pydantic-settings</code> · <code>aiosqlite</code><br/><code>tenacity</code> · <code>httpx</code></td>
      <td>Async REST endpoints, background job state machine, SQLite project persistence (<code>foldly.db</code>), retry-resilient AI calls, and per-project filesystem artifacts.</td>
    </tr>
    <tr>
      <td><b>Computer Vision &amp; AI</b></td>
      <td><code>rembg &gt;=2.0.57</code> (<code>onnxruntime</code>)<br/><code>opencv-python-headless</code> · <code>Pillow</code> · <code>numpy</code><br/><code>google-genai &gt;=0.7</code></td>
      <td>Neural background segmentation + GrabCut fallback, alpha decontamination, Chaikin polygon extraction, k-means edge color, and Gemini Flash metadata/image tools.</td>
    </tr>
  </tbody>
</table>

---

## UI & Interaction Engineering

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>3D Claymorphism Design System</h3>
      <ul>
        <li><b>4-Layer Clay Icons (<code>CraftIcons.tsx</code>):</b> Every icon combines a soft tinted contact ellipse, off-center <code>RadialGradient</code> matte-clay shading, bottom-right crescent volume, and glossy upper-left specular dot (with sanitized <code>useId()</code> IDs for Android SVG safety).</li>
        <li><b>Two-Layer Android Elevation (<code>PaperSheet.tsx</code>, <code>CraftButton.tsx</code>):</b> Outer opaque shadow shells (<code>Shadows.hero</code>, <code>card</code>, <code>pill</code>, <code>dock</code>) sit cleanly outside clipped gradient cushions (<code>overflow: 'hidden'</code>) with uniform borders and zero stray hairlines.</li>
        <li><b>Hardware-Cached Parallax (<code>CuttingMatBackground.tsx</code>):</b> Crossfades 4 page sky gradients while translating puffy clay clouds (<code>0.22x</code>) and sunlit rolling mint hills (<code>0.45x</code> / <code>0.75x</code>) with <code>renderToHardwareTextureAndroid</code>.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>UI-Thread Liquid Glass Navbar</h3>
      <ul>
        <li><b>Locked Panoramic Pager (<code>(tabs)/index.tsx</code>):</b> <code>scrollEnabled={false}</code> prevents accidental mid-screen swiping across the 4 memoized views (<code>Home</code>, <code>Packs</code>, <code>Vault</code>, <code>Setup</code>).</li>
        <li><b>Skeleton-to-Clay Crossfade:</b> Resting navbar icons render as crisp skeleton outlines with thick pure-black borders (<code>#000000</code>), smoothly crossfading into full-color 3D clay glyphs + active-only labels when pointed.</li>
        <li><b>Free-Drag → Drop-to-Trigger (<code>GlassTabBar.tsx</code>):</b> Powered by <code>Gesture.Race(Pan, Tap)</code>. Dragging stretches and glides only the dark liquid pointer on the UI thread with selection haptics; releasing snaps the pointer and smoothly glides the active page and panoramic hills together.</li>
      </ul>
    </td>
  </tr>
</table>

---

## API Reference

<details open>
<summary><b>FastAPI Endpoints (<code>backend/app/api/routes.py</code>)</b></summary>

| Method | Endpoint | Purpose | Payload / Response |
|---|---|---|---|
| `GET` | `/health` | Live server connectivity check | `{ "status": "ok", "timestamp": "..." }` |
| `POST` | `/api/v1/projects/scan` | Multipart image upload (tests / web) | `file` + `X-Device-ID` → `202` `{ project_id, job_id }` |
| `POST` | `/api/v1/projects/scan-base64` | **Primary Android JSON scan upload** | `{ image_base64, filename, mime_type }` → `202` `{ project_id, job_id }` |
| `GET` | `/api/v1/jobs/{job_id}` | Background pipeline progress polling | `{ stage, status, progress: 0..100, error }` |
| `GET` | `/api/v1/projects/{id}/assets` | Full-res Base64 cutout + contour bundle | Inline `trimmed_base64`, `contour`, `perimeter_mm`, `edge_color`, `ai_source` |
| `POST` | `/api/v1/projects/{id}/polish` | Gemini AI edge healing &amp; refinement | Returns `polished_base64`, updated `contour`, `ai_source` |
| `POST` | `/api/v1/projects/{id}/cutout-sheet` | Gemini AI printable illustration sheet | Returns `sheet_base64`, `ai_source`, `ai_warning` |
| `POST` | `/api/v1/projects/{id}/mask` | Alpha touch-up mask replacement | `mask` PNG upload → updates `trimmed.png` + contour |
| `GET` / `DELETE` | `/api/v1/projects` · `/{id}` | Device-scoped project CRUD | `X-Device-ID` header filter &amp; cleanup |

</details>

---

## Repository Structure

```text
foldly-app/
├── backend/                               # FastAPI Python Vision & AI Server
│   ├── app/
│   │   ├── api/routes.py                  # REST endpoints (scan-base64, jobs, assets, polish, sheet)
│   │   ├── core/config.py                 # Pydantic settings, CORS, upload limits, model config
│   │   ├── db/database.py                 # aiosqlite schema & async project/job repositories
│   │   ├── models/schemas.py              # Pydantic DTOs (Base64ScanRequest, ProjectAssetsResponse, etc.)
│   │   ├── services/
│   │   │   ├── segmentation.py            # rembg (u2net) + OpenCV GrabCut + alpha decontamination
│   │   │   ├── contour.py                 # 256px findContours + Chaikin smoothing + k-means edge color
│   │   │   └── gemini_service.py          # google-genai SDK chains with explicit fallback tracking
│   │   └── main.py                        # FastAPI lifespan, storage init & CORS setup
│   ├── tests/                             # Pytest suite (health, upload validation, contour, gemini mock)
│   └── requirements.txt
│
└── mobile/                                # Expo SDK 58 / React Native 0.88 Client
    ├── app/
    │   ├── _layout.tsx                    # GestureHandlerRootView + SafeAreaProvider + Root Stack
    │   ├── (tabs)/
    │   │   ├── _layout.tsx                # Tab shell hiding default bar
    │   │   └── index.tsx                  # Locked 4-page panoramic Animated.ScrollView coordinator
    │   └── workflow.tsx                   # 4-Step Studio state machine (Snap → Cutout → 3D → PDF)
    ├── components/
    │   ├── CraftIcons.tsx                 # 3D Claymorphism SVG icons + black-skeleton/clay navbar glyphs
    │   ├── GlassTabBar.tsx                # UI-thread Gesture.Race(Pan, Tap) dock + black Clay Camera Orb
    │   ├── CuttingMatBackground.tsx       # Crossfading 4-page sky + puffy clay clouds & rolling hills
    │   ├── PaperSheet.tsx                 # Two-layer elevated clay cushion card
    │   ├── CraftButton.tsx                # Spring-physics matte clay pill CTA buttons
    │   ├── CraftSlider.tsx                # Unfold / size scrubber
    │   ├── ServerUrlModal.tsx             # Runtime FastAPI IPv4 URL tester modal
    │   ├── tabs/                          # Memoized HomeTabView, PacksTabView, VaultTabView, SetupTabView
    │   └── workflow/                      # Step1Snap, Step2Cutout, Step3Studio3D, Step4Print
    ├── services/
    │   ├── api.ts                         # JSON Base64 uploader, 90s job poller & URL override manager
    │   └── storage.ts                     # AsyncStorage creations Vault, stats & Maker Badges
    ├── utils/
    │   ├── threeHtml.ts                   # Three.js r128 WebView + custom GLSL cardstock ShaderMaterial
    │   ├── pdfTemplate.ts                 # Millimeter-accurate A4/Letter SVG + HTML blueprint generator
    │   ├── pdfExport.ts                   # expo-print + legacy FileSystem cache copy + Sharing bridge
    │   └── sampleTemplates.ts             # Crossing, Retro Sneaker, Fox Sticker & Boba packs
    └── constants/theme.ts                 # Sunlit palette, Shadows presets, Spacing & Typography
```

---

## Quick Start (Windows PowerShell)

### 1. Start the FastAPI Backend
```powershell
cd C:\Users\hp\Desktop\foldly-app\backend
.\.venv\Scripts\Activate.ps1

# Optional: configure GEMINI_API_KEY in backend\.env for AI naming/polish/sheets
# Run backend test suite
python -m pytest tests -v

# Launch LAN-accessible FastAPI server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Configure Mobile API URL & Launch Expo
```powershell
# Find your PC's Wi-Fi IPv4 address
ipconfig | Select-String "IPv4"

cd C:\Users\hp\Desktop\foldly-app\mobile
Set-Content -Path .env -Value "EXPO_PUBLIC_API_URL=http://192.168.1.5:8000"

Remove-Item env:NODE_OPTIONS -ErrorAction SilentlyContinue
npx expo start -c
```
> **Tip:** You can also change and live-test the backend server IP directly inside the mobile app under **Setup → Backend Vision Server URL** (or the top-right **Server** button on Home).

---

## Verification Commands

| Check | Command | Purpose |
|---|---|---|
| **Mobile TypeScript** | `cd mobile && npx tsc --noEmit` | Validates strict TypeScript compilation across screens, gestures & SVG components |
| **Android Metro Bundle** | `cd mobile && npx expo export --platform android --output-dir .tmp-bundle-check` | Verifies full Hermes Android JS/HBC bundling (`react-native-reanimated`, `gesture-handler`, `svg`) |
| **Backend Pytest Suite** | `cd backend && python -m pytest tests -v` | Exercises upload validation, contour extraction, Gemini mocks & fallback assets |

---

<div align="center">
  <sub><b>Foldly</b> • Photo-to-3D Papercraft Studio · Built with FastAPI, ONNX, OpenCV, Three.js GLSL &amp; Expo SDK 58</sub>
</div>
