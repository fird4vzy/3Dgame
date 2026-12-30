import * as THREE from 'three';
import { World } from '@engine/entity/World';
import { Entity } from '@engine/entity/Entity';
import { BvhWorld } from '@engine/physics/BvhWorld';
import { colliderTriangles } from '@engine/physics/colliders';
import type { InputManager } from '@engine/input/InputManager';
import type { EventBus } from '@core/events/EventBus';
import type { RendererService } from '@engine/render/RendererService';
import type { MusicDirector } from '@engine/audio/MusicDirector';
import type { IScene } from '@engine/scene/IScene';
import type { LoadedCharacter } from '@engine/character/CharacterFactory';
import type { ClipName } from '@engine/character/CharacterDefinition';
import { shouldBeVisible } from '@core/math/spherical';
import { PLANET_RADIUS, PLAYER_HEIGHT, SEA_LEVEL_RADIUS, WORLD_SEED } from '@config/constants';

import { PlanetTerrain } from '@game/world/PlanetTerrain';
import { DistrictRegistry } from '@game/world/DistrictRegistry';
import {
  surfacePoint,
  surfaceQuaternion,
  scatterAround,
  walkingDistance,
} from '@game/world/placement';
import { SphericalCharacterController } from '@game/components/SphericalCharacterController';
import { GlideComponent } from '@game/components/GlideComponent';
import { FollowRig } from '@game/camera/FollowRig';
import { Flyover, FLYOVER_SECONDS } from '@game/camera/Flyover';
import { createPlaceholderCharacter } from '@game/entities/PlaceholderCharacter';
import {
  createLamp,
  createParcel,
  createShard,
  createVillager,
  createInteractionRing,
} from '@game/entities/props';

import { InteractionSystem } from '@game/systems/InteractionSystem';
import { WarmthSystem } from '@game/systems/WarmthSystem';
import { QuestSystem } from '@game/systems/QuestSystem';
import { DialogueSystem } from '@game/systems/DialogueSystem';
import { IlluminationSystem, lampsBurn } from '@game/systems/IlluminationSystem';
import { DeliverySystem } from '@game/systems/DeliverySystem';
import { ShardSystem } from '@game/systems/ShardSystem';
import { JournalSystem } from '@game/systems/JournalSystem';
import { SpellSystem } from '@game/systems/SpellSystem';
import { SpellEffects } from '@game/world/spells/SpellEffects';
import type { SpellId } from '../../data/spells';
import { Activities } from '@game/world/Activities';
import type { JournalData } from '@engine/save/schema';
import { SMALL_TALK } from '../../data/activities';
import { ParticleSystem } from '@engine/vfx/ParticleSystem';
import {
  buildDistrictProps,
  buildLighthouse,
  buildRocks,
  buildVillageSet,
} from '@game/entities/districtProps';
import { buildGroundCover } from '@game/entities/groundCover';
import { Cats, catSpots } from '@game/entities/cats';
import { Wildlife, planWildlife } from '@game/world/Wildlife';
import { Storm } from '@game/world/Storm';
import { LighthouseBeam, beamInAir } from '@game/world/LighthouseBeam';
import { LanternStrings } from '@game/world/LanternStrings';
import { planGarlands } from '@game/world/garlands';
import { MOUNTAIN_TURN, opening, overTheShoulder } from '@game/world/opening';
import { loadInstancedProp, type InstancedPropOptions } from '@engine/render/instancedProp';
import { loadStylisedModel } from '@engine/render/stylise';
import { createStarfield } from '@game/world/Skydome';
import { Environment } from '@game/world/Environment';
import {
  DayClock,
  FESTIVAL_HOUR,
  isFestivalNight,
  isLanternHour,
  starlight,
  sunDirection,
  sunlight,
} from '@game/world/DayCycle';
import { Weather } from '@game/world/Weather';
import { Rain, type Shelter } from '@game/world/Rain';
import { WINDOWS, WindowGlow, windowsLit } from '@game/world/WindowGlow';
import { createWorldMaterial } from '@engine/render/WorldMaterial';
import { HorizonInstances } from '@engine/render/HorizonInstances';
import { LightPool } from '@engine/render/LightPool';
import { atmosphereUniforms } from '@engine/render/Atmosphere';
import { GrassField } from '@game/world/GrassField';
import { plantTrees, updateTrees, type TreeSpecies } from '@game/world/Trees';
import { WaterReflection } from '@game/world/WaterReflection';
import type { MinimapMarker } from '@game/world/mapMarkers';
import { buildCourier, type RenRig } from '@game/entities/CourierCharacter';
import { VILLAGER_SPECS } from '@game/entities/characterSpec';
import { Fireflies } from '@game/world/Fireflies';
import { Petals } from '@game/world/Petals';
import { planWorld, type ShrinePrecinct, type WorldLayout } from '@game/world/layout';
import { t } from '@engine/i18n/Localization';

import { CONTRACTS, DISTRICTS, NPCS, npcById, type DistrictId, type ParcelWeight } from '../../data/content';

const _forward = new THREE.Vector3();
const _charFacing = new THREE.Vector3();
const _characterUp = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _tint = new THREE.Color();
const _dialSun = new THREE.Vector3();
/** Models with a roof to keep the rain off. */
const SHELTERING = new Set(['machiya', 'noren', 'shrine', 'keeper_cottage']);
const _shelterSize = new THREE.Vector3();
const _shelterMatrix = new THREE.Matrix4();
const _shelterPos = new THREE.Vector3();
const _shelterQuat = new THREE.Quaternion();
const _shelterScale = new THREE.Vector3();
const _rainUp = new THREE.Vector3();
const _beaAt = new THREE.Vector3();
/** Where the glass of Bea's lamp is, from her feet: height, and how far in front. */
const BEA_FLAME_AT = { y: 0.66, z: 0.14 } as const;
const _beaUp = new THREE.Vector3();
const _dripUp = new THREE.Vector3();
const _dripAt = new THREE.Vector3();
const DUSK_TINT = new THREE.Color('#7f8aa8');
const LIT_TINT = new THREE.Color('#ffffff');
const _emitUp = new THREE.Vector3();
const _parcelTarget = new THREE.Vector3();
const _parcelPull = new THREE.Vector3();
/** The lantern's spring: ≈4.8 Hz, well above a running arm's swing, ζ ≈ 0.55. */
const PARCEL_STIFFNESS = 900;
const PARCEL_DAMPING = 33;
const STEAM = new THREE.Color('#7f939b');
const _emitPos = new THREE.Vector3();
const DUST_COLOUR = new THREE.Color('#b9ae94');
/** A wet step throws water, not dust. */
const SPLASH_COLOUR = new THREE.Color('#d4e2f0');
/** When the look back over the planet ends: the lanterns up, the last of the light behind the mountain. */
const NIGHTFALL_HOUR = 18.7;
/** A longer lens than hers, for the look back. */
const FLYOVER_FOV = 48;
/** Over paper white, so that a spark burns rather than being a dot of paint. */
const FIREWORK_GLOW = 2.4;
const fireworkColour = (): THREE.Color =>
  new THREE.Color().setHSL(Math.random(), 0.85, 0.6).multiplyScalar(FIREWORK_GLOW);
/** A shaped burst's shells: how far out each goes, and how brightly it burns. */
const HEART_SHELLS: ReadonlyArray<readonly [reach: number, glow: number]> = [[1, 1], [0.9, 0.55], [0.78, 0.28]];
const RING_SHELLS: ReadonlyArray<readonly [reach: number, glow: number]> = [[1, 1], [0.87, 0.5]];
/** How many fireworks answer her. */
const SALUTE = { bursts: 13 } as const;
const _salute = new THREE.Vector3();

/** A heart, as points about its middle, the farthest one unit out. */
function heartOutline(points: number): Array<readonly [x: number, y: number]> {
  return Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [x / 17, (y + 2.5) / 17] as const;
  });
}

function ringOutline(points: number): Array<readonly [x: number, y: number]> {
  return Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    // Two rings, one inside the other: a chrysanthemum, near enough.
    const reach = i % 2 === 0 ? 1 : 0.55;
    return [Math.cos(a) * reach, Math.sin(a) * reach] as const;
  });
}

/** Matches the shard mesh's emissive, so the burst reads as the shard itself. */
const SHARD_COLOUR = new THREE.Color('#f6bd60');
const _frustum = new THREE.Frustum();
const _viewProjection = new THREE.Matrix4();
const _villagerUp = new THREE.Vector3();
const _villagerTo = new THREE.Vector3();
const _villagerFwd = new THREE.Vector3();
const _villagerRight = new THREE.Vector3();

/**
 * Directions over the planet where the ground is under the sea — a Fibonacci
 * sphere, kept where the water is at least ankle-deep. Coarse on purpose: it
 * only has to say "is there water in front of the camera".
 */
function openWater(samples: number): THREE.Vector3[] {
  const wet: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < samples; i++) {
    const y = 1 - ((i + 0.5) / samples) * 2;
    const r = Math.sqrt(1 - y * y);
    const direction = new THREE.Vector3(Math.cos(golden * i) * r, y, Math.sin(golden * i) * r);
    if (PlanetTerrain.heightAt(direction) < SEA_LEVEL_RADIUS - 0.1) wet.push(direction);
  }
  return wet;
}

export interface PlanetSceneCallbacks {
  onDistrictChanged?(id: DistrictId, displayName: string): void;
}

/**
 * The playable scene: planet, districts, cast, and the full delivery loop.
 *
 * This is the composition point for gameplay — it owns the systems and wires
 * them together, but contains as little rule logic as possible itself. Adding a
 * sixth district or contract means editing `data/content.ts`, not this file.
 */
export class PlanetScene implements IScene {
  readonly id = 'planet';
  readonly assetBundles: readonly string[] = [];

  readonly world = new World();
  readonly terrain = new PlanetTerrain();
  readonly collision = new BvhWorld();
  readonly districts = new DistrictRegistry();

  player!: Entity;
  controller!: SphericalCharacterController;
  glide!: GlideComponent;
  rig!: FollowRig;

  readonly interaction: InteractionSystem;
  readonly warmth: WarmthSystem;
  readonly quests: QuestSystem;
  readonly dialogue: DialogueSystem;
  readonly shards: ShardSystem;
  readonly journal: JournalSystem;
  readonly spells: SpellSystem;
  /** The hour, and how it turns (docs/33). */
  readonly clock = new DayClock();
  /** Fair days, showers, mist before dawn (docs/34). */
  readonly weather = new Weather();
  private rain!: Rain;
  /** Roofs the rain does not fall under: every house, as a disc over its footprint. */
  private readonly shelters: Shelter[] = [];
  /** Seconds to the next drop off a roof. */
  private dripClock = 1;
  /** Where each resident's interaction point is, so a resident can move with it. */
  private readonly npcSpots = new Map<string, THREE.Vector3>();
  /** Seconds to Bea's next look at where she ought to be. */
  private beaClock = 0;
  /** Bea has been put somewhere at least once (the first time is unseen by definition). */
  private beaPlaced = false;
  /** Houses whose painted windows light at night, and the district each belongs to. */
  private readonly windowGlows: Array<{ glow: WindowGlow; district: DistrictId }> = [];
  /** The spells in the world: the thread, the meadows, the light at her feet. */
  spellEffects!: SpellEffects;
  activities!: Activities;
  readonly particles = new ParticleSystem(900);
  illumination!: IlluminationSystem;
  delivery!: DeliverySystem;

  private character: LoadedCharacter | null = null;

  /** The loaded character, for tooling and tests. */
  get playerCharacter(): LoadedCharacter | null {
    return this.character;
  }

  private paused = false;
  private playerLocked = false;

  private readonly cullables: THREE.Object3D[] = [];
  private readonly npcObjects = new Map<string, THREE.Object3D>();
  private readonly thermals: THREE.Vector3[] = [];
  private readonly cameraOccluders: THREE.Object3D[] = [];
  /** Sky, sun, air and the light they cast. */
  private environment!: Environment;
  /**
   * Static instanced props, drawn only where they crest the horizon. The sea
   * floor is the lowest ground, so it is the sphere that hides things.
   */
  private readonly horizonInstances = new HorizonInstances(SEA_LEVEL_RADIUS - 0.5);
  private horizonScanChildren = -1;
  private horizonScanClock = 0;
  /** The few point lights the street lamps share; see LightPool. */
  private lampLights!: LightPool;
  /**
   * The carried lantern's spot light. One for the whole game, always in the
   * scene and dark between deliveries: adding and removing it with each parcel
   * changed the light count, which recompiles every material.
   */
  private parcelGlow!: THREE.SpotLight;
  private grass: GrassField | null = null;
  private waterReflection: WaterReflection | null = null;
  /** Set once onEnter has handed the rig its occluders; later trunks register themselves. */
  private occludersRegistered = false;
  /**
   * Collision for everything solid that is not terrain: walls, trunks, gate
   * pillars, lantern posts. Props load asynchronously, so their colliders
   * arrive in batches and the obstacle BVH is rebuilt when a batch lands.
   */
  private readonly obstacleBatches: Float32Array[] = [];
  private obstaclesDirty = false;
  private obstacleClock = 0;
  private lighthouse: { lamp: THREE.Mesh; light: THREE.PointLight; beam: LighthouseBeam } | null = null;
  /** The festival's paper lanterns, on cords between bamboo poles (docs/43). */
  private strings: LanternStrings | null = null;
  private stars: THREE.Points | null = null;
  /** Resident rigs, for the idle sway. */
  private villagerRigs: Array<{ rig: RenRig; phase: number; body: THREE.Object3D }> = [];
  /**
   * Authored residents: whole-body idle, since an imported mesh has no bones.
   * `object` is a wrapper round the model, and only it breathes and turns:
   * the model's own scale is what fits it to its height (docs/40).
   */
  private readonly villagerBodies: Array<{
    body: THREE.Object3D;
    object: THREE.Object3D;
    phase: number;
    restYaw: number;
  }> = [];
  private villagerSway = 0;
  /** The flame in the lamp Bea carries: lit from dusk (docs/41). */
  private beaFlame: THREE.MeshToonMaterial | null = null;
  private cats: Cats | null = null;
  /** Koi, frogs and butterflies (docs/40). */
  private wildlife: Wildlife | null = null;
  /** Thunder in heavy rain (docs/41). */
  private readonly storm = new Storm();
  /** Where everything goes, decided before the ground was built. */
  private layout!: WorldLayout;
  private fireflies!: Fireflies;
  private petals!: Petals;
  private readonly firefliesColour = new THREE.Color();

  private parcelVisual: { group: THREE.Group; glow: THREE.SpotLight; core: THREE.Mesh } | null =
    null;
  /** The bone the lantern hangs from, if the character has hands. */
  private parcelHand: THREE.Object3D | null = null;
  private readonly parcelVelocity = new THREE.Vector3();
  private carriedWeight: ParcelWeight = 'light';
  /** Whatever the parcel was parented to — a hand socket, or the body. */
  private parcelParent: THREE.Object3D | null = null;
  private currentDistrict: DistrictId | null = null;
  private bobTimer = 0;
  /** Seconds left of a one-shot (a celebration) that locomotion must not cut off. */
  private oneShotTimer = 0;
  private lastDelta = 1 / 60;
  private menuMode = false;
  private menuOrbit = 0;
  /** Seconds since the run began, for the slow drift in the sky. */
  private skyClock = 0;

  constructor(
    private readonly renderer: RendererService,
    private readonly input: InputManager,
    private readonly bus: EventBus,
    private readonly music: MusicDirector | null = null,
    private readonly callbacks: PlanetSceneCallbacks = {},
  ) {
    this.interaction = new InteractionSystem(bus);
    this.warmth = new WarmthSystem(bus);
    this.quests = new QuestSystem(bus);
    this.dialogue = new DialogueSystem(bus);
    this.shards = new ShardSystem(bus);
    this.journal = new JournalSystem(bus);
    this.journal.deliveryTotal = CONTRACTS.length;
    this.spells = new SpellSystem(bus);
  }

  /** Looking through the postcard camera. */
  private photoMode = false;
  /** Set by the shutter; the next drawn frame is developed into a postcard. */
  private developing: string | null = null;
  private festivalClock = 0;
  /** Seconds until a resident lets the next sky lantern go. */
  private festivalLanternClock = 3;
  private readonly talkTurn = new Map<string, number>();

  get isPhotoMode(): boolean {
    return this.photoMode;
  }

  /** Raise or lower the postcard camera. */
  setPhotoMode(active: boolean): void {
    if (active === this.photoMode) return;
    if (active && (this.playerLocked || this.menuMode || this.paused)) return;
    this.photoMode = active;
    this.rig.setPhotoMode(active);
    this.bus.emit('photo:modeChanged', { active });
  }

  /** What a resident says when there is no parcel between you. */
  private smallTalk(npcId: string): void {
    const talk = SMALL_TALK[npcId];
    const npc = npcById(npcId);
    if (!talk || !npc || this.dialogue.isActive) return;
    const lines = this.districts.get(npc.district).lit ? talk.lit : talk.dark;
    if (lines.length === 0) return;
    const turn = this.talkTurn.get(npcId) ?? 0;
    this.talkTurn.set(npcId, turn + 1);
    this.setPlayerLocked(true);
    void this.dialogue
      .start(`${npcId}:talk`, [{ speaker: npc.displayName, text: lines[turn % lines.length]! }])
      .finally(() => this.setPlayerLocked(false));
  }

  /**
   * The festival: fireworks over the mountain every evening once every
   * district is lit, from the golden hour into the small hours. A burst
   * every second or two, a long way off and high up.
   */
  private updateFestival(dt: number): void {
    if (this.illuminationFraction < 0.999 || this.menuMode) return;
    const height = this.environment.sunHeight;
    const hour = this.clock.hour;
    if (isLanternHour(height, hour)) this.festivalLanterns(dt);
    if (!isFestivalNight(height, hour)) return;
    this.festivalClock -= dt;
    if (this.festivalClock > 0) return;
    this.festivalClock = 0.7 + Math.random() * 1.6;

    const player = this.controller.smoothedPosition;
    const up = _emitUp.copy(player).normalize();
    const toward = this.environment.landmarkDirection;
    const side = _emitPos.crossVectors(toward, up).normalize();
    const origin = player
      .clone()
      .addScaledVector(toward, 28 + Math.random() * 16)
      .addScaledVector(side, (Math.random() - 0.5) * 44)
      // Over the mountain's shoulders. They went off at twice the height, out
      // of the top of the picture for anyone not looking straight up.
      .addScaledVector(up, 6 + Math.random() * 9);
    const colour = fireworkColour();
    this.particles.emit({
      position: origin,
      count: 70,
      colour,
      speed: [3.5, 7.5],
      life: [1.1, 2.0],
      size: [0.22, 0.4],
      direction: up,
      spread: Math.PI,
      gravity: up.clone().multiplyScalar(-2.4),
      drag: 1.3,
    });
    this.bus.emit('festival:burst', { x: origin.x, y: origin.y, z: origin.z });
  }

  /**
   * The residents' own sky lanterns: every few seconds someone within sight
   * of her lets one go, so the sky over the festival fills whether she casts
   * or not, and hers join theirs.
   */
  private festivalLanterns(dt: number): void {
    this.festivalLanternClock -= dt;
    if (this.festivalLanternClock > 0) return;
    this.festivalLanternClock = 3.5 + Math.random() * 4;
    const near = [...this.npcObjects.values()].filter(
      (npc) => npc.position.distanceTo(this.player.object3D.position) < 45,
    );
    const resident = near[Math.floor(Math.random() * near.length)];
    if (!resident) return;
    _emitUp.copy(resident.position).normalize();
    this.spellEffects.releaseLantern(_emitPos.copy(resident.position).addScaledVector(_emitUp, 1.3));
  }

  async onEnter(): Promise<void> {
    this.bus.emit('scene:willEnter', { id: this.id });

    // Layout before terrain: the ground is levelled under the buildings, so
    // it has to know where they are before it is displaced.
    this.layout = planWorld();
    this.terrain.rebuild();

    this.buildEnvironment();
    this.buildLighting();
    this.buildPlayer();
    this.buildDistricts();
    this.buildCast();
    this.buildShardsAndThermals();

    this.illumination = new IlluminationSystem(this.bus, this.districts, this.music);
    this.registerDistrictLamps();

    this.delivery = new DeliverySystem(
      this.bus,
      this.quests,
      this.dialogue,
      this.warmth,
      this.illumination,
      {
        attachParcel: (id, colour, weight) => this.attachParcel(id, colour, weight),
        detachParcel: () => this.detachParcel(),
        celebrate: () => this.celebrate(),
        setPlayerLocked: (locked) => this.setPlayerLocked(locked),
      },
    );

    // Ignition throws motes up from each lamp as it catches. The last one to
    // catch runs the day on to the festival's evening, the lamps and the sky
    // together.
    this.bus.on('district:igniting', ({ district }) => {
      this.burstDistrict(district as DistrictId);
      if (this.districts.all.every((d) => d.lit)) this.beginFestivalEvening();
    });

    this.activities = new Activities({
      scene: this.world.scene,
      bus: this.bus,
      interaction: this.interaction,
      journal: this.journal,
      collision: this.collision,
      landmarks: {
        lighthouse: this.layout.lighthouse,
        seaTorii: this.layout.seaTorii?.position ?? null,
        shrine: this.layout.shrine.hall.position,
      },
      residents: this.npcObjects,
      cats: () => this.cats?.positions().map((cat) => cat.position) ?? [],
      mountain: () => this.environment.landmarkDirection,
      cullables: this.cullables,
    });
    this.bus.on('cat:petted', ({ index, friend }) => {
      if (friend) this.journal.add('cat', String(index));
    });
    this.bus.on('delivery:completed', () => {
      this.journal.setDeliveries(this.quests.completedCount);
      this.spells.setDeliveries(this.quests.completedCount);
    });
    this.buildSpells();
    this.bus.on('dialogue:started', () => this.setPhotoMode(false));

    this.rig.addOccluders(this.cameraOccluders);
    this.occludersRegistered = true;
    this.flushObstacles();

    this.quests.reevaluate();
    this.bus.emit('scene:entered', { id: this.id });
  }

  // ── lifecycle ───────────────────────────────────────────────────────────

  setPaused(paused: boolean): void {
    this.paused = paused;
    // Never during the menu: input on also locks the pointer for mouse look.
    this.input.setEnabled(!paused && !this.playerLocked && !this.menuMode);
  }

  /** Freeze the player during conversations without pausing the world. */
  setPlayerLocked(locked: boolean): void {
    this.playerLocked = locked;
    this.input.setEnabled(!locked && !this.paused && !this.menuMode);
  }

  /**
   * Re-apply saved progress.
   *
   * Runs after `onEnter`, and restores *silently*: districts snap to lit with
   * no ignition animation and no `delivery:completed` events are replayed. A
   * returning player should find the world as they left it, not sit through
   * five cutscenes.
   */
  restoreProgress(progress: {
    completedContracts: readonly string[];
    litDistricts: readonly string[];
    collectedShards: readonly string[];
    journal: JournalData;
    hour?: number | null;
  }): void {
    this.quests.restore(progress.completedContracts);
    this.illumination.restore(progress.litDistricts);
    this.shards.restore(progress.collectedShards);
    this.journal.restore(progress.journal, progress.completedContracts.length);
    this.spells.setDeliveries(progress.completedContracts.length, false);
    this.activities.refresh();
    this.refreshNpcPrompts();
    // The hour she left at; a world not yet out in opens in the morning. The
    // weather starts fair from there.
    if (typeof progress.hour === 'number') this.clock.set(progress.hour);
    this.weather.reset(this.clock.hour);
    // A finished game keeps the festival's evening if the day is held, and
    // its evenings clear.
    if (this.illuminationFraction > 0.999) {
      this.clock.setStill(FESTIVAL_HOUR, true);
      this.weather.setFestival(true);
    }
  }

  /**
   * The festival's evening. If it is still day, the hours run on to the
   * golden hour in a few seconds, the way a film shows a day going by; a held
   * day (Settings) is held there from now on.
   */
  private beginFestivalEvening(): void {
    // The sky clears for it, and the evenings after stay clear.
    this.weather.setFestival(true);
    this.weather.clearUp();
    this.clock.setStill(FESTIVAL_HOUR);
    const hour = this.clock.hour;
    if (this.clock.isTurning && hour >= 5 && hour < FESTIVAL_HOUR - 0.02) this.clock.hurryTo(FESTIVAL_HOUR);
  }

  /** Let the day turn, or hold it (Settings). `instant` at boot, so a load does not open on a time-lapse. */
  setDayCycle(turning: boolean, instant = false): void {
    this.clock.setTurning(turning, instant);
  }

  /** Weather on, or fair for good (Settings). */
  setWeather(enabled: boolean): void {
    this.weather.setEnabled(enabled);
  }

  /**
   * Wipe the world back to its opening state for a fresh run.
   *
   * Reloading the page would be simpler and is tempting, but it lands the
   * player back on the menu instead of in the run they just asked for. Each
   * system owns a reset symmetrical with its restore, so this is cheap.
   */
  resetRun(): void {
    this.clock.reset();
    this.weather.reset(this.clock.hour);
    this.quests.reset();
    this.illumination.reset();
    this.shards.reset();
    this.journal.reset();
    this.spells.reset();
    this.spellEffects.reset();
    this.activities.reset();
    this.setPhotoMode(false);
    this.salute = null;
    this.endFlyover();
    this.talkTurn.clear();
    this.warmth.clear();
    this.detachParcel();
    this.particles.clear();
    this.refreshNpcPrompts();

    const spawn = opening();
    this.controller.teleport(spawn.position, spawn.forward);
    this.rig.reset(spawn.position, spawn.view);
    this.composeSky(spawn);
  }

  /**
   * Stand the mountain a little to the right of the opening view, so the
   * first frame of a run has the postmaster, his office and Fuji in it.
   */
  private composeSky(spawn: { position: THREE.Vector3; forward: THREE.Vector3 }): void {
    const up = spawn.position.clone().normalize();
    this.environment.resetFrame(spawn.position, spawn.forward.clone().applyAxisAngle(up, MOUNTAIN_TURN));
  }

  /**
   * Menu mode: the player is frozen and the camera drifts slowly around the
   * planet, so the main menu has a live backdrop rather than a still image.
   * The world is already loaded, so this costs nothing but a camera path.
   */
  setMenuMode(active: boolean): void {
    this.menuMode = active;
    this.input.setEnabled(!active && !this.paused && !this.playerLocked);

    // The shadow frustum is sized tightly around the player for gameplay. From
    // the menu's orbital camera that box is visible as a hard rectangular seam
    // across the planet, so shadows come off entirely while in orbit.
    if (this.environment) {
      this.environment.sun.castShadow = !active && this.renderer.renderer.shadowMap.enabled;
    }
    if (!active) {
      this.player.object3D.getWorldDirection(_forward);
      this.rig.reset(
        this.controller.smoothedPosition,
        overTheShoulder(this.controller.smoothedPosition, _forward),
      );
    }
  }

  /** How far into dawn the sky is, for tooling and tests. */
  get skydomeDawn(): number {
    return this.environment?.dawn ?? 0;
  }

  /**
   * The hour and how high the sun is, for the clock on the HUD. From the
   * clock itself, not the sky, which is drawn a step later in the frame: after
   * a jump in the hour the dial would paint the old sky.
   */
  /** What the day is like for the creatures: whether the sun is up, the dark, the rain. */
  private get wildlifeConditions(): { sunHeight: number; night: number; rain: number } {
    return { sunHeight: this.environment.sunHeight, night: this.environment.night, rain: this.weather.state.rain };
  }

  get dayReading(): { hour: number; sunHeight: number; cloud: number; rain: number } {
    const hour = this.clock.hour;
    const { cloud, rain } = this.weather.state;
    return { hour, sunHeight: sunDirection(hour, _dialSun).y, cloud, rain };
  }

  get isMenuMode(): boolean {
    return this.menuMode;
  }

  /** Which district the player is standing in right now. */
  get currentDistrictId(): DistrictId {
    return this.districts.at(this.player.object3D.position).def.id;
  }

  /**
   * Swap in a character model.
   *
   * `modelHeight` scales it to the gameplay height. An authored model is
   * whatever height its author made it — a VRoid export is typically well over
   * 1.6 m — and the collision capsule, camera arm and interaction radii are all
   * tuned against a fixed figure, so the model is fitted to the game rather
   * than the game re-tuned around the model.
   */
  setCharacter(character: LoadedCharacter, modelHeight?: number): void {
    this.character?.dispose();
    this.character = character;
    for (const child of [...this.player.object3D.children]) {
      if (child !== this.parcelVisual?.group) this.player.object3D.remove(child);
    }

    if (modelHeight && modelHeight > 0.1) {
      const scale = PLAYER_HEIGHT / modelHeight;
      // Only rescale when it actually matters. VRM springbone physics is
      // simulated in world space and misbehaves under a scaled ancestor — the
      // hair fans out into spikes — and a model within ~12% of the target is
      // close enough that correcting it costs far more than it buys.
      if (Math.abs(1 - scale) > 0.12) character.object3D.scale.setScalar(scale);
    }

    this.player.object3D.add(character.object3D);
    character.play('idle');
  }

  fixedUpdate(dt: number): void {
    if (this.paused || this.menuMode) return;
    this.world.fixedUpdate(dt);
    this.warmth.tick(dt);

    if (!this.playerLocked) {
      this.player.object3D.getWorldDirection(_forward);
      this.interaction.update(this.player.object3D.position, _forward);

      if (this.input.wasPressed('camera')) this.setPhotoMode(!this.photoMode);
      if (this.input.wasPressed('journal')) this.bus.emit('ui:requestJournal');
      if (this.input.wasPressed('pause')) this.bus.emit('ui:requestPause');
      for (const [index, action] of (['spell1', 'spell2', 'spell3', 'spell4', 'spell5'] as const).entries()) {
        if (!this.input.wasPressed(action)) continue;
        this.input.consume(action);
        const id = SpellEffects.slot(index);
        if (id) this.castSpell(id);
      }

      if (this.input.wasPressed('interact')) {
        this.input.consume('interact');
        if (this.photoMode) this.pressShutter();
        else this.interaction.activate();
      }
    }
  }

  /**
   * Cast a spell, if she can. Ignored while the game is not hers to play —
   * on the menu, paused, or mid-conversation.
   */
  castSpell(id: SpellId): void {
    if (this.paused || this.menuMode || this.playerLocked) return;
    this.spellEffects.cast(id);
  }

  /** Where the thread goes: whoever is waiting, else the nearest lost shard. */
  private threadTarget(out: THREE.Vector3): THREE.Vector3 | null {
    const objective = this.objectiveTarget;
    if (objective) {
      out.copy(objective.position);
      // A person's chest; a course lantern's flame.
      return out.addScaledVector(_emitUp.copy(out).normalize(), objective.kind === 'course' ? 0.6 : 1.25);
    }
    const from = this.player.object3D.position;
    let best = Infinity;
    for (const shard of this.shards.uncollectedPositions()) {
      const distance = shard.distanceToSquared(from);
      if (distance < best) {
        best = distance;
        out.copy(shard);
      }
    }
    return best < Infinity ? out : null;
  }

  private buildSpells(): void {
    this.spellEffects = new SpellEffects({
      scene: this.world.scene,
      bus: this.bus,
      collision: this.collision,
      particles: this.particles,
      spells: this.spells,
      hand: (out) => {
        if (this.parcelVisual) return this.parcelVisual.group.getWorldPosition(out);
        const hand = this.character?.getSocket('hand_R');
        if (hand) return hand.getWorldPosition(out);
        const feet = this.controller.smoothedPosition;
        return out.copy(feet).addScaledVector(_emitUp.copy(feet).normalize(), 1.05);
      },
      feet: () => this.controller.smoothedPosition,
      grounded: () => this.controller.grounded,
      threadTarget: (out) => this.threadTarget(out),
      carryingHeavy: () => this.carriedWeight === 'heavy',
      busy: () => this.photoMode || this.dialogue.isActive,
      gesture: () => {
        if (this.controller.state === 'idle' && !this.glide.isGliding && !this.parcelVisual) {
          this.playOneShot('handoff', 1.1);
        }
      },
      camera: () => this.renderer.camera,
      hiddenFinds: () => [...this.shards.uncollectedPositions(), ...this.activities.hiddenFinds()],
      mountain: () => this.environment.landmarkDirection,
    });
    this.bus.on('ui:requestCast', ({ id }) => this.castSpell(id as SpellId));
  }

  /** Take the picture the viewfinder is showing. */
  pressShutter(): void {
    if (!this.photoMode) return;
    const card = this.activities.shoot(this.renderer.camera);
    if (card) this.developing = card.id;
  }

  update(dt: number): void {
    if (this.paused) return;
    this.lastDelta = dt;
    this.world.update(dt);
    this.illumination.setBurning(
      this.menuMode ? 1 : lampsBurn(this.environment.sunHeight, this.weather.state),
    );
    this.illumination.update(dt);
    this.updateStrings(dt);
    this.lampLights.update(this.player.object3D.position);
    this.shards.update(dt, this.player.object3D.position);
    this.syncCharacterAnimation(dt);
    this.activities.update(dt, this.controller.smoothedPosition);
    if (!this.menuMode) {
      this.clock.update(dt);
      this.weather.update(this.clock.hour);
      this.spells.tick(dt);
      this.spellEffects.update(dt);
    }
    this.updateFestival(dt);
    this.updateSalute(dt);
    if (this.character) {
      // She is behind the lens, not in front of it.
      this.character.object3D.visible = this.rig.photoAmount < 0.5;
    }
    this.updateCharacterTint();
    this.updateVillagers(dt);
    this.terrain.update(dt);
    updateTrees(dt);
    this.obstacleClock += dt;
    if (this.obstaclesDirty && this.obstacleClock > 0.5) this.flushObstacles();
    this.grass?.update(dt, this.controller.smoothedPosition, this.renderer.camera);
    this.cats?.update(dt, this.player.object3D.position, this.renderer.camera.position);
    this.wildlife?.update(dt, this.player.object3D.position, this.renderer.camera.position, this.wildlifeConditions);
    this.updateFireflies(dt);
    this.updatePetals(dt);
    this.updateParcelVisual(dt);
    this.updateLighthouse(dt);
    this.updateWindows();
    this.updateBea(dt);
    this.updateSteam(dt);
    this.updateSky();
    this.particles.update(dt, this.renderer.camera);
    this.trackDistrict();
  }

  interpolate(alpha: number): void {
    if (this.paused) return;
    this.controller.interpolate(alpha);
  }

  lateUpdate(dt: number): void {
    if (this.paused) return;
    this.world.lateUpdate(dt);

    if (this.menuMode) {
      this.updateMenuCamera(dt);
    } else if (this.flyover) {
      this.flyover.view.update(dt, this.renderer.camera);
    } else {
      this.rig.update(dt, this.controller.smoothedPosition, this.controller.planarSpeed);
    }
    // After the camera has moved: the sky is centred on it.
    this.environment.update(
      {
        anchor: this.controller.smoothedPosition,
        camera: this.renderer.camera,
        illumination: this.illuminationFraction,
        aloft: this.flyover?.view.height ?? 0,
        elapsed: this.skyClock,
        menu: this.menuMode,
        hour: this.clock.hour,
        weather: this.weather.state,
      },
      dt,
    );
    this.updateRain(dt);
    this.updateStorm(dt);
    this.updateDrips(dt);
    // The ground follows the rain, a little behind it, and its puddles show the sky.
    const wet = this.terrain.wetUniforms;
    wet.uTerrainWet.value = this.menuMode ? 0 : this.weather.state.wet;
    wet.uPuddleSky.value.copy(this.environment.hazeColour).multiplyScalar(0.75);
    // Night is painted by the grade pass, or, on a tier without one, by
    // every material's fog chunk.
    const night = this.menuMode ? 0 : this.environment.night;
    const graded = this.renderer.postFX.isEnabled;
    // Once the sun is down the lamps are what lights the grass.
    const lamplit = this.menuMode ? 0 : lampsBurn(this.environment.sunHeight, this.weather.state) * (1 - sunlight(this.environment.sunHeight));
    this.renderer.postFX.setNight(graded ? night : 0, graded ? lamplit : 0);
    this.renderer.postFX.setOvercast(this.menuMode ? 0 : this.weather.state.cloud);
    atmosphereUniforms.atmoNight.value = graded ? 0 : night;
    atmosphereUniforms.atmoLamps.value = graded ? 0 : lamplit;
    this.cullBelowHorizon();
    this.cullInstancesBelowHorizon(dt);
    if (this.flyover?.view.done) this.endFlyover();
    if (this.photoMode) this.activities.frame(this.renderer.camera);
    if (this.character) {
      this.player.object3D.getWorldDirection(_charFacing);
      this.character.lateUpdate(this.renderer.camera, _charFacing);
    }
  }

  render(): void {
    // The mirror first: the water samples it in the main pass.
    if (!this.menuMode && !this.renderer.isContextLost) {
      this.waterReflection?.render(
        this.world.scene,
        this.renderer.camera,
        this.terrain.water,
        this.lastDelta,
      );
    }
    this.renderer.render(this.world.scene, this.lastDelta);

    // Develop the postcard from the frame that was just drawn: the drawing
    // buffer is only guaranteed to hold it until this task ends.
    if (this.developing) {
      const id = this.developing;
      this.developing = null;
      const image = this.renderer.snapshot(320, 200);
      if (image) this.bus.emit('photo:developed', { id, image });
    }
  }

  dispose(): void {
    this.environment.dispose();
    this.grass?.dispose();
    this.waterReflection?.dispose();
    this.fireflies.dispose();
    this.strings?.dispose();
    this.lighthouse?.beam.dispose();
    this.rain.dispose();
    this.particles.dispose();
    this.spellEffects.dispose();
    this.character?.dispose();
    this.interaction.clear();
    this.shards.clear();
    this.warmth.clear();
    this.collision.dispose();
    this.terrain.dispose();
    this.world.dispose();
  }

  // ── queries used by the HUD ─────────────────────────────────────────────

  /** Where the compass should point: the giver, then the recipient. */
  get objectiveTarget(): {
    position: THREE.Vector3;
    hint: string;
    title: string;
    kind: 'course' | 'deliver' | 'collect' | 'letter';
  } | null {
    const lantern = this.activities?.courseTarget;
    if (lantern) return { position: lantern, hint: '', title: '', kind: 'course' };
    const active = this.quests.active;
    if (active) {
      const object = this.npcObjects.get(active.def.recipient);
      if (object) return { position: object.position, hint: active.def.hint, title: active.def.title, kind: 'deliver' };
    }
    const next = this.quests.nextAvailable;
    if (next) {
      const object = this.npcObjects.get(next.def.giver);
      if (object) return { position: object.position, hint: '', title: '', kind: 'collect' };
    }
    const bea = this.letterDue ? this.npcObjects.get('bea') : undefined;
    if (bea) return { position: bea.position, hint: '', title: '', kind: 'letter' };
    return null;
  }

  /**
   * Everything worth showing on the minimap.
   *
   * Rebuilt on demand rather than cached: it is a handful of entries, the scene
   * is the only thing that knows what exists, and a cache would be one more
   * thing to invalidate when a shard is collected or a contract advances.
   */
  get minimapMarkers(): MinimapMarker[] {
    const markers: MinimapMarker[] = [];

    const objective = this.objectiveTarget;
    if (objective) markers.push({ position: objective.position, kind: 'objective' });

    for (const [id, object] of this.npcObjects) {
      // The objective already has its own, brighter marker.
      if (objective && object.position.equals(objective.position)) continue;
      markers.push({ position: object.position, kind: 'npc', label: id });
    }

    // Shards and keepsakes are on the dial only once she has earned the
    // compass that finds them; until then they are for eyes, not instruments.
    const compass = this.journal.owns('compass');
    if (compass) {
      for (const shard of this.shards.uncollectedPositions()) {
        markers.push({ position: shard, kind: 'shard' });
      }
    }
    markers.push(...this.activities.markers(compass));

    return markers;
  }

  /** 0–1 across the whole planet, for the minimap rim and the sky. */
  get illuminationFraction(): number {
    const total = this.districts.all.reduce((sum, d) => sum + d.light, 0);
    return total / Math.max(1, this.districts.all.length);
  }

  get cameraForward(): THREE.Vector3 {
    return this.renderer.camera.getWorldDirection(_camForward);
  }

  // ── construction ────────────────────────────────────────────────────────

  private buildEnvironment(): void {
    const scene = this.world.scene;
    // No flat clear colour and no flat fog: the sky's gradient follows the
    // player's local up, and the air thickens toward sea level, neither of
    // which a fixed background or depth fog can do on a planet you can walk
    // right around. See Environment and engine/render/Atmosphere.
    const shadows = this.renderer.renderer.shadowMap.enabled;
    this.environment = new Environment(
      scene,
      this.renderer.renderer,
      shadows,
      this.renderer.tier === 'high' ? 2048 : 1024,
    );

    this.fireflies = new Fireflies();
    scene.add(this.fireflies.mesh);

    this.rain = new Rain(this.renderer.tier);
    scene.add(this.rain.mesh);
    this.weather.reset(this.clock.hour);

    this.petals = new Petals();
    scene.add(this.petals.mesh);

    scene.add(this.terrain.mesh);
    scene.add(this.terrain.water);
    this.collision.build(this.terrain.mesh);

    // After the terrain is painted: the field grows where the paint says
    // grass, and nowhere else. Thinner on weaker tiers — it is the single
    // largest thing in the frame by triangle count.
    const density = { low: 1.8, medium: 4.2, high: 6.5 }[this.renderer.tier];
    this.grass = new GrassField(this.terrain.mesh.geometry, WORLD_SEED + 5, density);
    scene.add(this.grass.group);

    this.waterReflection = new WaterReflection(
      this.renderer.renderer,
      this.terrain.waterUniforms,
      SEA_LEVEL_RADIUS,
      this.renderer.tier,
    );
    this.waterReflection.setWetPoints(openWater(3000));
    this.addStars(scene);
    scene.add(this.particles.mesh);

  }

  private buildLighting(): void {
    const scene = this.world.scene;

    // No lights of the player's own. There were two — a cool fill and a warm
    // rim that rode with the camera — from when the planet opened in the
    // dark. Under a daylight sky they did nothing she needed, and every lit
    // fragment on screen paid for both.
    // Street lamps borrow from a fixed set of lights, so walking past them
    // never changes how many lights the scene has (LightPool).
    this.lampLights = new LightPool({ low: 2, medium: 3, high: 5 }[this.renderer.tier]);
    for (const light of this.lampLights.lights) scene.add(light);
  }

  private buildPlayer(): void {
    const { position: spawn, forward, view } = opening();

    this.player = new Entity('player', new THREE.Group());
    this.player.object3D.add(createPlaceholderCharacter());
    // Dark until there is a lantern to hang it from (see attachParcel).
    this.parcelGlow = new THREE.SpotLight(0xffffff, 0, 7, Math.PI * 0.2, 0.7, 2);
    this.parcelGlow.name = 'parcel-glow';
    this.player.object3D.add(this.parcelGlow, this.parcelGlow.target);
    this.player.tags.add('player');
    this.player.object3D.position.copy(spawn);

    this.controller = this.player.addComponent(
      new SphericalCharacterController({
        world: this.collision,
        input: this.input,
        bus: this.bus,
        camera: this.renderer.camera,
        // The rig is created just below; the closure defers the lookup so the
        // controller always reads the current, stable tangent heading.
        heading: (out) => (this.rig ? this.rig.getHeading(out) : out.set(0, 0, 1)),
        // The second reward of the journal: sandals that carry her faster.
        speedScale: () => (this.journal.owns('geta') ? 1.12 : 1),
        // Featherstep, while it holds. Built later; until then she is her own weight.
        lightness: () => this.spellEffects?.lightness() ?? null,
      }),
    );

    this.glide = this.player.addComponent(
      new GlideComponent({
        controller: this.controller,
        input: this.input,
        bus: this.bus,
        world: this.collision,
        thermals: this.thermals,
        // Heavy parcels ground you — the contract data says which are heavy.
        canGlide: () => this.carriedWeight !== 'heavy',
      }),
    );

    this.world.add(this.player);
    this.controller.teleport(spawn, forward);

    this.rig = new FollowRig(this.renderer.camera, this.input, this.collision, (deg) =>
      this.renderer.setBaseFov(deg),
    );
    this.rig.reset(spawn, view);
    this.composeSky({ position: spawn, forward });

    this.bus.emit('player:spawned', { entityId: this.player.id });
  }

  private buildDistricts(): void {
    for (const def of DISTRICTS) {
      const plan = this.layout.districts.get(def.id)!;
      const positions = plan.lamps;

      const lights: THREE.PointLight[] = [];
      const bulbs: THREE.Mesh[] = [];
      const delays: number[] = [];

      positions.forEach((position, index) => {
        const { group, light, bulb } = createLamp();
        group.position.copy(position);
        group.quaternion.copy(surfaceQuaternion(position));
        this.world.scene.add(group);
        this.cullables.push(group);
        this.addObstacle(group);
        this.lampLights.addSource(light);

        lights.push(light);
        bulbs.push(bulb);
        // Stagger so lamps catch one after another rather than in unison.
        delays.push(Math.min(0.6, index * 0.04));
      });

      this.lampGroups.set(def.id, { district: def.id, lights, bulbs, delays });

      // District silhouettes — the landmarks the player navigates by, since the
      // horizon is only 13.5 m away and there is no map screen. Where they go
      // was decided in the layout, with the ground levelled under them.
      const propSpots = plan.props;

      // Authored Japanese architecture, where the district has buildings.
      //
      // The Landing and Bramblewood were rows of boxes with cone roofs. Four
      // types rather than one, and split from a single scatter so the mix is
      // deterministic and the separation already computed above still holds —
      // a village reads as a village because the buildings *differ*, not
      // because there are many of them.
      //
      // The Coil and Tidebreak keep their procedural pipes and boardwalks:
      // those are the silhouettes that tell you which district you are in, and
      // replacing them with houses would flatten five places into one.
      // No minka: the generator fused a dead tree into its side and hung an
      // annex off it, and from the crest of a hill it read as a house
      // floating with a tree growing through it (docs/27).
      const HOUSES: Array<[string, number]> = [
        ['machiya', 4.2],
        ['noren', 3.4],
        ['shrine', 3.8],
      ];

      // Bramblewood is a wood, so it gets trees rather than a second village.
      //
      // Three species, not one: a stand of identical trees reads as wallpaper,
      // and the whole reason the old green spheres failed was that every one of
      // them was the same sphere. Sakura carries the season, bamboo carries the
      // verticals, and the maple breaks the pink up with something warm.
      const TREES: Array<[string, number]> = [
        ['sakura', 5.5],
        ['bamboo', 4.5],
        ['momiji', 4.5],
      ];

      const IMPORTS = def.id === 'bramblewood' ? TREES : HOUSES;

      if (def.id === 'landing' || def.id === 'bramblewood') {
        IMPORTS.forEach(([name, height], slot) => {
          const spots = propSpots.filter((_, i) => i % IMPORTS.length === slot);
          const seed = def.id.length * 1300 + slot * 97;
          if (name === 'sakura' || name === 'momiji') this.addTrees(name, spots, height, seed);
          else void this.addImportedProp(name, spots, height, seed, {}, def.id);
        });
      } else if (def.id === 'spire') {
        // The Spire (docs/37): weathered sea stacks and boulders round the
        // lighthouse, bedded into the slope, and the keeper's cottage beside
        // the path up to the tower (docs/38). Low enough, all of it, that the
        // tower still rules the headland.
        // Tall stacks on the headland only, near the tower; out where the
        // Spire's ground runs into its neighbours', low boulders.
        const tower = this.layout.lighthouse;
        const headland = propSpots.filter((p) => p.distanceTo(tower) < 22);
        const stacks = headland.filter((_, i) => i % 2 === 0);
        const boulders = [...headland.filter((_, i) => i % 2 === 1), ...propSpots.filter((p) => p.distanceTo(tower) >= 22)];
        void this.addImportedProp('sea_stack', stacks, 4.2, 3301, { scaleJitter: 0.25, sink: 0.25 });
        void this.addImportedProp('rock_cluster', boulders, 1.6, 3307, { scaleJitter: 0.3, sink: 0.15 });
        const keeper = this.layout.keeper;
        void this.addImportedProp(
          'keeper_cottage',
          [keeper.position],
          3.6,
          3313,
          { yaws: [keeper.yaw], scaleJitter: 0 },
          'spire',
        );
        // Stone lanterns where the path to the tower begins and either side
        // of the tower's door (docs/38); the district's own lamps line it.
        void this.addImportedProp('ishidoro', this.layout.approach.lanterns, 1.5, 3319, { scaleJitter: 0 });
      } else {
        for (const mesh of buildDistrictProps(def.id, propSpots, def.id.length * 331)) {
          this.world.scene.add(mesh);
          if (def.id !== 'tidebreak') this.addObstacle(mesh);
          // Scenery has to block the camera, or it parks inside a rock.
          this.cameraOccluders.push(mesh);
        }
      }

      // Village fittings, in every district including the Spire.
      //
      // The landmark props say *which* district you are in; they do not make it
      // feel lived in. A gate to walk under, a lantern someone lit and a stall
      // someone runs do — and scattering them wider than the landmarks fills
      // the ground between districts, which was the emptiest part of the world.
      const villageSpots = plan.village;
      // Authored gates and lanterns, with the procedural stalls still carrying
      // the rest.
      //
      // Split three ways from one scatter so the mix stays deterministic and
      // nothing lands on top of anything else. The imports are loaded without
      // awaiting for the same reason the cats are: decoration must never hold
      // up the first frame.
      // **Exactly one torii per district.**
      //
      // There were three, which across five districts is fifteen gates on a
      // planet you can walk around in four minutes — and a torii is a
      // *threshold*. Fifteen of them is a fence, and a fence means nothing.
      // One, standing at the edge of the settlement, is an entrance.
      const forLantern = villageSpots.filter((_, i) => i % 3 !== 0);
      const forStall = villageSpots.filter((_, i) => i % 3 === 0);

      for (const mesh of buildVillageSet(forStall, def.id.length * 449)) {
        this.world.scene.add(mesh);
        this.addObstacle(mesh);
        this.cameraOccluders.push(mesh);
      }

      void this.addImportedProp('ishidoro', forLantern, 1.5, def.id.length * 331);
      if (def.id === 'bramblewood') void this.buildShrinePrecinct(this.layout.shrine);

      // Ground cover: flowers, grass, mushrooms, pebbles. The world had trees
      // and lamps and bare ground between them, which reads as empty however
      // good the sky is. Dense on purpose — it is instanced, unshadowed, and
      // costs nothing per frame.
      // A district covers roughly 4,000 m² of surface, so a couple of hundred
      // plants is one every twenty metres — invisible. This is the density that
      // actually reads as ground cover when you are standing in it.
      for (const mesh of buildGroundCover(def.id, plan.cover, def.id.length * 787)) {
        this.world.scene.add(mesh);
      }
    }

    this.buildWilderness();

    // Cats, at the edges of every settlement.
    //
    // The one thing on screen with an apparent will of its own. A world can
    // have buildings, lamps, grass and a sky and still feel abandoned, because
    // none of those things *do* anything.
    this.cats = new Cats(
      catSpots(
        DISTRICTS.map((d) => ({ centre: surfacePoint(d.centre, 0), radius: d.radius })),
        3,
      ),
    );
    this.world.scene.add(this.cats.group);
    // Loading is async and this build is not, so it is deliberately not
    // awaited: the world is complete without cats, and a decorative asset must
    // never hold up the first frame. They fade in when they arrive.
    //
    // No horizon culling on the group — it is one InstancedMesh now, and the
    // instances span the planet, so culling the whole thing by its origin would
    // blink every cat out at once.
    void this.cats.load(import.meta.env.BASE_URL);
    this.registerCats();

    // Koi in the shallows, frogs on their banks, butterflies over the
    // districts' open ground (docs/40). Like the cats, never waited for.
    this.wildlife = new Wildlife(planWildlife(this.layout), this.bus);
    // Butterflies settle on the flowers of the meadows she sows (docs/42).
    this.wildlife.setFlowers((near, radius) => this.spellEffects?.meadow.flowerTops(near, radius) ?? []);
    this.world.scene.add(this.wildlife.group);
    void this.wildlife.load(import.meta.env.BASE_URL);
    // A meadow sown in sunshine draws butterflies to it.
    this.bus.on('spell:cast', ({ id }) => {
      if (id === 'meadow') this.wildlife?.attract(this.player.object3D.position, this.wildlifeConditions);
    });
    void this.loadVillagerModels();

    // The Spire's lighthouse: tall enough to crest the horizon from outside its
    // own district, which is what makes the final delivery navigable. Its door
    // turned to the path up to it (docs/38).
    const spirePoint = this.layout.lighthouse;
    const { group, lamp, light } = buildLighthouse();
    group.position.copy(spirePoint);
    group.quaternion.copy(surfaceQuaternion(spirePoint, this.layout.approach.doorYaw));
    this.world.scene.add(group);
    const beam = new LighthouseBeam();
    beam.group.position.copy(lamp.position);
    group.add(beam.group);
    this.lighthouse = { lamp, light, beam };

    // Authored tower over the procedural one.
    //
    // The *lamp* stays procedural and keeps driving the light, because that is
    // the thing the illumination system talks to and the thing the whole last
    // delivery is about. Only the tower under it is replaced — swap the lamp
    // too and the landmark stops responding to the game.
    //
    // So the procedural shaft is hidden rather than removed: the lamp and its
    // point light are its children, and taking the group out would take them
    // with it.
    void this.replaceLighthouseTower(group, spirePoint);

    // Tidebreak's landmark: a torii in the shallows, facing the shore. The
    // one thing on the planet that stands in the water, which is what makes
    // the sea a place rather than an edge.
    const sea = this.layout.seaTorii;
    if (sea) {
      void this.addImportedProp('torii', [sea.position], 8.5, 13001, {
        yaws: [sea.yaw],
        scaleJitter: 0,
      });
    }

    // The festival's own lanterns, dark until the light is brought. It runs
    // along the strings from whoever took the parcel.
    const broughtTo = (id: string): THREE.Vector3 => surfacePoint(npcById(id)!.at, 1);
    const plan = planGarlands(this.layout);
    this.strings = new LanternStrings(
      plan,
      new Map<DistrictId, THREE.Vector3>([
        ['landing', broughtTo('mara')],
        ['bramblewood', broughtTo('wren')],
        ['coil', broughtTo('finn')],
        ['tidebreak', broughtTo('sol')],
        ['spire', this.layout.approach.beaTower.position],
      ]),
    );
    this.world.scene.add(this.strings.group);
    this.addObstacle(this.strings.poles);
    // What they light, they light as one more lamp of the district's, lent
    // from the same pool: a light of its own would change how many there are.
    for (const { district, position } of plan.pools) {
      const lamps = this.lampGroups.get(district);
      if (!lamps) continue;
      // Forty lanterns, not one: high up, wide and even, with no hot spot.
      const light = new THREE.PointLight(0xffffff, 0, 20, 0.9);
      light.userData.candela = 11;
      light.position.copy(position);
      this.lampLights.addSource(light);
      lamps.lights.push(light);
      lamps.delays.push(0.2);
    }
  }

  private steamClock = 0;

  /**
   * Steam off the Coil's springs.
   *
   * Continuous, so it is metered: one puff per vent every seventh of a second,
   * and only for vents within earshot of the player. Additive particles are
   * as bright as they are opaque, so the colour is a dim blue-grey — a white
   * puff would bloom into a lamp.
   */
  private updateSteam(dt: number): void {
    const vents = this.layout.vents;
    if (vents.length === 0) return;
    this.steamClock += dt;
    if (this.steamClock < 0.14) return;
    this.steamClock = 0;

    const player = this.controller.smoothedPosition;
    for (const vent of vents) {
      if (vent.distanceToSquared(player) > 32 * 32) continue;
      _emitUp.copy(vent).normalize();
      this.particles.emit({
        position: vent,
        count: 1,
        colour: STEAM,
        speed: [0.45, 0.85],
        life: [1.9, 2.9],
        size: [0.28, 0.5],
        direction: _emitUp,
        spread: 0.3,
        // Buoyant: steam speeds up as it rises rather than falling back.
        gravity: _emitUp.clone().multiplyScalar(0.3),
        drag: 0.5,
      });
    }
  }

  private readonly lampGroups = new Map<
    DistrictId,
    { district: DistrictId; lights: THREE.PointLight[]; bulbs: THREE.Mesh[]; delays: number[] }
  >();

  private registerDistrictLamps(): void {
    for (const lamps of this.lampGroups.values()) this.illumination.registerLamps(lamps);
  }

  private buildCast(): void {
    for (const npc of NPCS) {
      const position = surfacePoint(npc.at, 0.05);

      // Residents are built from the same rig as the player. They were capsules
      // with a cone for a nose, which made "the people" the least convincing
      // thing in a game entirely about visiting people.
      const spec = VILLAGER_SPECS[npc.id];
      const body = new THREE.Group();
      body.name = 'villager';
      if (spec) {
        const rig = buildCourier(spec);
        rig.root.position.y = 0;
        body.add(rig.root);
        // A slow idle sway, seeded per person so they are not synchronised.
        //
        // Kept as the fallback that shows until the authored model arrives, and
        // for good after that if it never does. A resident who is briefly a
        // simple rig is a resident; a resident who is briefly nothing is a bug
        // report about missing NPCs.
        this.villagerRigs.push({ rig, phase: Math.random() * Math.PI * 2, body });
      } else {
        body.add(createVillager(npc.colour));
      }

      body.position.copy(position);
      body.quaternion.copy(surfaceQuaternion(position, Math.PI));

      const ring = createInteractionRing();
      body.add(ring);

      this.world.scene.add(body);
      this.cullables.push(body);
      this.npcObjects.set(npc.id, body);

      this.npcSpots.set(npc.id, position);
      this.interaction.register({
        id: `npc_${npc.id}`,
        position,
        radius: 2.4,
        prompt: t('prompt.talk'),
        enabled: true,
        onInteract: () => {
          if (this.delivery.roleFor(npc.id)) void this.delivery.interactWith(npc.id);
          else if (npc.id === 'bea' && this.letterDue) this.bus.emit('letter:asked');
          else this.smallTalk(npc.id);
        },
      });
    }

    // Only NPCs with something to say show a prompt, refreshed as the quest
    // graph advances.
    const refresh = () => this.refreshNpcPrompts();
    this.bus.on('contract:accepted', refresh);
    this.bus.on('delivery:completed', refresh);
    this.bus.on('contract:available', refresh);
    this.refreshNpcPrompts();

    this.bus.on('player:footstep', ({ position, surface }) => {
      _emitPos.set(position.x, position.y, position.z);
      _emitUp.copy(_emitPos).normalize();
      if (this.weather.state.wet > 0.3 && surface !== 'wood' && surface !== 'metal') {
        // Wet ground: a little water flicked up, falling back.
        this.particles.emit({
          position: _emitPos,
          count: 4,
          colour: SPLASH_COLOUR,
          speed: [0.7, 1.6],
          life: [0.2, 0.38],
          size: [0.03, 0.06],
          direction: _emitUp,
          spread: 0.8,
          gravity: _emitUp.clone().multiplyScalar(-6),
          drag: 1.2,
        });
        return;
      }
      this.particles.emit({
        position: _emitPos,
        count: 2,
        colour: DUST_COLOUR,
        speed: [0.3, 0.9],
        life: [0.25, 0.5],
        size: [0.05, 0.1],
        direction: _emitUp,
        spread: 0.9,
        drag: 2.2,
      });
    });

    // A shard vanishing on its own is a state change with no moment attached.
    // The burst is what makes the pickup land as an event.
    this.bus.on('shard:collected', ({ position }) => {
      _emitPos.set(position.x, position.y, position.z);
      _emitUp.copy(_emitPos).normalize();
      this.particles.emit({
        position: _emitPos,
        count: 18,
        colour: SHARD_COLOUR,
        speed: [1.2, 3.0],
        life: [0.5, 1.1],
        size: [0.06, 0.13],
        direction: _emitUp,
        spread: 1.0,
        gravity: _emitUp.clone().multiplyScalar(-2.2),
        drag: 1.4,
      });
    });

    this.bus.on('player:landed', ({ impactSpeed }) => {
      if (impactSpeed < 4) return;
      const position = this.player.object3D.position.clone();
      _emitUp.copy(position).normalize();
      this.particles.emit({
        position,
        count: Math.min(16, Math.round(impactSpeed)),
        colour: DUST_COLOUR,
        speed: [0.8, 2.2],
        life: [0.3, 0.7],
        size: [0.06, 0.13],
        direction: _emitUp,
        spread: 1,
        drag: 2.6,
      });
    });
  }

  private refreshNpcPrompts(): void {
    for (const npc of NPCS) {
      const role = this.delivery?.roleFor(npc.id) ?? null;
      const object = this.npcObjects.get(npc.id);
      const ring = object?.children.find((c) => c.type === 'Mesh' && c !== object.children[0]);

      // Everyone can be talked to; the ring marks who has business with her.
      this.interaction.setEnabled(`npc_${npc.id}`, role !== null || SMALL_TALK[npc.id] !== undefined);
      if (ring) ring.visible = role !== null || (npc.id === 'bea' && this.letterDue);
    }
  }

  private buildShardsAndThermals(): void {
    let index = 0;
    for (const def of DISTRICTS) {
      const centre = this.districts.centreOf(def.id);

      for (const position of scatterAround(centre, 5, def.radius * 0.8, 5501 + index)) {
        const shard = createShard();
        // Lift them so some need a glide or a climb to reach.
        shard.position.copy(position).addScaledVector(position.clone().normalize(), 0.9);
        this.world.scene.add(shard);
        this.cullables.push(shard);
        this.shards.add(`shard_${index}_${def.id}`, shard);
        index++;
      }

      // One thermal per district, ringing the planet.
      const thermal = centre.clone().addScaledVector(centre.clone().normalize(), 3);
      this.thermals.push(thermal);
    }
  }

  /**
   * The last delivery, one step from made: four districts lit, the fifth
   * parcel in her hand, Bea across the path. For looking at the ending
   * without the day before it (`?finale`, in development).
   */
  rehearseFinale(): void {
    const last = this.quests.nextAvailable;
    if (!last || last.def.recipient !== 'bea') return;
    this.quests.accept(last.def.id, performance.now());
    this.quests.markCarrying(last.def.id);
    this.warmth.track(last.def.id, last.def.parcel.warmthSeconds);
    this.attachParcel(last.def.id, last.def.parcel.colour, last.def.parcel.weight);
    this.refreshNpcPrompts();
    this.standBefore('bea');
  }

  // ── parcel handling ─────────────────────────────────────────────────────

  private attachParcel(_id: string, colour: string, weight: ParcelWeight): void {
    this.detachParcel();
    this.carriedWeight = weight;

    const parcel = createParcel(colour);
    // The lantern brings its own spot light; swap in the one the scene keeps,
    // aimed the same way, so the scene's light count stays what it was.
    const fresh = parcel.glow;
    this.parcelGlow.position.copy(fresh.position);
    this.parcelGlow.target.position.copy(fresh.target.position);
    this.parcelGlow.color.copy(fresh.color);
    this.parcelGlow.intensity = fresh.intensity;
    fresh.target.removeFromParent();
    fresh.removeFromParent();
    fresh.dispose();
    parcel.group.add(this.parcelGlow, this.parcelGlow.target);
    parcel.glow = this.parcelGlow;

    // The lantern lives in the body's space and *follows* the hand on a
    // spring, rather than being parented to the bone. Parented, it inherited
    // every twist of the wrist and swung its light about; following, it hangs
    // plumb below her fingers and lags a little, the way a held lantern does.
    // Characters without a skeleton return no socket and it rides at the hip.
    this.parcelHand = this.character?.getSocket('hand_R') ?? null;
    parcel.group.position.set(0.3, 0.95, 0.14);
    this.parcelVelocity.set(0, 0, 0);
    this.player.object3D.add(parcel.group);
    this.parcelParent = this.player.object3D;

    this.parcelVisual = parcel;
  }

  private detachParcel(): void {
    if (!this.parcelVisual) return;
    // Park the spot light back on her, dark, before the lantern is thrown away.
    this.parcelGlow.intensity = 0;
    this.player.object3D.add(this.parcelGlow, this.parcelGlow.target);
    (this.parcelParent ?? this.player.object3D).remove(this.parcelVisual.group);
    this.parcelParent = null;
    this.parcelVisual.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose?.();
      const material = mesh.material as THREE.Material | undefined;
      material?.dispose?.();
    });
    this.parcelVisual = null;
    this.parcelHand = null;
    this.carriedWeight = 'light';
  }

  /** Bob the carried parcel and tint it by warmth. */
  private updateParcelVisual(dt: number): void {
    if (!this.parcelVisual) return;
    this.bobTimer += dt;

    const active = this.quests.active;
    const warmth = active ? this.warmth.warmthOf(active.def.id) : 1;

    // Where the hand is, in the body's frame; or the hip, without one.
    const group = this.parcelVisual.group;
    if (this.parcelHand) {
      this.parcelHand.getWorldPosition(_parcelTarget);
      this.player.object3D.worldToLocal(_parcelTarget);
    } else {
      _parcelTarget.set(0.3, 0.95 + Math.sin(this.bobTimer * 1.6 * Math.PI * 2) * 0.02, 0.14);
    }
    // A stiff, slightly under-damped spring: it sways a touch and settles at
    // once. It used to be soft (≈1.9 Hz), which is the arm swing of a run, so
    // it resonated and trailed half a stride behind her hand. Sub-stepped at a
    // fixed rate so a slow frame advances it by the whole frame; clamping the
    // step instead ran it in slow motion below 30 fps and the lag got worse.
    const elapsed = Math.min(dt, 0.25);
    const substeps = Math.max(1, Math.ceil(elapsed * 120));
    const step = elapsed / substeps;
    for (let i = 0; i < substeps; i++) {
      _parcelPull.subVectors(_parcelTarget, group.position).multiplyScalar(PARCEL_STIFFNESS * step);
      this.parcelVelocity.add(_parcelPull).multiplyScalar(Math.max(0, 1 - PARCEL_DAMPING * step));
      group.position.addScaledVector(this.parcelVelocity, step);
    }
    // A long way off (a teleport, a respawn) it simply jumps.
    if (group.position.distanceToSquared(_parcelTarget) > 1) {
      group.position.copy(_parcelTarget);
      this.parcelVelocity.set(0, 0, 0);
    }
    this.parcelVisual.core.rotation.y += dt * 0.8;

    const colour = new THREE.Color('#69a5d8').lerp(new THREE.Color('#f6bd60'), warmth);
    const material = this.parcelVisual.core.material as THREE.MeshStandardMaterial;
    material.emissive.copy(colour);
    material.color.copy(colour);
    this.parcelVisual.glow.color.copy(colour);
    this.parcelVisual.glow.intensity = 2 + warmth * 3;
  }

  /** Play a clip once, holding off locomotion clips while she stands still. */
  private playOneShot(clip: ClipName, seconds: number): void {
    if (!this.character) return;
    this.character.play(clip, true);
    this.oneShotTimer = seconds;
  }

  /** The hand-off burst: lumen motes rising off the parcel as it changes hands. */
  private celebrate(): void {
    // A character with a celebration clip jumps for joy; one without simply
    // resolves it to its idle through the fallback chain.
    this.playOneShot('celebrate', 2.4);
    const position = this.player.object3D.position.clone();
    _emitUp.copy(position).normalize();
    position.addScaledVector(_emitUp, 1.1);

    this.particles.emit({
      position,
      count: 34,
      colour: new THREE.Color('#f6bd60'),
      speed: [1.4, 3.6],
      life: [0.7, 1.5],
      size: [0.07, 0.16],
      direction: _emitUp,
      spread: 0.85,
      // Gentle downward pull so the motes arc rather than escaping.
      gravity: _emitUp.clone().multiplyScalar(-2.2),
      drag: 0.5,
    });
  }

  /**
   * The sky itself is the Environment's; what is left here is the clock that
   * drifts the clouds, and the stars, which only the orbital menu shot shows.
   */
  private updateSky(): void {
    this.skyClock += this.lastDelta;
    if (this.stars) {
      const material = this.stars.material as THREE.PointsMaterial;
      material.opacity = this.menuMode ? 0.9 : 0;
      material.transparent = true;
      this.stars.visible = this.menuMode;
    }
  }

  /** A mote burst at every lamp in a district as it wakes. */
  private burstDistrict(district: DistrictId): void {
    const lamps = this.lampGroups.get(district);
    if (!lamps) return;

    const colour = new THREE.Color(this.districts.get(district).def.litColour);
    for (const light of lamps.lights) {
      const position = new THREE.Vector3();
      light.getWorldPosition(position);
      _emitUp.copy(position).normalize();

      this.particles.emit({
        position,
        count: 14,
        colour,
        speed: [0.9, 2.6],
        life: [1.0, 2.1],
        size: [0.10, 0.20],
        direction: _emitUp,
        spread: 0.7,
        gravity: _emitUp.clone().multiplyScalar(-1.4),
        drag: 0.55,
      });
    }
  }

  /**
   * Drops off the nearest roof's edge while the ground is wet: one every
   * second or so when she is near a house, faster the wetter it is, each a
   * sound at a point on the eaves (SoundBoard).
   */
  private updateDrips(dt: number): void {
    const wet = this.menuMode ? 0 : this.weather.state.wet;
    this.dripClock -= dt;
    if (wet < 0.3 || this.dripClock > 0) return;
    this.dripClock = THREE.MathUtils.lerp(1.6, 0.45, wet) * (0.6 + Math.random() * 0.8);
    const at = this.controller.smoothedPosition;
    let nearest: Shelter | null = null;
    let best = 8 * 8;
    for (const shelter of this.shelters) {
      const d = shelter.position.distanceToSquared(at);
      if (d < best) {
        best = d;
        nearest = shelter;
      }
    }
    if (!nearest) return;
    _dripUp.copy(nearest.position).normalize();
    // A point on the eaves, on the side she is on, give or take.
    _dripAt.copy(at).sub(nearest.position).projectOnPlane(_dripUp);
    if (_dripAt.lengthSq() < 1e-6) _dripAt.set(1, 0, 0).projectOnPlane(_dripUp);
    _dripAt.normalize().applyAxisAngle(_dripUp, (Math.random() - 0.5) * 1.6);
    _dripAt.multiplyScalar(nearest.radius).add(nearest.position).addScaledVector(_dripUp, nearest.top * 0.4);
    this.bus.emit('weather:drip', { x: _dripAt.x, y: _dripAt.y, z: _dripAt.z });
  }

  /** The shower round the camera: pale streaks by day, dim ones at night. */
  /** Lightning and thunder in a downpour (docs/41). */
  private updateStorm(dt: number): void {
    const beat = this.storm.update(dt, this.menuMode ? 0 : this.weather.state.rain);
    if (beat.flash > 0) this.environment.flash(beat.flash);
    if (beat.thunder !== null) this.bus.emit('weather:thunder', { distance: beat.thunder });
  }

  private updateRain(dt: number): void {
    const camera = this.renderer.camera;
    const amount = this.menuMode ? 0 : this.weather.state.rain;
    _rainUp.copy(camera.position).normalize();
    const brightness = 1 - 0.75 * starlight(this.environment.sunHeight);
    this.rain.update(
      dt,
      amount,
      camera,
      _rainUp,
      this.environment.landmarkDirection,
      brightness,
      this.renderer.renderer.domElement.height,
    );
  }

  /**
   * Bea keeps the lighthouse. While the courier carries her the last lumen she
   * waits at the tower's door, as the contract says; the rest of the time she
   * is at home, at her cottage door (docs/38). She only ever moves while the
   * courier is out of sight of both places, so nobody sees her blink across.
   */
  private updateBea(dt: number): void {
    this.beaClock -= dt;
    if (this.beaClock <= 0) this.placeBea(false);
  }

  /** @param now Whoever is looking: it is behind a cut. */
  private placeBea(now: boolean): void {
    this.beaClock = 1;
    const body = this.npcObjects.get('bea');
    const spot = this.npcSpots.get('bea');
    if (!body || !spot) return;
    // She waits there too with word of the last letter.
    const waiting = this.quests.active?.def.recipient === 'bea' || this.letterDue;
    const place = waiting ? this.layout.approach.beaTower : this.layout.approach.beaHome;
    _beaAt.copy(place.position).addScaledVector(_beaUp.copy(place.position).normalize(), 0.05);
    if (body.position.distanceToSquared(_beaAt) < 0.01) return;
    const her = this.controller.smoothedPosition;
    const unseen = her.distanceTo(body.position) > 20 && her.distanceTo(_beaAt) > 20;
    if (this.beaPlaced && !unseen && !now) return;
    body.position.copy(_beaAt);
    body.quaternion.copy(surfaceQuaternion(_beaAt, place.yaw));
    spot.copy(_beaAt);
    this.interaction.moved('npc_bea');
    this.beaPlaced = true;
  }

  /** Windows light as the sun goes down, in the districts that are lit. */
  private updateWindows(): void {
    const evening = this.menuMode ? 0 : windowsLit(this.environment.sunHeight);
    // Bea's lamp is hers, not the district's: it is lit every evening.
    if (this.beaFlame) this.beaFlame.emissiveIntensity = 0.4 + evening * 2.6;
    for (const { glow, district } of this.windowGlows) glow.set(evening * this.districts.get(district).light);
  }

  // ── the end of the day (docs/44) ────────────────────────────────────────

  /** A letter still in the bag, with her own name on it. */
  private letterWaiting = false;
  private flyover: { view: Flyover; landed: () => void } | null = null;
  /** The sky answering her: bursts left to go, and seconds to the next. */
  private salute: { shape: 'round' | 'heart'; left: number; clock: number } | null = null;

  /** Whether the last letter is still to be read; once every parcel is delivered, Bea has word of it. */
  setLetterWaiting(waiting: boolean): void {
    this.letterWaiting = waiting;
    this.refreshNpcPrompts();
  }

  private get letterDue(): boolean {
    return this.letterWaiting && this.quests.allComplete;
  }

  /**
   * Look back over the planet from above the lighthouse, the evening running
   * on underneath. Resolves when the camera has stopped, or been stopped.
   */
  flyOver(): Promise<void> {
    this.endFlyover();
    const view = new Flyover(this.layout.lighthouse, this.environment.landmarkDirection);
    if (this.clock.isTurning) this.clock.hurryTo(NIGHTFALL_HOUR, FLYOVER_SECONDS * 0.9);
    this.renderer.setBaseFov(FLYOVER_FOV);
    return new Promise((landed) => {
      this.flyover = { view, landed };
    });
  }

  /** Come down: at the end, or because she has seen enough. The camera is hers again. */
  endFlyover(): void {
    const flight = this.flyover;
    this.flyover = null;
    flight?.landed();
  }

  /** Put her in front of a resident, face to face. For behind a cut: nothing walks her there. */
  standBefore(npcId: string): void {
    const body = this.npcObjects.get(npcId);
    if (!body) return;
    if (npcId === 'bea') this.placeBea(true);
    const up = body.position.clone().normalize();
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(body.quaternion).projectOnPlane(up).normalize();
    const spot = body.position.clone().addScaledVector(facing, 1.9).normalize();
    spot.multiplyScalar(PlanetTerrain.heightAt(spot) + 0.1);
    const toward = facing.negate();
    this.controller.teleport(spot, toward);
    this.rig.reset(spot, this.clearView(spot, toward));
  }

  /**
   * A heading for a camera cut to behind someone: off one shoulder if there is
   * room for the camera there, off the other if not, and straight behind her
   * at worst. The rig pulls in from a wall that comes between them; it was
   * never meant to be put down on the far side of one.
   */
  private clearView(spot: THREE.Vector3, toward: THREE.Vector3): THREE.Vector3 {
    const up = spot.clone().normalize();
    const houses = [this.layout.keeper.position, ...this.layout.districts.get('landing')!.props];
    for (const turn of [0.42, -0.42, 0.2, -0.2]) {
      const heading = toward.clone().applyAxisAngle(up, turn);
      const eye = spot.clone().addScaledVector(heading, -5.4);
      if (houses.every((house) => house.distanceTo(eye) > 4)) return heading;
    }
    return toward;
  }

  /** She has answered the letter, and the sky says it back. */
  celebrateLetter(shape: 'round' | 'heart'): void {
    this.playOneShot('celebrate', 2.4);
    this.salute = { shape, left: SALUTE.bursts, clock: 0.5 };
  }

  private updateSalute(dt: number): void {
    const salute = this.salute;
    if (!salute) return;
    salute.clock -= dt;
    if (salute.clock > 0) return;
    const fired = SALUTE.bursts - salute.left;
    // One thing said clearly, then everyone joining in.
    salute.clock = fired === 0 ? 1.6 : 0.45 + Math.random() * 0.3;

    const player = this.controller.smoothedPosition;
    const up = _emitUp.copy(player).normalize();
    const ahead = this.renderer.camera.getWorldDirection(_salute).projectOnPlane(up).normalize();
    const side = _emitPos.crossVectors(ahead, up).normalize();
    const big = fired === 0;
    const shaped = big || fired % 3 === 0;
    this.burst(
      big ? this.openSky(27) : this.inView((Math.random() - 0.5) * 1.7, 0.3 + Math.random() * 0.55, 28 + Math.random() * 12),
      shaped ? salute.shape : 'round',
      big ? 7 : 3.4 + Math.random() * 1.6,
      big ? new THREE.Color('#ff4a40').multiplyScalar(FIREWORK_GLOW * 1.9) : fireworkColour(),
      big ? 1.5 : 1,
    );

    // And a lantern or two let go beside her.
    for (let i = 0; i < 2; i++) {
      const around = Math.random() * Math.PI * 2;
      const away = 2.5 + Math.random() * 6;
      const from = player
        .clone()
        .addScaledVector(ahead, Math.cos(around) * away + 3)
        .addScaledVector(side, Math.sin(around) * away)
        .addScaledVector(up, 1 + Math.random());
      this.spellEffects.releaseLantern(from);
    }

    salute.left--;
    if (salute.left <= 0) this.salute = null;
  }

  /** The point `metres` from the lens at a place in the picture: −1 to 1 across it and up it. */
  private inView(across: number, upward: number, metres: number): THREE.Vector3 {
    const camera = this.renderer.camera;
    const point = new THREE.Vector3(across, upward, 0.5).unproject(camera);
    return point.sub(camera.position).normalize().multiplyScalar(metres).add(camera.position);
  }

  /** A place in the picture with nothing standing in front of it: where the one that matters goes off. */
  private openSky(metres: number): THREE.Vector3 {
    const camera = this.renderer.camera;
    const ray = new THREE.Raycaster();
    ray.far = metres;
    for (const upward of [0.4, 0.55]) {
      for (const across of [0.12, 0.36, -0.12, 0.56, -0.36, -0.56]) {
        const point = this.inView(across, upward, metres);
        ray.set(camera.position, point.clone().sub(camera.position).normalize());
        if (ray.intersectObjects(this.cameraOccluders, false).length === 0) return point;
      }
    }
    return this.inView(0.12, 0.6, metres);
  }

  /** One firework that opens into a shape, flat on to the camera. */
  private burst(origin: THREE.Vector3, shape: 'round' | 'heart', speed: number, colour: THREE.Color, weight = 1): void {
    const up = origin.clone().normalize();
    const toward = origin.clone().sub(this.renderer.camera.position).normalize();
    const right = toward.clone().cross(up).normalize();
    const lift = right.clone().cross(toward).normalize();
    const gravity = up.clone().multiplyScalar(-1.1);
    const outline = shape === 'heart' ? heartOutline(64) : ringOutline(60);
    const direction = new THREE.Vector3();
    const ember = colour.clone();
    // The line itself, and two fainter ones inside it that are left behind.
    for (const [shell, glow] of shape === 'heart' ? HEART_SHELLS : RING_SHELLS) {
      ember.copy(colour).multiplyScalar(glow);
      for (const [x, y] of outline) {
        const length = Math.hypot(x, y);
        direction.copy(right).multiplyScalar(x / length).addScaledVector(lift, y / length);
        this.particles.emit({
          position: origin,
          count: 1,
          colour: ember,
          speed: [speed * shell * length * 0.99, speed * shell * length * 1.02],
          life: [2.1, 2.8],
          size: [0.42 * weight, 0.58 * weight],
          direction,
          spread: 0,
          gravity,
          drag: 0.9,
        });
      }
    }
    this.bus.emit('festival:burst', { x: origin.x, y: origin.y, z: origin.z });
  }

  /** The festival's strings light with their district, and burn by the hour. */
  private updateStrings(dt: number): void {
    if (!this.strings) return;
    this.strings.update(dt);
    for (const { def, light } of this.districts.all) {
      this.strings.light(def.id, light, this.illumination.burningIn(def.id));
    }
  }

  /**
   * The lighthouse: its lamp tracks The Spire's illumination, and from dusk
   * its beam goes round. When a shaft swings across the camera the lamp
   * flares, as one does when it looks at you.
   */
  private updateLighthouse(dt: number): void {
    if (!this.lighthouse) return;
    const { lamp, light, beam } = this.lighthouse;
    const level = this.districts.get('spire').light;
    const glow = level * this.illumination.burningIn('spire');
    beam.group.position.copy(lamp.position);
    const facing = beam.update(dt, this.menuMode ? 0 : glow, beamInAir(this.weather.state), this.renderer.camera.position);
    const material = lamp.material as THREE.MeshStandardMaterial;
    material.emissiveIntensity = level * 0.5 + glow * (1.7 + 5 * facing);
    // Same physical-units correction as the street lamps, and more of it: the
    // lighthouse is the one landmark meant to be visible across the district.
    light.intensity = glow * 22;
  }

  // ── per-frame helpers ───────────────────────────────────────────────────

  /** A slow high orbit of the planet, framing it whole behind the menu. */
  private updateMenuCamera(dt: number): void {
    this.menuOrbit += dt * 0.06;
    // The orbital shot has no air between it and the world — Environment
    // drops the fog in menu mode — and its sun keys the face we look at.

    const camera = this.renderer.camera;
    // Far enough that the whole planet sits in frame with sky around it — the
    // menu shot is selling "this world is small", so it has to fit.
    const radius = PLANET_RADIUS + 78;
    camera.position.set(
      Math.cos(this.menuOrbit) * radius,
      PLANET_RADIUS * 0.3,
      Math.sin(this.menuOrbit) * radius,
    );
    // A menu shot is a conventional framing, so world up is right here —
    // unlike gameplay, where up is local to the player's position.
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
  }

  /**
   * Make every cat something you can crouch down to.
   *
   * Registered immediately rather than after the model loads, because the
   * interaction is about the *place* a cat occupies, not about its art having
   * arrived — and a prompt that appears a beat late for no visible reason is
   * worse than one that is simply there.
   *
   * The radius is deliberately smaller than an NPC's. You should have to walk
   * up to a cat.
   */
  private registerCats(): void {
    const cats = this.cats;
    if (!cats) return;

    for (const { index, position } of cats.positions()) {
      this.interaction.register({
        id: `cat:${index}`,
        position,
        radius: 1.8,
        prompt: t('prompt.pet'),
        enabled: true,
        onInteract: () => this.petCat(index, position),
      });
    }
  }

  /**
   * Pet a cat.
   *
   * Three channels at once, which is what makes a small interaction land: the
   * animal reacts, the world says something, and the player's own body
   * acknowledges it. Any one alone reads as a stat changing.
   */
  private petCat(index: number, position: THREE.Vector3): void {
    if (!this.cats?.pet(index)) return;

    _emitUp.copy(position).normalize();
    _emitPos.copy(position).addScaledVector(_emitUp, 0.35);

    // Warm motes rather than hearts: the whole game speaks in light, and a
    // heart icon would be the one place it borrowed someone else's vocabulary.
    this.particles.emit({
      position: _emitPos,
      count: 12,
      colour: SHARD_COLOUR,
      speed: [0.4, 1.1],
      life: [0.5, 1.0],
      size: [0.03, 0.07],
      direction: _emitUp,
      spread: 1.1,
      drag: 1.8,
    });

    // She crouches down and reaches out.
    //
    // This is the channel the first version was missing. From behind — which
    // is where the camera lives — a facial expression is invisible, so she
    // stood bolt upright while a cat wobbled and the whole interaction read as
    // a number changing.
    (this.character as { petGesture?: () => void })?.petGesture?.();

    this.bus.emit('cat:petted', { index, friend: this.cats.isFriend(index) });
  }

  /** Queue an object's body-height footprint as collision. */
  private addObstacle(object: THREE.Object3D): void {
    this.obstacleBatches.push(colliderTriangles(object));
    this.obstaclesDirty = true;
  }

  /** Rebuild the obstacle BVH from every batch so far. */
  private flushObstacles(): void {
    this.obstaclesDirty = false;
    this.obstacleClock = 0;
    const total = this.obstacleBatches.reduce((n, batch) => n + batch.length, 0);
    const all = new Float32Array(total);
    let offset = 0;
    for (const batch of this.obstacleBatches) {
      all.set(batch, offset);
      offset += batch.length;
    }
    this.collision.setObstacles(all);
  }

  /**
   * Scatter an imported model as one instanced draw.
   *
   * Fire-and-forget on purpose. Every caller is decoration, and a prop that
   * fails to load should leave a gap in the scenery rather than an exception in
   * the middle of world construction — `loadInstancedProp` already returns null
   * instead of throwing, so this only has to handle the null.
   */
  private async addImportedProp(
    name: string,
    positions: THREE.Vector3[],
    height: number,
    seed: number,
    options: Partial<InstancedPropOptions> = {},
    district?: DistrictId,
  ): Promise<void> {
    const mesh = await loadInstancedProp(
      `${import.meta.env.BASE_URL}assets/models/${name}.glb`,
      positions,
      seed,
      { height, anchor: 'feet', scaleJitter: 0.12, harmonise: 0.08, ...options },
    );
    if (!mesh) return;

    // Painted windows light at night in a lit district (WindowGlow). Before
    // the mesh is first drawn: the glow is part of its shader.
    const windows = WINDOWS[name];
    if (windows && district) {
      this.windowGlows.push({ glow: new WindowGlow(mesh.material as THREE.MeshToonMaterial, windows), district });
    }
    if (SHELTERING.has(name)) this.addShelters(mesh);

    // Static from here on: only the copies over the horizon are drawn.
    mesh.userData.horizonCull = true;
    this.world.scene.add(mesh);
    this.addObstacle(mesh);
    // Instances span the planet, so the whole mesh must not be horizon-culled
    // by its origin — that would blink every copy out at once. It still blocks
    // the camera, which is what stops the rig parking inside a torii.
    this.cameraOccluders.push(mesh);
    this.rig?.addOccluders([mesh]);
  }

  /**
   * A house's roof, as the rain sees it: a disc a little inside its widest
   * footprint, up to most of its height (the eaves, not the ridge).
   */
  private addShelters(mesh: THREE.InstancedMesh): void {
    mesh.geometry.computeBoundingBox();
    const size = mesh.geometry.boundingBox!.getSize(_shelterSize);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, _shelterMatrix);
      _shelterMatrix.decompose(_shelterPos, _shelterQuat, _shelterScale);
      this.shelters.push({
        position: _shelterPos.clone(),
        radius: 0.47 * Math.max(size.x, size.z) * _shelterScale.x,
        top: 0.8 * size.y * _shelterScale.y,
      });
    }
    this.rain.setShelters(this.shelters);
  }

  private syncCharacterAnimation(dt: number): void {
    if (!this.character) return;

    // Hand the rig the body's actual motion before it poses anything. A
    // generated gait that cannot see the speed it is meant to be walking at
    // can only guess the cadence, and a guessed cadence slides.
    if (this.character.setLocomotion) {
      const position = this.player.object3D.position;
      _characterUp.copy(position).normalize();
      this.character.setLocomotion({
        speed: this.controller.planarSpeed,
        verticalSpeed: this.controller.velocity.dot(_characterUp),
        grounded: this.controller.grounded,
        turnRate: 0,
      });
    }

    this.character.update(dt);

    // A one-shot plays out while she stands still; moving cuts it short.
    if (this.oneShotTimer > 0) {
      this.oneShotTimer -= dt;
      if (this.controller.state === 'idle' && !this.glide.isGliding) return;
      this.oneShotTimer = 0;
    }

    if (this.glide.isGliding) {
      this.character.play('glide');
      return;
    }

    switch (this.controller.state) {
      case 'idle':
        this.character.play(this.parcelVisual ? 'carry_idle' : 'idle');
        break;
      case 'walking':
        this.character.play(this.parcelVisual ? 'carry_walk' : 'walk');
        break;
      case 'running':
        this.character.play(this.parcelVisual ? 'carry_run' : 'run');
        break;
      case 'jumping':
        this.character.play('jump_start');
        break;
      case 'falling':
        this.character.play('fall');
        break;
      case 'landing':
        this.character.play('land');
        break;
    }
  }

  /**
   * Match the sprite's tint to the light where it is standing.
   *
   * Sprites are unlit, so without this the character stays fully bright while
   * the world around it is dusk and reads as pasted on. Driving the tint from
   * the district's illumination also makes the courier visibly warm up as the
   * planet lights, which serves the core hook rather than fighting it.
   */
  /**
   * A slow breathing sway on every resident.
   *
   * Perfectly still humanoids read as mannequins — worse than the capsules did,
   * because a person-shaped thing that never moves is uncanny in a way an
   * abstract shape is not. Two sine waves each is enough, and costs nothing.
   */
  private updateVillagers(dt: number): void {
    this.villagerSway += dt;
    for (const { rig, phase } of this.villagerRigs) {
      const t = this.villagerSway + phase;
      rig.torso.rotation.z = Math.sin(t * 0.7) * 0.022;
      rig.torso.position.y = Math.sin(t * 1.4) * 0.006;
      // An occasional glance around, so they seem to be waiting rather than
      // switched off.
      rig.head.rotation.y = Math.sin(t * 0.42) * 0.22;
      rig.armL.rotation.x = Math.sin(t * 0.7) * 0.05;
      rig.armR.rotation.x = -Math.sin(t * 0.7) * 0.05;
    }

    this.updateAuthoredVillagers(dt);
  }

  /**
   * Life for a resident with no bones.
   *
   * Three things, and the third is the one that matters.
   *
   * **Breathing** and **a weight shift** keep them from being furniture — the
   * shift is slower than the breath and on a different axis, because two sines
   * at the same rate read as one wobble rather than as a body doing two things.
   *
   * **And they turn to face you.** A person who keeps looking at the horizon
   * while you stand in front of them is scenery no matter how good the model
   * is; one who turns is someone waiting for you. It only happens inside
   * talking distance, and it eases rather than snaps, because a head that locks
   * on instantly reads as a turret.
   */
  private updateAuthoredVillagers(dt: number): void {
    if (this.villagerBodies.length === 0) return;

    const player = this.controller.smoothedPosition;
    const follow = 1 - Math.exp(-2.2 * dt);

    for (const entry of this.villagerBodies) {
      const t = this.villagerSway + entry.phase;

      // Breathe, and shift weight. Small: at this scale a centimetre reads.
      entry.object.scale.setScalar(1 + Math.sin(t * 1.15) * 0.011);
      entry.object.position.y = Math.sin(t * 1.15) * 0.008;
      entry.object.rotation.z = Math.sin(t * 0.43) * 0.026;

      // Turn toward the player when they are close enough to talk to.
      _villagerUp.copy(entry.body.position).normalize();
      _villagerTo.copy(player).sub(entry.body.position);
      const distance = _villagerTo.length();
      _villagerTo.projectOnPlane(_villagerUp);

      let wanted = entry.restYaw;
      if (distance < 6 && _villagerTo.lengthSq() > 1e-6) {
        _villagerTo.normalize();
        _villagerFwd.set(0, 0, 1).applyQuaternion(entry.body.quaternion);
        _villagerRight.copy(_villagerUp).cross(_villagerFwd).normalize();
        wanted = Math.atan2(_villagerRight.dot(_villagerTo), _villagerFwd.dot(_villagerTo));
      }

      entry.object.rotation.y += (wanted - entry.object.rotation.y) * follow;
    }
  }

  /** Motes follow the player, and multiply as the district around them wakes. */
  /**
   * Blossom density from how much blossom is actually nearby.
   *
   * A constant drift would say the whole planet is in bloom, and the trees are
   * in one district. Falling off with distance from Bramblewood means walking
   * toward the wood is walking *into* the petals, which is the kind of thing
   * that makes a place feel like somewhere rather than like a setting.
   */
  /**
   * Swap the procedural residents for authored ones.
   *
   * The mix asked for: the *look* of an imported model with the *life* of the
   * rig it replaces. An imported mesh has no bones, so nothing inside it can
   * move — but a standing person mostly does not move inside either. What they
   * do is breathe, shift their weight, and turn to face whoever walks up. All
   * three are whole-body, which is exactly what a rigid mesh can do.
   *
   * Four models across six residents, assigned by role rather than at random:
   * the postmaster is the postmaster wherever you meet him, and the keeper is
   * the one in the quilted jacket with the lamp in her hands (docs/38).
   *
   * Loaded after the scene is standing, and each one replaces its placeholder
   * the moment it lands. Nothing waits on this — a resident who is briefly a
   * simple rig is still a resident.
   */
  private async loadVillagerModels(): Promise<void> {
    const MODELS: Record<string, [string, number]> = {
      odd: ['villager_odd', 1.6],
      mara: ['villager_woman', 1.62],
      // The child model came back chibi — four heads tall beside a player
      // drawn at seven — and next to her it read as a doll, not a person. The
      // two youngest residents borrow the adult builds, a touch shorter, until
      // a child at true proportion is generated.
      wren: ['villager_woman', 1.5],
      finn: ['villager_odd', 1.58],
      sol: ['villager_woman', 1.6],
      bea: ['villager_bea', 1.5],
    };

    // Load each distinct model once and clone it. Six separate loads of four
    // files would fetch, parse and upload the same geometry twice over.
    const cache = new Map<string, Promise<THREE.Object3D | null>>();
    const load = (name: string, height: number): Promise<THREE.Object3D | null> => {
      const key = `${name}:${height}`;
      let pending = cache.get(key);
      if (!pending) {
        pending = loadStylisedModel(`${import.meta.env.BASE_URL}assets/models/${name}.glb`, {
          height,
          anchor: 'feet',
          harmonise: 0.06,
        }).catch(() => null);
        cache.set(key, pending);
      }
      return pending;
    };

    await Promise.all(
      Object.entries(MODELS).map(async ([id, [name, height]]) => {
        const model = await load(name, height);
        const body = this.npcObjects.get(id);
        if (!model || !body) return;

        // Drop the placeholder rig, keep the interaction ring.
        for (const child of [...body.children]) {
          if (child.name !== 'interaction-ring') body.remove(child);
        }
        this.villagerRigs = this.villagerRigs.filter((entry) => entry.body !== body);

        // The breathing below sets a scale every frame. Set on the model it
        // replaced the one that fits it to its height, and every resident was
        // drawn at whatever size its file happened to be: five of them 1.9 m,
        // a head over the courier, and Bea, whose file is a metre tall, a
        // child beside her. So the model keeps its fitted scale and breathes
        // inside a wrapper.
        const instance = model.clone(true);
        const breath = new THREE.Group();
        breath.name = 'resident';
        breath.add(instance);
        body.add(breath);
        if (id === 'bea') {
          // A flame in the glass of the lamp she holds, where the model has
          // it: waist-high, a hand's width in front of her. It turns with her.
          this.beaFlame = createWorldMaterial({ color: '#ffe2a8', emissive: '#ffb04a', emissiveIntensity: 0 });
          const flame = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), this.beaFlame);
          flame.name = 'bea-flame';
          flame.position.set(0, BEA_FLAME_AT.y, BEA_FLAME_AT.z);
          breath.add(flame);
        }
        this.villagerBodies.push({
          body,
          object: breath,
          phase: Math.random() * Math.PI * 2,
          restYaw: 0,
        });
      }),
    );
  }

  /**
   * One shrine approach, in the wood.
   *
   * A torii is a *threshold*, not scenery. Scattered one per district they were
   * five gates standing in five fields, which says nothing — a gate only means
   * something when there is a clear this-side and that-side, and an avenue of
   * them says "you are arriving somewhere" before you can see what.
   *
   * So there is exactly one on the planet: a line of gates walking a great
   * circle toward the middle of Bramblewood, each a little smaller than the
   * last. The taper is the trick — it reads as perspective from any distance
   * and makes a nine-metre path feel like a long approach.
   */
  /**
   * Put an authored tower under the procedural lamp.
   *
   * Everything structural in the old lighthouse is hidden, not deleted, because
   * the lamp and its point light are children of that group — and the lamp is
   * the part the illumination system drives and the part the final delivery is
   * *about*. Replacing the whole thing would give us a prettier landmark that
   * no longer responds to the game.
   *
   * The lamp is then lifted to the new tower's gallery, since a light floating
   * at the old height would sit halfway down the new shaft.
   */
  private async replaceLighthouseTower(
    group: THREE.Group,
    position: THREE.Vector3,
  ): Promise<void> {
    const TOWER_HEIGHT = 14;

    let model: THREE.Object3D;
    try {
      model = await loadStylisedModel(
        `${import.meta.env.BASE_URL}assets/models/lighthouse.glb`,
        { height: TOWER_HEIGHT, anchor: 'feet', harmonise: 0.05 },
      );
    } catch {
      // Keep the procedural tower. A landmark that fails to load is a landmark
      // that stays as it was, never a hole in the skyline.
      this.addObstacle(group);
      return;
    }

    const lamp = this.lighthouse?.lamp;
    for (const child of [...group.children]) {
      // Anything that is not the lamp or its light is structure.
      const keep = child === lamp || (child as THREE.PointLight).isPointLight;
      if (!keep) child.visible = false;
    }

    group.add(model);
    this.addObstacle(group);

    // Lamp to the gallery. Slightly below the very top, where the lantern room
    // actually is rather than where the finial is.
    if (lamp) lamp.position.y = TOWER_HEIGHT * 0.86;
    if (this.lighthouse?.light) this.lighthouse.light.position.y = TOWER_HEIGHT * 0.86;

    this.cameraOccluders.push(model);
    this.rig?.addOccluders([model]);
    void position;
  }

  /**
   * The shrine precinct: gates in a line, all facing along the path, lanterns
   * in pairs, the hall at the end. Laid out in `layout.ts`; this only loads
   * the models into it.
   */
  private async buildShrinePrecinct(shrine: ShrinePrecinct): Promise<void> {
    for (const [i, gate] of shrine.gates.entries()) {
      await this.addImportedProp('torii', [gate.position], gate.height, 7717 + i, {
        yaws: [gate.yaw],
        scaleJitter: 0,
      });
    }
    await this.addImportedProp('ishidoro', shrine.lanterns, 1.4, 8821, { scaleJitter: 0 });
    await this.addImportedProp(
      'shrine',
      [shrine.hall.position],
      4.4,
      9931,
      { yaws: [shrine.hall.yaw], scaleJitter: 0 },
      'bramblewood',
    );
    this.addTrees('momiji', shrine.momiji, 4.8, 10007);
    this.addTrees('sakura', shrine.sakura, 5.8, 10009);
  }

  /**
   * Plant painted trees. Trunks block the camera; crowns do not, because a
   * camera that bumps off leaves is a camera that twitches all through a wood.
   */
  private addTrees(species: TreeSpecies, positions: THREE.Vector3[], height: number, seed: number): void {
    for (const mesh of plantTrees(species, positions, height, seed, this.renderer.tier)) {
      this.world.scene.add(mesh);
      if (!mesh.userData.trunk) continue;
      this.addObstacle(mesh);
      this.cameraOccluders.push(mesh);
      if (this.occludersRegistered) this.rig?.addOccluders([mesh]);
    }
  }

  /**
   * Trees and rocks over the rest of the planet.
   *
   * The districts filled their own ground and left everything between them
   * bare, which on a world you can see a quarter of at once was most of what
   * you saw. Three tree species instanced across the whole sphere, and rocks
   * where the trees are not.
   */
  private buildWilderness(): void {
    const { trees, rocks, cover } = this.layout.wilderness;
    // Cherry and cedar between the districts, with the red maples kept for
    // the wood and the shrine, where they mean something. Cedars are the
    // dark verticals that give a Japanese hillside its depth.
    this.addTrees('sakura', trees[0]!, 5.2, 12001);
    this.addTrees('pine', trees[1]!, 6.4, 12002);
    void this.addImportedProp('bamboo', trees[2]!, 4.4, 12003, { scaleJitter: 0.18 });
    const rockMesh = buildRocks(rocks, 12111);
    this.world.scene.add(rockMesh);
    this.addObstacle(rockMesh);
    this.cameraOccluders.push(rockMesh);
    for (const mesh of buildGroundCover('landing', cover, 12211)) {
      this.world.scene.add(mesh);
    }
  }

  private updatePetals(dt: number): void {
    const position = this.controller.smoothedPosition;
    const wood = this.districts.all.find((d) => d.def.id === 'bramblewood');

    let density = 0;
    if (wood) {
      const centre = surfacePoint(wood.def.centre, 0);
      const distance = walkingDistance(position, centre);
      // Full inside the wood, gone about two district-radii out.
      const range = (wood.def.radius * Math.PI * PLANET_RADIUS) / 180;
      density = THREE.MathUtils.clamp(1 - (distance - range) / (range * 1.6), 0, 1);
    }

    this.petals.setDensity(density);
    this.petals.update(dt, position);
  }

  private updateFireflies(dt: number): void {
    const runtime = this.districts.at(this.player.object3D.position);
    this.firefliesColour.set(runtime.def.litColour);
    this.fireflies.update(
      dt,
      this.controller.smoothedPosition,
      this.renderer.camera,
      runtime.light,
      this.firefliesColour,
      // They keep in out of the rain.
      this.environment.night * (1 - this.weather.state.rain),
    );
  }

  private updateCharacterTint(): void {
    if (!this.character?.setTint) return;
    const runtime = this.districts.at(this.player.object3D.position);
    _tint.copy(DUSK_TINT).lerp(LIT_TINT, runtime.light);
    this.character.setTint(_tint);
  }

  private trackDistrict(): void {
    const runtime = this.districts.at(this.player.object3D.position);
    if (runtime.def.id === this.currentDistrict) return;

    this.currentDistrict = runtime.def.id;
    this.bus.emit('district:entered', {
      district: runtime.def.id,
      displayName: runtime.def.displayName,
    });
    this.callbacks.onDistrictChanged?.(runtime.def.id, runtime.def.displayName);
  }

  private addStars(scene: THREE.Scene): void {
    this.stars = createStarfield();
    scene.add(this.stars);
  }

  /**
   * Horizon culling: on a sphere everything on the far side is provably
   * invisible, so one dot product per object removes roughly half the scene
   * before the frustum test runs.
   */
  private cullBelowHorizon(): void {
    // From above, what is over the horizon is a longer way off.
    const viewer = this.flyover ? this.renderer.camera.position : this.controller.smoothedPosition;
    for (const object of this.cullables) {
      object.visible = shouldBeVisible(object, viewer, PLANET_RADIUS);
    }
  }

  /**
   * Hand every static instanced prop to the horizon culler, then cull from
   * where the camera actually is. Props load asynchronously, so new ones are
   * looked for whenever the scene gains a child, and every couple of seconds
   * in case one arrived inside a group.
   */
  private cullInstancesBelowHorizon(dt: number): void {
    const scene = this.world.scene;
    this.horizonScanClock += dt;
    if (scene.children.length !== this.horizonScanChildren || this.horizonScanClock > 2) {
      this.horizonScanChildren = scene.children.length;
      this.horizonScanClock = 0;
      scene.traverse((object) => {
        const mesh = object as THREE.InstancedMesh;
        if (mesh.isInstancedMesh && mesh.userData.horizonCull === true) this.horizonInstances.add(mesh);
      });
    }
    const camera = this.renderer.camera;
    camera.updateMatrixWorld();
    _viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_viewProjection);
    this.horizonInstances.update(camera.position, {
      frustum: _frustum,
      centre: this.controller.smoothedPosition,
      // The shadow box reaches 22 m; what stands inside it may be out of
      // shot and still cast into the picture.
      keepWithin: 24,
    });
  }
}
