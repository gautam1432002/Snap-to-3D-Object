import { NativeModule, requireOptionalNativeModule } from 'expo';

export type PipelineStage =
  | 'detecting'
  | 'illustrating'
  | 'reconstructing'
  | 'unfolding'
  | 'rendering_pdf';

export interface PipelineProgressEvent {
  stage: PipelineStage;
  progress: number;
  message: string;
}

export interface OfflineModelStatus {
  name: string;
  present: boolean;
  sizeBytes: number;
  requiredByPlatform: boolean;
}

export interface OfflineReadinessResult {
  nativeAvailable: boolean;
  ready: boolean;
  platform: 'android' | 'ios' | 'web';
  reason?: string;
  models: OfflineModelStatus[];
}

export interface GeneratePapercraftOptions {
  paperSize: 'A4' | 'Letter';
  targetHeightCm?: number;
}

export interface GeneratePapercraftResult {
  craftId: string;
  cutoutUri: string;
  cartoonUri: string;
  meshJsonUri: string;
  pdfUri: string;
  pageCount: number;
  partCount: number;
  triangleCount: number;
  heightCm: number;
  depthCm: number;
  baseStandSuggested: boolean;
}

export interface ExportPdfOptions {
  meshJsonUri: string;
  cartoonUri: string;
  paperSize: 'A4' | 'Letter';
  title?: string;
}

export interface ExportPdfResult {
  pdfUri: string;
  pageCount: number;
}

export interface PapercraftMeshData {
  craftId: string;
  heightCm: number;
  depthCm: number;
  perimeterMm: number;
  triangleCount: number;
  partCount: number;
  pageCount: number;
  baseStandSuggested: boolean;
  vertices: Array<[number, number, number]>;
  faces: Array<[number, number, number]>;
  uvs: Array<[number, number]>;
  faceKinds: Array<'front' | 'back' | 'rim'>;
  faceColors: string[];
  hingeEdges: Array<{
    a: number;
    b: number;
    f0: number;
    f1: number;
    dihedralDeg: number;
    kind: 'mountain' | 'valley' | 'flat';
  }>;
  pages: Array<{
    pageIndex: number;
    widthMm: number;
    heightMm: number;
    islands: Array<{
      id: string;
      label: string;
      triangles: Array<{
        faceIndex: number;
        p2d: [[number, number], [number, number], [number, number]];
        uv: [[number, number], [number, number], [number, number]];
        kind: 'front' | 'back' | 'rim';
        fillHex: string;
        edges: Array<{
          type: 'cut' | 'mountain' | 'valley' | 'flat';
          pairNum?: number;
        }>;
      }>;
      tabs: Array<{
        pairNum: number;
        quad: [[number, number], [number, number], [number, number], [number, number]];
      }>;
    }>;
  }>;
}

interface NativePapercraftModule extends NativeModule {
  checkOfflineReadiness(): Promise<OfflineReadinessResult>;
  generatePapercraft(
    inputUri: string,
    options: GeneratePapercraftOptions
  ): Promise<GeneratePapercraftResult>;
  exportPapercraftPdf(options: ExportPdfOptions): Promise<ExportPdfResult>;
  addListener?(
    eventName: 'onPipelineProgress',
    listener: (ev: PipelineProgressEvent) => void
  ): { remove: () => void };
}

const NativeEngine =
  requireOptionalNativeModule<NativePapercraftModule>('PapercraftEngine');

export function isNativePapercraftAvailable(): boolean {
  return !!NativeEngine;
}

export async function checkOfflineReadiness(): Promise<OfflineReadinessResult> {
  if (!NativeEngine) {
    return {
      nativeAvailable: false,
      ready: false,
      platform: 'web',
      reason:
        'Native PapercraftEngine module requires an Expo Development Build (run `npx expo prebuild` and install dev build; not available in Expo Go or Web).',
      models: [
        { name: 'seg_model.onnx', present: false, sizeBytes: 0, requiredByPlatform: true },
        { name: 'cartoon_style.onnx', present: false, sizeBytes: 0, requiredByPlatform: true },
        { name: 'depth_model.onnx', present: false, sizeBytes: 0, requiredByPlatform: true },
      ],
    };
  }
  return NativeEngine.checkOfflineReadiness();
}

export async function generatePapercraft(
  inputUri: string,
  options: GeneratePapercraftOptions
): Promise<GeneratePapercraftResult> {
  if (!NativeEngine) {
    throw new Error(
      'Native PapercraftEngine module is not linked. Launch Foldly in an Expo Development Build with bundled ONNX models.'
    );
  }
  return NativeEngine.generatePapercraft(inputUri, options);
}

export async function exportPapercraftPdf(
  options: ExportPdfOptions
): Promise<ExportPdfResult> {
  if (!NativeEngine) {
    throw new Error(
      'Native PapercraftEngine PDF exporter requires an Expo Development Build.'
    );
  }
  return NativeEngine.exportPapercraftPdf(options);
}

export function subscribePipelineProgress(
  listener: (ev: PipelineProgressEvent) => void
): { remove: () => void } {
  if (!NativeEngine || !NativeEngine.addListener) {
    return { remove: () => {} };
  }
  return NativeEngine.addListener('onPipelineProgress', listener);
}
