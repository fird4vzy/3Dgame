import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CUFF_FROM, SLEEVE_END, sleeves } from '../../src/game/entities/outfit';

/**
 * A straight arm along x: shoulder joint at 0, elbow at 1, wrist at 2. Its
 * strip of triangles runs across the texture with u = x / 2, so a texel's
 * column says how far down the arm it is.
 */
function arm(): THREE.SkinnedMesh {
  const names = ['J_Bip_L_Shoulder', 'J_Bip_L_UpperArm', 'J_Bip_L_LowerArm', 'J_Bip_R_Shoulder', 'J_Bip_R_UpperArm', 'J_Bip_R_LowerArm'];
  const bones = names.map((name) => Object.assign(new THREE.Bone(), { name }));
  bones[1]!.position.set(0, 0, 0);
  bones[2]!.position.set(1, 0, 0);
  bones[4]!.position.set(-50, 0, 0);
  bones[5]!.position.set(-51, 0, 0);
  for (const bone of bones) bone.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * 2;
    for (const y of [-0.1, 0.1]) {
      positions.push(x, y, 0);
      uvs.push(x / 2, y > 0 ? 0.9 : 0.1);
      // Upper arm to the elbow, blending over it, forearm after.
      const lower = THREE.MathUtils.clamp((x - 0.85) / 0.3, 0, 1);
      skinIndex.push(1, 2, 0, 0);
      skinWeight.push(1 - lower, lower, 0, 0);
    }
    if (i < steps) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  geometry.setIndex(index);
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
  mesh.add(bones[0]!, bones[1]!, bones[3]!, bones[4]!);
  bones[1]!.add(bones[2]!);
  bones[4]!.add(bones[5]!);
  mesh.bind(skeleton);
  return mesh;
}

describe('the rolled sleeves', () => {
  const width = 200;
  const height = 10;
  const paint = (): Uint8ClampedArray => {
    const painter = sleeves(arm(), [88, 22, 36]);
    expect(painter).not.toBeNull();
    const pixels = new Uint8ClampedArray(width * height * 4).fill(240);
    painter!(pixels, width, height);
    return pixels;
  };
  /** Red over blue in the middle row, at a fraction of the way down the arm (0 shoulder, 1 elbow). */
  const redness = (pixels: Uint8ClampedArray, reach: number): number => {
    const x = Math.round((reach / 2) * width);
    const p = (Math.floor(height / 2) * width + x) * 4;
    return pixels[p]! - pixels[p + 2]!;
  };

  it('covers the upper arm in the knit', () => {
    const pixels = paint();
    for (const reach of [0.1, 0.3, 0.5, 0.65]) expect(redness(pixels, reach)).toBeGreaterThan(30);
  });

  it('ends just above the elbow and leaves the forearm bare', () => {
    const pixels = paint();
    for (const reach of [SLEEVE_END + 0.06, 1.2, 1.6, 1.9]) expect(redness(pixels, reach)).toBeLessThan(5);
  });

  it('rolls the last of it into a lighter cuff', () => {
    const pixels = paint();
    const lum = (reach: number): number => {
      const x = Math.round((reach / 2) * width);
      const p = (Math.floor(height / 2) * width + x) * 4;
      return pixels[p]! + pixels[p + 1]! + pixels[p + 2]!;
    };
    const cuff = (CUFF_FROM + SLEEVE_END) / 2;
    expect(lum(cuff)).toBeGreaterThan(lum(0.4) * 0.9);
    expect(redness(pixels, cuff)).toBeGreaterThan(30);
  });

  it('declines a body without arms', () => {
    const plain = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    plain.geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(24 * 4).fill(0), 4));
    plain.geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(24 * 4).fill(0), 4));
    plain.bind(new THREE.Skeleton([new THREE.Bone()]));
    expect(sleeves(plain, [88, 22, 36])).toBeNull();
  });
});
