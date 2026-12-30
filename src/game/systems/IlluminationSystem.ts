import * as THREE from 'three';
import type { EventBus } from '@core/events/EventBus';
import type { MusicDirector } from '@engine/audio/MusicDirector';
import type { DistrictRegistry, DistrictRuntime } from '../world/DistrictRegistry';
import type { DistrictId } from '../../data/content';

export interface DistrictLamps {
  district: DistrictId;
  lights: THREE.PointLight[];
  bulbs: THREE.Mesh[];
  /** Staggered ignition offsets, so lamps catch in a cascade, not in unison. */
  delays: number[];
}

/** Ignition duration, and the music ramp that runs alongside it. */
const IGNITE_SECONDS = 3.0;
const STEM_FADE_MS = 2500;

const _colour = new THREE.Color();
/**
 * What a candle behind paper looks like. Every district's light leans to it.
 *
 * Redder than it was (#ffc27a): light is multiplied by what it falls on, and
 * that amber on spring grass came out a pure yellow-green with no blue in it
 * at all, the colour of a highlighter (docs/43).
 */
const LANTERN = new THREE.Color('#ffae78');

/** A street lamp at full strength; a light that is something else says so in `userData.candela`. */
const LAMP_CANDELA = 13;
/** How long a lamp that has just been brought its light burns on in daylight. */
const FLARE_SECONDS = 7;
/** What the paper of a lit lamp keeps of its glow at noon. Its light keeps none. */
const PAPER_BY_DAY = 0.16;

/**
 * How brightly lit lamps burn, by the hour and the weather: they come up with
 * the golden hour, are out by mid-morning, and are lit again under a downpour
 * or in thick mist (docs/43).
 *
 * They used to burn at full strength all day, so noon had yellow pools round
 * every post and lighting a district changed nothing you could see at night
 * that was not there at midday.
 */
export function lampsBurn(sunHeight: number, weather: { rain: number; mist: number }): number {
  const dusk = 1 - THREE.MathUtils.smoothstep(sunHeight, 0.04, 0.3);
  const gloom = Math.max(
    0.6 * THREE.MathUtils.smoothstep(weather.rain, 0.25, 0.9),
    0.4 * THREE.MathUtils.smoothstep(weather.mist, 0.4, 1),
  );
  return Math.max(dusk, gloom);
}

/**
 * The core hook: delivering to a district wakes it up.
 *
 * One event drives four channels at once — lamps ignite in a cascade, the
 * terrain's district tint saturates from dusk to full colour, a music stem
 * fades in, and dormant life enables. The player *sees* the game filling in,
 * and it costs almost nothing to run: a few uniforms, some visibility flags and
 * a gain node (GDD §2.3A).
 *
 * The whole point of Pillar 1 is that the world **is** the progress bar, so
 * nothing here should ever be replaced by a percentage readout.
 */
export class IlluminationSystem {
  private readonly lampsByDistrict = new Map<DistrictId, DistrictLamps>();
  private readonly dormant = new Map<DistrictId, THREE.Object3D[]>();
  private readonly igniting = new Map<DistrictId, number>();
  /** Districts lit a moment ago, whose lamps burn whatever the hour: seconds left. */
  private readonly flares = new Map<DistrictId, number>();
  /** How brightly lit lamps burn now (`lampsBurn`). Night until told otherwise. */
  private burning = 1;

  // The sky, sun and ambient follow total illumination too, but they belong to
  // `Environment`, which reads it every frame. Owning them here as well meant
  // two systems writing the same light.
  constructor(
    private readonly bus: EventBus,
    private readonly districts: DistrictRegistry,
    private readonly music: MusicDirector | null,
  ) {}

  registerLamps(lamps: DistrictLamps): void {
    this.lampsByDistrict.set(lamps.district, lamps);
  }

  /** Objects that only appear once their district is lit. */
  registerDormant(district: DistrictId, objects: THREE.Object3D[]): void {
    for (const object of objects) object.visible = false;
    this.dormant.set(district, objects);
  }

  /** Begin the ignition sequence. Returns immediately; `update` animates it. */
  ignite(district: DistrictId): void {
    const runtime = this.districts.get(district);
    if (runtime.lit || this.igniting.has(district)) return;

    runtime.lit = true;
    this.igniting.set(district, 0);
    this.flares.set(district, IGNITE_SECONDS + FLARE_SECONDS);
    this.bus.emit('district:igniting', { district });

    // The stem ramp starts with the lamps so sound and light land together.
    const stem = runtime.def.stem;
    this.music?.enableStem(stem, STEM_FADE_MS);
    this.bus.emit('music:stemEnabled', { stem });
  }

  /**
   * How brightly lit lamps burn at this hour, in this weather (`lampsBurn`).
   * Called every frame; does nothing until it has changed enough to see.
   */
  setBurning(level: number): void {
    if (Math.abs(level - this.burning) < 0.004) return;
    this.burning = level;
    for (const runtime of this.districts.all) if (runtime.lit) this.applyLight(runtime, runtime.light);
  }

  /**
   * How brightly lit lamps burn in a district now, 0–1: by the hour, except
   * that one just lit burns at full strength whatever the hour and settles to
   * it over a few seconds. A delivery at noon is still seen to light the lamps.
   */
  burningIn(district: DistrictId): number {
    const left = this.flares.get(district) ?? 0;
    return Math.max(this.burning, THREE.MathUtils.smoothstep(left, 0, FLARE_SECONDS));
  }

  /**
   * Put every district back to dark, for a fresh run.
   *
   * Symmetrical with {@link restore}: instant, silent, no events. Without it,
   * starting a new run would need a page reload to clear the world — and a
   * reload drops the player back at the menu instead of into the run they just
   * asked for.
   */
  reset(): void {
    this.igniting.clear();
    this.flares.clear();
    for (const runtime of this.districts.all) {
      runtime.lit = false;
      runtime.light = 0;
      this.applyLight(runtime, 0);
    }
    for (const objects of this.dormant.values()) {
      for (const object of objects) object.visible = false;
    }
  }

  /** Restore a loaded save: districts snap to lit with no animation. */
  restore(litDistricts: readonly string[]): void {
    for (const id of litDistricts) {
      const runtime = this.districts.all.find((d) => d.def.id === id);
      if (!runtime) continue;
      runtime.lit = true;
      runtime.light = 1;
      this.applyLight(runtime, 1);
      this.revealDormant(runtime.def.id);
    }
  }

  update(dt: number): void {
    // Lamps lit a moment ago settle to the hour.
    for (const [district, left] of [...this.flares]) {
      if (left > dt) this.flares.set(district, left - dt);
      else this.flares.delete(district);
      if (!this.igniting.has(district)) this.applyLight(this.districts.get(district), this.districts.get(district).light);
    }
    if (this.igniting.size === 0) return;

    for (const [district, elapsed] of [...this.igniting]) {
      const next = elapsed + dt;
      const runtime = this.districts.get(district);

      const t = Math.min(1, next / IGNITE_SECONDS);
      // Ease-out: the light rushes in and settles, rather than ramping linearly.
      runtime.light = 1 - Math.pow(1 - t, 3);
      this.applyLight(runtime, runtime.light);

      // Life returns a beat before the light finishes, so the district feels
      // inhabited rather than merely illuminated.
      if (elapsed < 1.8 && next >= 1.8) this.revealDormant(district);

      if (t >= 1) {
        this.igniting.delete(district);
        this.bus.emit('district:lit', {
          district,
          litCount: this.districts.litCount,
        });
      } else {
        this.igniting.set(district, next);
      }
    }
  }

  private applyLight(runtime: DistrictRuntime, level: number): void {
    const lamps = this.lampsByDistrict.get(runtime.def.id);
    if (!lamps) return;

    // The district's own colour, warmed most of the way to lantern light: a
    // paper lantern glowing pure green or blue reads as a neon sign. Enough
    // of the hue survives to tell the districts apart.
    _colour.set(runtime.def.litColour).lerp(LANTERN, 0.78);
    const strength = this.burningIn(runtime.def.id);

    for (let i = 0; i < lamps.lights.length; i++) {
      // Each lamp has its own delay, so they catch one after another.
      const delay = lamps.delays[i] ?? 0;
      const local = THREE.MathUtils.clamp((level - delay) / Math.max(0.01, 1 - delay), 0, 1);

      const light = lamps.lights[i];
      if (light) {
        // Candela, not the old arbitrary unit.
        //
        // This was `local * 9`, tuned against three's pre-r155 lighting model.
        // Since r155 a point light is physical, so 9 cd at the ~8 m a street
        // lamp is usually seen from lands at about 0.14 — invisible. A district
        // could report `light = 1` with every lamp reporting "on" and the
        // street stayed pitch dark, which is exactly what it did.
        //
        // Paired with the softened decay in `createLamp`: at strict 1/d² the
        // intensity that reads across the plaza also blows out the wall you are
        // standing next to, and there is no single number that works at both
        // ends. Tuned against real bloom — the first pass at this was set on a
        // machine where post-processing was off and came out far too hot.
        light.intensity = local * strength * ((light.userData.candela as number | undefined) ?? LAMP_CANDELA);
        light.color.copy(_colour);
      }

      const bulb = lamps.bulbs[i];
      if (bulb) {
        const material = bulb.material as THREE.MeshStandardMaterial;
        // The bulb has to read as lit *without* bloom, because bloom is off on
        // the low quality tier — and a player on integrated graphics still
        // needs to see that the district came back. By day the paper keeps a
        // little of it: a lamp that is lit but outshone, not one that is out.
        material.emissiveIntensity = local * 3.2 * Math.max(PAPER_BY_DAY, strength);
        material.emissive.copy(_colour);
      }
    }
  }

  private revealDormant(district: DistrictId): void {
    for (const object of this.dormant.get(district) ?? []) object.visible = true;
  }
}
