// S6.5 environment kit — Poly Haven CC0 ground/cladding textures (KTX2) + 1K HDRI env.
// PURE I/O + material factory layer: nothing here reads or mutates sim state, and every
// consumer keeps its flat-color fallback until a texture resolves (same "load then swap"
// pattern as GlbModel). Rule 5 safe: textures are static art assets, not projections.
//
// Resolve assets through Vite's asset pipeline. This emits fingerprinted URLs for both
// dev and production builds instead of relying on a developer-specific Windows /@fs path.
// The glob is deliberately scoped to the two known asset folders so unrelated files are
// not pulled into the browser bundle.
// eslint-disable-next-line @typescript-eslint/no-var-requires
import * as THREE from 'three';
// @ts-ignore untyped three/examples (repo convention: vite build + vitest gate, no tsc pass)
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
// @ts-ignore untyped three/examples
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

const ASSET_URLS = import.meta.glob('./assets/{textures,hdri}/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function assetUrl(path: string): string {
  const url = ASSET_URLS[path];
  if (!url) throw new Error(`Missing bundled environment asset: ${path}`);
  return url;
}

function textureUrl(fileName: string): string {
  return assetUrl(`./assets/textures/${fileName}`);
}

export const HDRI_URL = assetUrl('./assets/hdri/kloofendal.hdr');

let ktx2Loader: KTX2Loader | null = null;

/** One shared KTX2Loader (transcoder wasm fetched once per renderer). */
export function getKtx2Loader(renderer: THREE.WebGLRenderer): KTX2Loader {
  if (!ktx2Loader) {
    // The transcoder is served from the fullplant app-root public/ directory. Prefixing with
    // Vite's BASE_URL keeps the path aligned with the configured deployment base.
    ktx2Loader = new KTX2Loader()
      .setTranscoderPath(`${import.meta.env.BASE_URL}basis/`)
      .detectSupport(renderer);
  }
  return ktx2Loader;
}

export interface PbrMaps {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  metalnessMap: THREE.Texture | null;
}

/** Load a Poly Haven PBR set (diff/normal/arm KTX2) and apply it onto an EXISTING
 *  material once ready. ARM packing: R=AO, G=roughness, B=metalness — roughness and
 *  metalness read the green/blue channels of the same texture; AO stays unused for now
 *  (aoMap needs uv2; diorama ground does not need it). */
export function applyPbrSet(
  renderer: THREE.WebGLRenderer,
  material: THREE.MeshStandardMaterial,
  setName: 'asphalt_floor' | 'dirt_floor',
  repeat: [number, number],
  onDone?: (maps: PbrMaps) => void,
): void {
  const loader = getKtx2Loader(renderer);
  const maps: PbrMaps = { map: null, normalMap: null, roughnessMap: null, metalnessMap: null };
  const finish = () => {
    if (maps.map) material.map = maps.map;
    if (maps.normalMap) material.normalMap = maps.normalMap;
    if (maps.roughnessMap) {
      material.roughness = 1; // roughnessMap green channel scales it
      material.roughnessMap = maps.roughnessMap;
    }
    if (maps.metalnessMap) {
      material.metalness = 0; // asphalt/dirt are dielectric; B channel of ARM is 0 anyway
      material.metalnessMap = maps.metalnessMap;
    }
    material.needsUpdate = true;
    onDone?.(maps);
  };
  const tune = (t: THREE.Texture | null, srgb: boolean): THREE.Texture | null => {
    if (!t) return null;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  loader.load(textureUrl(`${setName}_diff.ktx2`), (t: THREE.Texture) => { maps.map = tune(t as THREE.Texture, true); finish(); },
    undefined, () => console.warn(`KTX2 load failed: ${setName}_diff`));
  loader.load(textureUrl(`${setName}_nor.ktx2`), (t) => { maps.normalMap = tune(t as THREE.Texture, false); finish(); },
    undefined, () => console.warn(`KTX2 load failed: ${setName}_nor`));
  loader.load(textureUrl(`${setName}_arm.ktx2`), (t) => {
    const arm = tune(t as THREE.Texture, false);
    maps.roughnessMap = arm;
    maps.metalnessMap = arm; // same texture; material samples G/B channels
    finish();
  }, undefined, () => console.warn(`KTX2 load failed: ${setName}_arm`));
}

/** Desktop-only 1K HDRI environment lighting (PLAN_FORGED S6.5 gate). Applies as scene
 *  envMap for reflections + soft ambient; background stays the flat fog color so the
 *  readable-diorama rule holds (no skybox spectacle, no day/night). */
export function applyHdriEnv(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  opts: { intensity?: number } = {},
): void {
  new RGBELoader().load(HDRI_URL, (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromEquirectangular(hdr).texture;
    scene.environment = env;
    if (opts.intensity != null) scene.environmentIntensity = opts.intensity;
    hdr.dispose();
    pmrem.dispose();
  }, undefined, () => console.warn('HDRI load failed — rig stays lights-only'));
}
