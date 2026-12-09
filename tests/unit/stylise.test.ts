import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { repairNormals } from '../../src/engine/render/stylise';

describe('normals that can be normalised', () => {
  it('mends a vertex whose normal has no length, from its faces', () => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const normal = geometry.getAttribute('normal') as THREE.BufferAttribute;
    normal.setXYZ(2, 0, 0, 0);
    expect(repairNormals(geometry)).toBe(1);
    const mended = new THREE.Vector3().fromBufferAttribute(normal, 2);
    expect(mended.length()).toBeCloseTo(1, 6);
    expect(mended.z).toBeCloseTo(1, 6);
  });

  it('gives a vertex with no proper faces straight up rather than NaN', () => {
    // Every triangle degenerate: three points on a line.
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0], 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    expect(repairNormals(geometry)).toBe(3);
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < 3; i++) {
      expect(normal.getY(i)).toBeCloseTo(1, 6);
      expect(Number.isFinite(normal.getX(i) + normal.getZ(i))).toBe(true);
    }
  });

  it('leaves sound normals alone', () => {
    const geometry = new THREE.BoxGeometry();
    const before = Array.from(geometry.getAttribute('normal').array);
    expect(repairNormals(geometry)).toBe(0);
    expect(Array.from(geometry.getAttribute('normal').array)).toEqual(before);
  });
});
