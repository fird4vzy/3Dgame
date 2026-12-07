import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createWorldMaterial } from './WorldMaterial';

/**
 * Bring an imported model into this world.
 *
 * Generated and marketplace assets arrive as physically-shaded glTF at an
 * arbitrary scale, with the origin wherever the exporter felt like putting it.
 * Dropped straight into the scene they look *wrong* in three separate ways at
 * once — wrong size, floating or sunk, and lit by whatever their exporter
 * guessed — and the natural reaction is that the asset is bad. It usually is
 * not. It has simply never been converted.
 *
 * This is that conversion, and it exists as one function so that every import
 * gets the identical treatment. The moment two models come in through two
 * different paths, they stop looking like they belong to the same game, and no
 * amount of per-model fiddling puts that back.
 */

export interface StyliseOptions {
  /**
   * Target height in metres, measured across the model's bounding box.
   *
   * Almost always the right control. Exporters disagree about units — some
   * write centimetres, some write "1 unit = whatever looked right" — and a
   * scale *factor* propagates that disagreement into our scene. A height is
   * unambiguous: a cottage is three metres tall wherever it came from.
   */
  height?: number;
  /**
   * Where the origin should end up.
   *
   * `feet` puts it on the ground under the model's centre, which is what
   * anything standing on the planet needs. `centre` is for things that hang or
   * orbit.
   */
  anchor?: 'feet' | 'centre';
  /**
   * Pull every colour this far toward the world palette, 0..1.
   *
   * Generated art arrives a little more saturated than the valley around it,
   * and each generator run picks its own palette. A small pull toward a shared
   * tint is what makes a set of models from different sources read as one art
   * direction. 0 keeps the author's colours.
   */
  harmonise?: number;
  /** The colour `harmonise` pulls toward. */
  harmonyTint?: THREE.Color;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

const DEFAULT_TINT = new THREE.Color('#b9b49c');

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _centre = new THREE.Vector3();

/**
 * How many samples a texture may take along a surface seen edge-on.
 *
 * It was 1, three's default, which is the largest single reason the houses
 * looked blurred: a roof is nearly always seen at a grazing angle, and
 * without anisotropic filtering the sampler picks the mip level for the
 * *steepest* axis and smears the other one. Eight is past the point of
 * visible return and costs very little.
 */
export const TEXTURE_ANISOTROPY = 8;

/** Make a colour map as sharp as its pixels allow. */
export function sharpen(texture: THREE.Texture | null): THREE.Texture | null {
  if (!texture) return null;
  texture.anisotropy = TEXTURE_ANISOTROPY;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Give every vertex a normal that can be normalised.
 *
 * Generated meshes come with degenerate triangles, and a vertex that only
 * touches them gets a normal of length zero. The shader normalises it into
 * NaN, the pixel is NaN, and bloom's blur spreads one NaN pixel over the
 * whole frame: the Spire's rocks turned the picture black whenever they were
 * in view (docs/37). Such vertices get the normal their neighbouring faces
 * give them, or straight up if they have no faces worth the name. Returns how
 * many were mended.
 */
export function repairNormals(geometry: THREE.BufferGeometry): number {
  const normal = geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!normal) {
    geometry.computeVertexNormals();
    return geometry.getAttribute('position').count;
  }
  const broken: number[] = [];
  for (let i = 0; i < normal.count; i++) {
    const x = normal.getX(i);
    const y = normal.getY(i);
    const z = normal.getZ(i);
    const length = Math.hypot(x, y, z);
    if (!(length > 1e-6) || !Number.isFinite(length)) broken.push(i);
  }
  if (broken.length === 0) return 0;
  const fresh = geometry.clone();
  fresh.computeVertexNormals();
  const smooth = fresh.getAttribute('normal') as THREE.BufferAttribute;
  for (const i of broken) {
    _mend.fromBufferAttribute(smooth, i);
    if (!(_mend.lengthSq() > 1e-12) || !Number.isFinite(_mend.x + _mend.y + _mend.z)) _mend.set(0, 1, 0);
    _mend.normalize();
    normal.setXYZ(i, _mend.x, _mend.y, _mend.z);
  }
  normal.needsUpdate = true;
  fresh.dispose();
  return broken.length;
}

const _mend = new THREE.Vector3();

/**
 * Convert one material to the world's shading, keeping its picture.
 *
 * The base colour map is the reason to import a textured model, so it is kept
 * and filtered as sharply as it allows. The physical maps are dropped: the
 * world is cel-shaded (see `WorldMaterial`), and a roughness or metalness map
 * has nothing to say to two flat tones. Emissive survives, since the
 * illumination system drives emissive on lamps.
 */
function toWorld(source: THREE.Material, options: StyliseOptions): THREE.MeshToonMaterial {
  const from = source as THREE.MeshStandardMaterial;

  const material = createWorldMaterial({
    color: from.color?.clone() ?? new THREE.Color('#ffffff'),
    map: sharpen(from.map ?? null),
    transparent: from.transparent ?? false,
    opacity: from.opacity ?? 1,
    alphaTest: from.alphaTest ?? 0,
    side: from.side ?? THREE.FrontSide,
  });

  if (from.emissive) {
    material.emissive = from.emissive.clone();
    material.emissiveMap = from.emissiveMap ?? null;
    material.emissiveIntensity = from.emissiveIntensity ?? 1;
  }

  const pull = options.harmonise ?? 0;
  if (pull > 0) {
    material.color.lerp(options.harmonyTint ?? DEFAULT_TINT, pull);
  }

  material.name = `${source.name || 'imported'}_world`;
  return material;
}

/**
 * Restyle, rescale and re-anchor a loaded glTF scene, in place.
 *
 * Returns the same object for chaining. Safe to call on a group that has
 * already been added to a scene.
 */
export function styliseModel(root: THREE.Object3D, options: StyliseOptions = {}): THREE.Object3D {
  // Materials first: converting after scaling would be identical, but doing it
  // first means the bounding box below is measured on the final materials, which
  // matters if any of them turn out to be double-sided.
  const converted = new Map<THREE.Material, THREE.MeshToonMaterial>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;

    const replace = (material: THREE.Material): THREE.MeshToonMaterial => {
      const existing = converted.get(material);
      if (existing) return existing;
      const world = toWorld(material, options);
      converted.set(material, world);
      // The original is ours to dispose: GLTFLoader created it for this scene
      // and nothing else references it.
      material.dispose();
      return world;
    };

    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(replace)
      : replace(mesh.material);
    repairNormals(mesh.geometry);

    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;
  });

  // Scale to a real-world height.
  root.updateWorldMatrix(true, true);
  _box.setFromObject(root);
  _box.getSize(_size);

  const target = options.height;
  if (target && _size.y > 1e-4) {
    const scale = target / _size.y;
    root.scale.multiplyScalar(scale);
    root.updateWorldMatrix(true, true);
    _box.setFromObject(root);
    _box.getSize(_size);
  }

  // Re-anchor.
  //
  // Done by shifting the *children*, not the root, so the caller keeps a clean
  // object whose own position means "where this thing is in the world". Move
  // the root instead and every placement afterwards has to know about a hidden
  // offset.
  _box.getCenter(_centre);
  const anchor = options.anchor ?? 'feet';
  const shift = new THREE.Vector3(
    -_centre.x,
    anchor === 'feet' ? -_box.min.y : -_centre.y,
    -_centre.z,
  );

  // The bounding box is in **world** units; a child's position is in the
  // root's local space. After the rescale above those two differ by exactly
  // the root's scale, so applying a world-space shift to a local position
  // under-corrects by that factor.
  //
  // On a model scaled to 0.46 that left a farmhouse hovering six and a half
  // metres in the air, and it only showed up because the instanced path
  // re-anchors on the baked geometry and therefore looked right in game while
  // the preview tool looked wrong. A tool that disagrees with the game is
  // worse than no tool.
  shift.divide(root.scale);

  if (shift.lengthSq() > 1e-8) {
    for (const child of root.children) child.position.add(shift);
  }
  root.updateWorldMatrix(true, true);

  return root;
}

const loader = new GLTFLoader();

/** Load a glTF/GLB and stylise it. */
export async function loadStylisedModel(
  url: string,
  options: StyliseOptions = {},
): Promise<THREE.Object3D> {
  const gltf = await loader.loadAsync(url);
  return styliseModel(gltf.scene, options);
}

/**
 * Report what an imported model actually contains.
 *
 * Called by `tools/model-preview.html`. Worth having as a function rather than
 * an ad-hoc traversal in the tool, because the numbers it prints — triangle
 * count, material count, texture sizes — are exactly the ones that decide
 * whether an asset can be used as-is or needs decimating first, and they should
 * be measured the same way every time.
 */
export function describeModel(root: THREE.Object3D): {
  triangles: number;
  meshes: number;
  materials: number;
  textures: string[];
  size: { x: number; y: number; z: number };
} {
  let triangles = 0;
  let meshes = 0;
  const materials = new Set<THREE.Material>();
  const textures = new Set<string>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    meshes++;

    const geometry = mesh.geometry;
    const index = geometry.getIndex();
    const position = geometry.getAttribute('position');
    triangles += index ? index.count / 3 : (position?.count ?? 0) / 3;

    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      const map = (material as THREE.MeshStandardMaterial).map;
      if (map?.image) textures.add(`${map.image.width}x${map.image.height}`);
    }
  });

  _box.setFromObject(root);
  _box.getSize(_size);

  return {
    triangles: Math.round(triangles),
    meshes,
    materials: materials.size,
    textures: [...textures],
    size: { x: +_size.x.toFixed(3), y: +_size.y.toFixed(3), z: +_size.z.toFixed(3) },
  };
}
