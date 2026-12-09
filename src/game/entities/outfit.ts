import * as THREE from 'three';

/**
 * Dress the VRoid model in the courier's clothes.
 *
 * The model already has her long dark hair, glasses and white sneakers. What
 * it wore was a navy sleeveless top and dark jeans; she likes burgundy and
 * brown, so the top becomes a burgundy knit and the jeans brown wide-leg
 * trousers. Both are repainted at load from the model's own textures, which
 * keeps every seam, pocket and fold the artist drew and only changes the
 * cloth. The geometry is untouched; the sheet's rolled sleeves are painted
 * onto her arms (`sleeves`, docs/36).
 *
 * (The first dressing was the character sheet's white shirt with lavender
 * stripes and light jeans, docs/27. Its lessons hold for any colour: bleed
 * the cloth under cut-away texels, keep the trims, and check the top still
 * reads as cloth against her skin from behind in golden light.)
 */

type RGB = readonly [number, number, number];

/** Her clothes, in sRGB. */
export const OUTFIT = {
  /** Burgundy knit top. */
  top: [88, 22, 36] as RGB,
  /** Brown wide-leg trousers. */
  trousers: [100, 78, 62] as RGB,
  /** The trousers' shadow tone. VRoid's default is a cool pink, which reads as a stain on brown. */
  trousersShade: new THREE.Color('#cdc3bd'),
};

/** A VRM's MToon material, as far as this module needs it. */
type ClothMaterial = THREE.Material & {
  map?: THREE.Texture | null;
  shadeMultiplyTexture?: THREE.Texture | null;
  shadeColorFactor?: THREE.Color;
};

/** Repaint the top and the trousers of a VRoid model. Safe to call where there is no DOM. */
export function dressAria(root: THREE.Object3D): void {
  if (typeof document === 'undefined') return;
  const painted = new Map<THREE.Texture, THREE.Texture | null>();
  const top = knit(OUTFIT.top);
  const trousers = cloth(OUTFIT.trousers);

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const garment = material as ClothMaterial;
      // The sheet's rolled sleeves, painted on her arms (see `sleeves`).
      if (/_Body_/.test(material.name) && (mesh as THREE.SkinnedMesh).isSkinnedMesh) {
        const arms = sleeves(mesh as THREE.SkinnedMesh, OUTFIT.top);
        if (!arms) continue;
        for (const slot of ['map', 'shadeMultiplyTexture'] as const) {
          const source = garment[slot];
          if (!source) continue;
          if (!painted.has(source)) painted.set(source, repaint(source, arms));
          const replacement = painted.get(source);
          if (replacement) garment[slot] = replacement;
        }
        continue;
      }
      const paint = /_Tops_/.test(material.name) ? top : /_Bottoms_/.test(material.name) ? trousers : null;
      if (!paint) continue;
      if (paint === trousers) garment.shadeColorFactor?.copy(OUTFIT.trousersShade);
      for (const slot of ['map', 'shadeMultiplyTexture'] as const) {
        const source = garment[slot];
        if (!source) continue;
        if (!painted.has(source)) painted.set(source, repaint(source, paint));
        const replacement = painted.get(source);
        if (replacement) garment[slot] = replacement;
      }
    }
  });
}

type Painter = (pixels: Uint8ClampedArray, width: number, height: number) => void;

/**
 * Largest side of a repainted texture. On screen she is a few hundred pixels
 * tall; the model's 2048² top is four times the memory for nothing visible.
 */
const MAX_SIZE = 1024;

function repaint(source: THREE.Texture, paint: Painter): THREE.Texture | null {
  const image = source.image as (CanvasImageSource & { width?: number; height?: number }) | null;
  const sourceWidth = image?.width ?? 0;
  const sourceHeight = image?.height ?? 0;
  if (!image || sourceWidth === 0 || sourceHeight === 0) return null;
  const fit = Math.min(1, MAX_SIZE / Math.max(sourceWidth, sourceHeight));
  const width = Math.round(sourceWidth * fit);
  const height = Math.round(sourceHeight * fit);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  paint(pixels, width, height);

  // A data texture, not a canvas one: a canvas stores premultiplied colour
  // and loses the RGB under every fully transparent texel. Those are what the
  // mip chain averages into the edges of a cut-out, and black there drew a
  // dark rim round the hem and armholes at any distance.
  const texture = new THREE.DataTexture(new Uint8Array(pixels.buffer), width, height, THREE.RGBAFormat);
  texture.name = `${source.name || 'cloth'}_dressed`;
  texture.flipY = source.flipY;
  texture.colorSpace = source.colorSpace;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.max(source.anisotropy, 4);
  texture.channel = source.channel;
  texture.needsUpdate = true;
  return texture;
}

const luminance = (p: Uint8ClampedArray, i: number): number => 0.2126 * p[i]! + 0.7152 * p[i + 1]! + 0.0722 * p[i + 2]!;

/** Mean luminance of the pixels `include` accepts. */
function meanLuminance(pixels: Uint8ClampedArray, include: (i: number) => boolean): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!include(i)) continue;
    sum += luminance(pixels, i);
    count++;
  }
  return count > 0 ? sum / count : 1;
}

/**
 * A ribbed knit in `colour`.
 *
 * The cloth's own shading is kept as a multiplier (folds under the arms stay
 * folds) and fine ribs run straight down the texture, which on this layout
 * is straight down the body, about 8 mm apart on her: from where the camera
 * sits they melt into the colour, close up they make it read as knitwear
 * rather than plastic.
 */
export function knit(colour: RGB): Painter {
  return (pixels, width) => {
    const mean = meanLuminance(pixels, (i) => pixels[i + 3]! > 128);
    const period = Math.max(4, Math.round(width / 96));
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 0) {
        // Cut away, but bled the cloth's colour, so mips fade the edge to it.
        pixels[i] = colour[0];
        pixels[i + 1] = colour[1];
        pixels[i + 2] = colour[2];
        continue;
      }
      const shade = THREE.MathUtils.clamp(1 - (1 - luminance(pixels, i) / mean) * 0.6, 0.7, 1.08);
      const x = (i / 4) % width;
      const rib = 0.5 + 0.5 * Math.cos(((x + 0.5) / period) * Math.PI * 2);
      const tone = shade * (1 - 0.16 * rib);
      for (let c = 0; c < 3; c++) pixels[i + c] = colour[c]! * tone;
    }
  };
}

/**
 * Woven cloth in `colour`, from the jeans' texture.
 *
 * Everything is repainted except the trims — gold stitching, rivets, the
 * leather patch, the red tab — which keep their colours, as they would on
 * real trousers. The weave, fades and seams come through as variation in
 * brightness around the new colour, so a seam stays a seam.
 */
export function cloth(colour: RGB): Painter {
  return (pixels) => {
    const trim = (i: number): boolean => {
      const r = pixels[i]!;
      return r > pixels[i + 2]! + 18 && r - Math.min(pixels[i + 1]!, pixels[i + 2]!) > 24;
    };
    const mean = meanLuminance(pixels, (i) => !trim(i));
    for (let i = 0; i < pixels.length; i += 4) {
      if (trim(i)) continue;
      const shade = THREE.MathUtils.clamp(0.55 + 0.45 * (luminance(pixels, i) / mean), 0.45, 1.2);
      for (let c = 0; c < 3; c++) pixels[i + c] = colour[c]! * shade;
    }
  };
}

/** Where her rolled sleeves end: the fraction of the way from the shoulder joint to the elbow. */
export const SLEEVE_END = 0.9;
/** The rolled cuff runs from here to the end. */
export const CUFF_FROM = 0.74;

/**
 * The character sheet's rolled sleeves, painted on her arms.
 *
 * Her top is sleeveless in its geometry: the export kept only the tank top's
 * triangles, though the sleeves' bones are still in the skeleton. New
 * geometry would have to be skinned, fitted and kept out of her arms, so the
 * sleeves are painted onto the arms' own skin instead, as the top and the
 * trousers are repainted: the knit from the shoulder to just above the elbow,
 * a rolled cuff in a lighter band, the skin's shading kept as the cloth's.
 *
 * Where comes from the skeleton, not from guessing in the texture. Every
 * vertex skinned mostly to an arm gets its distance from the shoulder joint
 * toward the elbow, in the bind pose; the triangles are filled in UV space
 * with that distance interpolated, so the sleeve ends on one clean line round
 * the arm wherever the UV seams run.
 */
export function sleeves(body: THREE.SkinnedMesh, colour: RGB): Painter | null {
  const geometry = body.geometry;
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const skinIndex = geometry.getAttribute('skinIndex');
  const skinWeight = geometry.getAttribute('skinWeight');
  const index = geometry.index;
  if (!position || !uv || !skinIndex || !skinWeight || !index) return null;

  const bones = body.skeleton.bones;
  const find = (side: 'L' | 'R', part: string): number => bones.findIndex((b) => b.name === `J_Bip_${side}_${part}`);
  const sides = (['L', 'R'] as const).map((side) => ({
    shoulder: find(side, 'Shoulder'),
    upper: find(side, 'UpperArm'),
    lower: find(side, 'LowerArm'),
  }));
  if (sides.some((s) => s.upper < 0 || s.lower < 0)) return null;

  // The joints in the geometry's own space, from the bind pose.
  const jointAt = (bone: number): THREE.Vector3 =>
    new THREE.Vector3()
      .setFromMatrixPosition(new THREE.Matrix4().copy(body.skeleton.boneInverses[bone]!).invert())
      .applyMatrix4(body.bindMatrixInverse);
  const axes = sides.map((s) => {
    const from = jointAt(s.upper);
    return { from, along: jointAt(s.lower).sub(from) };
  });

  // Per vertex: how much it belongs to an arm, and how far down it it is.
  const count = position.count;
  const arm = new Float32Array(count);
  const reach = new Float32Array(count);
  const at = new THREE.Vector3();
  for (let v = 0; v < count; v++) {
    let best = 0;
    let side = 0;
    for (let s = 0; s < 2; s++) {
      let weight = 0;
      for (let k = 0; k < 4; k++) {
        const bone = skinIndex.getComponent(v, k);
        const w = skinWeight.getComponent(v, k);
        if (bone === sides[s]!.upper || bone === sides[s]!.lower) weight += w;
        else if (bone === sides[s]!.shoulder) weight += w * 0.8;
      }
      if (weight > best) {
        best = weight;
        side = s;
      }
    }
    arm[v] = best;
    const axis = axes[side]!;
    at.fromBufferAttribute(position, v).sub(axis.from);
    reach[v] = at.dot(axis.along) / axis.along.lengthSq();
  }

  return (pixels, width, height) => {
    // Coverage and distance down the arm, per texel, from the arm's triangles.
    const cover = new Float32Array(width * height);
    const down = new Float32Array(width * height);
    for (let t = 0; t + 2 < index.count; t += 3) {
      const a = index.getX(t);
      const b = index.getX(t + 1);
      const c = index.getX(t + 2);
      if (Math.max(arm[a]!, arm[b]!, arm[c]!) < 0.3) continue;
      const ax = uv.getX(a) * width - 0.5;
      const ay = uv.getY(a) * height - 0.5;
      const bx = uv.getX(b) * width - 0.5;
      const by = uv.getY(b) * height - 0.5;
      const cx = uv.getX(c) * width - 0.5;
      const cy = uv.getY(c) * height - 0.5;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          // Barycentric, with half a texel of slack so neighbouring
          // triangles meet without a crack.
          const l1 = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
          const l2 = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
          const l0 = 1 - l1 - l2;
          if (l0 < -0.02 || l1 < -0.02 || l2 < -0.02) continue;
          const belongs = l0 * arm[a]! + l1 * arm[b]! + l2 * arm[c]!;
          const reached = l0 * reach[a]! + l1 * reach[b]! + l2 * reach[c]!;
          const sleeve =
            THREE.MathUtils.smoothstep(belongs, 0.42, 0.55) *
            (1 - THREE.MathUtils.smoothstep(reached, SLEEVE_END - 0.012, SLEEVE_END + 0.012)) *
            THREE.MathUtils.smoothstep(reached, -0.6, -0.5);
          const i = y * width + x;
          if (sleeve > cover[i]!) {
            cover[i] = sleeve;
            down[i] = reached;
          }
        }
      }
    }

    const mean = meanLuminance(pixels, (i) => cover[i / 4]! > 0.5);
    const period = Math.max(3, Math.round(width / 110));
    for (let i = 0; i < width * height; i++) {
      const amount = cover[i]!;
      if (amount <= 0) continue;
      const p = i * 4;
      const reached = down[i]!;
      const shade = THREE.MathUtils.clamp(1 - (1 - luminance(pixels, p) / mean) * 0.6, 0.7, 1.08);
      // Ribs down the sleeve; round the cuff, the roll's own folds.
      const cuff = THREE.MathUtils.smoothstep(reached, CUFF_FROM - 0.008, CUFF_FROM + 0.008);
      const ribDown = 0.5 + 0.5 * Math.cos((((i % width) + 0.5) / period) * Math.PI * 2);
      const ribRound = 0.5 + 0.5 * Math.cos(((reached - CUFF_FROM) / (SLEEVE_END - CUFF_FROM)) * Math.PI * 2 * 3);
      let tone = shade * (1 - 0.16 * (ribDown * (1 - cuff) + ribRound * cuff));
      tone *= 1 + 0.2 * cuff;
      // A crease where the roll starts, and a darker edge where it ends.
      tone *= 1 - 0.35 * Math.exp(-(((reached - CUFF_FROM) / 0.012) ** 2));
      tone *= 1 - 0.3 * Math.exp(-(((reached - SLEEVE_END) / 0.01) ** 2));
      for (let ch = 0; ch < 3; ch++) {
        pixels[p + ch] = pixels[p + ch]! + (colour[ch]! * tone - pixels[p + ch]!) * amount;
      }
    }
  };
}
