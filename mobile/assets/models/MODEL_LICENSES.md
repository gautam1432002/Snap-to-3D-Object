# Foldly Offline ONNX Models & License Manifest

Foldly runs **100% offline** using locally bundled ONNX models stored in `mobile/assets/models/` and loaded sequentially on device via **ONNX Runtime Mobile** (`com.microsoft.onnxruntime:onnxruntime-android` on Android; `onnxruntime-objc` on iOS).

> **Note:** Android `minSdkVersion >= 24` and `noCompress += listOf("onnx")` are enforced by `mobile/plugins/withBundledModels.js` and `expo-build-properties`. Never hold more than one `OrtSession` open simultaneously (**Load → Infer → Close**).

---

## Bundled Model Specifications

### 1. Subject Segmentation — `seg_model.onnx`
- **Target Platforms:** Android (all supported APIs `>= 24`) and iOS `< 17.0` *(iOS `>= 17.0` uses built-in Apple Vision `VNGenerateForegroundInstanceMaskRequest` with zero ONNX allocation).*
- **Upstream Model:** `U^2-Net-P` (`u2netp`, Qin et al. — lightweight salient object detection).
- **Expected Size:** ~4.6 MB (`4,700,000` bytes approx.)
- **SHA-256 Checksum:** *(Verified & printed by `node scripts/prepare-models.mjs` upon download; placeholder until populated locally.)*
- **Tensor I/O Spec:**
  - **Input:** `input.1` / first graph input, `float32`, shape `[1, 3, 320, 320]`, NCHW RGB normalized with ImageNet mean `[0.485, 0.456, 0.406]` and std `[0.229, 0.224, 0.225]`.
  - **Output:** first graph output `d0`, `float32`, shape `[1, 1, 320, 320]` saliency probability map (`sigmoid` normalized to `[0, 1]`).
- **License:** **Apache License 2.0** (commercial-friendly; attribution retained).

---

### 2. Japanese Cartoon Illustration — `cartoon_style.onnx`
- **Target Platforms:** Android & iOS (all versions).
- **Architecture Wrapper (`CartoonModelSpec`):** Wrapped behind a swappable `CartoonModelSpec` configuration struct in Kotlin (`PapercraftEngineModule.kt`) and Swift (`PapercraftEngineModule.swift`) so input layout (`NCHW` vs `NHWC`), normalization range (`[-1, 1]` vs `[0, 1]`), divisor alignment (`8` or `32`), and max inference dimension (`512` on `< 6 GB` RAM, `640` on `>= 6 GB` RAM) can be swapped cleanly without changing pipeline code.
- **Default Reference Class:** `AnimeGANv3` Hayao/Shinkai/Cute-style compact FP16 feed-forward generator (~4.0–8.5 MB).
- **Expected Size:** ~4.2 MB – 8.5 MB
- **Tensor I/O Spec (Default `CartoonModelSpec`):**
  - **Input:** dynamic `[1, H, W, 3]` NHWC (or `[1, 3, H, W]` NCHW auto-detected from ONNX `TensorInfo.shape`), `float32` normalized to `[-1.0, 1.0]` (`(rgb / 127.5) - 1.0`), `H` and `W` padded/aligned to multiples of `8`.
  - **Output:** matching spatial tensor in `[-1.0, 1.0]` converted back to clamped sRGB `[0, 255]`, upscaled smoothly to `>= 900 px` and matted with the original high-resolution Guided Filter alpha channel.
- **License & Commercial Distribution Notice:**
  - The `AnimeGANv3` **reference code** and community ONNX exports are frequently distributed under **GPL-3.0 or non-commercial research terms** depending on the exact pretrained checkpoint (`AnimeGANv3` upstream weights are restricted to **non-commercial / research use** unless separately licensed by the author).
  - **Production Compliance:** Do NOT ship non-commercial research weights in a commercial App Store / Play Store release without obtaining commercial clearance or training/replacing `cartoon_style.onnx` with your own Apache/MIT/commercially licensed student-distilled cartoon generator matching `CartoonModelSpec`.

---

### 3. Monocular Depth Estimation — `depth_model.onnx`
- **Target Platforms:** Android & iOS (all versions).
- **Upstream Model:** `Depth Anything V2 Small` (`vits`, quantized `INT8` ONNX export).
- **Expected Size:** ~26.6 MB
- **Tensor I/O Spec:**
  - **Input:** `image` / first input, `float32`, shape `[1, 3, 518, 518]`, NCHW RGB normalized with mean `[0.485, 0.456, 0.406]` and std `[0.229, 0.224, 0.225]`.
  - **Output:** first output, `float32`, shape `[1, 518, 518]` (or `[1, 1, 518, 518]`) representing **relative inverse depth** (higher value = closer to camera = `+Z` outward relief).
- **License:** **Apache License 2.0** (`Depth Anything V2 Small` checkpoint is Apache 2.0; commercial-friendly with notice).
