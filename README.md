<div align="center">

<img src="./docs/assets/foldly-hero-banner.svg" alt="Foldly — Photo-to-3D Papercraft Studio Banner" width="100%" />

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
  <a href="#visual-ui-prototypes-3d-models--blueprints">Visual Prototypes &amp; 3D Models</a> •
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

## Visual UI Prototypes, 3D Models & Blueprints

> **Note:** GitHub strips inline `style="..."` CSS and raw inline `<svg>` tags from Markdown for security, so all Foldly UI prototypes, 3D geometry diagrams, and printable PDF blueprints below are rendered as native vector `.svg` assets inside [`docs/assets/`](./docs/assets) so they display crisply everywhere.

### 1. Sunlit Claymorphism Mobile UI, Craft Packs & 3D Studio Prototype

<p align="center">
  <img src="./docs/assets/foldly-mobile-ui-prototype.svg" alt="Foldly Mobile UI Prototype: Sunlit Home, Craft Packs, and Three.js 3D Studio" width="100%" />
</p>

<table>
  <thead>
    <tr>
      <th width="33%" align="center">Screen 1 · Home &amp; Gesture Dock</th>
      <th width="34%" align="center">Screen 2 · Craft Packs Library</th>
      <th width="33%" align="center">Screen 3 · Three.js 3D Unfold Studio</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Royal-blue weekly craft goal ring, 3 tactile stat pills, black Scan CTA capsule, and the Liquid Glass bottom dock (crisp <code>#000000</code> skeleton icons at rest → 3D claymorphic reveal inside the dark floating capsule) paired with the detached black Camera Orb.</td>
      <td>Four built-in crisp SVG papercraft packs (<code>Retro Sneaker</code>, <code>Fox Sticker</code>, <code>Boba Tea Cup</code>, <code>Crossing Sign</code>) with real physical dimensions, difficulty tags, and perimeter edge colors.</td>
      <td>Daylight circular turntable inside an isolated WebView running Three.js r128 with inertia rotation, Desk Stand toggle, and a smooth damped <b>0–100% 3D-to-2D Unfold</b> scrubber.</td>
    </tr>
  </tbody>
</table>

### 2. Vector Contour → Crisp 3D Cardstock Slab & Unfold Pipeline

<p align="center">
  <img src="./docs/assets/foldly-3d-extrusion-model.svg" alt="Foldly 256px Chaikin Contour to Three.js ExtrudeGeometry GLSL Shader and 0-100% Unfold Pipeline" width="100%" />
</p>

### 3. Millimeter-Accurate A4 / US Letter Printable PDF Blueprints

<p align="center">
  <img src="./docs/assets/foldly-blueprint-pdf.svg" alt="Foldly Sheet 1 Front Mirrored Back Desk Stand and Sheet 2 Side Depth Strip Blueprint" width="100%" />
</p>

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
