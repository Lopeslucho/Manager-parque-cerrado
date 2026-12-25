declare module 'n8ao' {
  import type { Camera, Scene } from 'three';
  export class N8AOPostPass { constructor(scene: Scene, camera: Camera, w?: number, h?: number); configuration: Record<string, unknown>; setQualityMode(m: string): void; setSize(w: number, h: number): void; enabled: boolean }
}
