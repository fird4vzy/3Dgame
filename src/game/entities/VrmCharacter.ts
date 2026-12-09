import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import {
  AIRBORNE_CLIPS,
  LOOPING_CLIPS,
  WALKING_CLIPS,
  type LoadedCharacter,
  type LocomotionSample,
} from '@engine/character/CharacterFactory';
import type { CharacterDefinition, ClipName } from '@engine/character/CharacterDefinition';
import { ClipResolver } from '@engine/character/ClipResolver';
import { POSES, CLIP_POSE, type Pose } from './CourierAnimator';
import { retargetToVrm, type RetargetedClip } from './retarget';
import { dressAria } from './outfit';
import {
  airPose,
  armSwing,
  hipAmplitude,
  hipDrop,
  lateralShift,
  legPose,
  nearestFootfall,
  phaseAdvance,
  stanceFraction,
  stanceTravel,
  wrapPhase,
  type FootGeometry,
} from './gait';

const damp = (a: number, b: number, rate: number, dt: number): number =>
  a + (b - a) * (1 - Math.exp(-rate * dt));

const _delta = new THREE.Quaternion();
const _target = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _forward = new THREE.Vector3();
const _localUp = new THREE.Vector3();
const _cross = new THREE.Vector3();
const _bonePos = new THREE.Vector3();
const _footPos = new THREE.Vector3();
const _kneePos = new THREE.Vector3();
const _toePos = new THREE.Vector3();
const _springAt = new THREE.Vector3();
const _springDown = new THREE.Vector3();

/**
 * Seconds the hair's frame lags behind her. Steady running is no motion to
 * the hair at all; starting, stopping, a jump and a landing are, for about
 * this long.
 */
const SPRING_LAG = 0.12;

/**
 * Bones we pose.
 *
 * Beyond the basic chain this adds neck, upper chest, feet and toes — the parts
 * that separate "limbs swinging" from "someone walking". A leg swing with a
 * rigid ankle reads as a doll on a stick.
 */
const BONES = [
  'hips',
  'spine',
  'chest',
  'upperChest',
  'neck',
  'head',
  'leftShoulder',
  'rightShoulder',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'leftToes',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
  'rightToes',

  // Fingers.
  //
  // A VRM rig carries all fifteen joints per hand and we were posing none of
  // them, so the hands stayed in their authored rest pose — flat, splayed and
  // perfectly rigid whether she was strolling, sprinting or cupping a lumen.
  // Hands are the second thing anyone looks at after the face; leaving them
  // frozen undoes a lot of what the rest of the body is doing.
  'leftThumbMetacarpal',
  'leftThumbProximal',
  'leftThumbDistal',
  'leftIndexProximal',
  'leftIndexIntermediate',
  'leftIndexDistal',
  'leftMiddleProximal',
  'leftMiddleIntermediate',
  'leftMiddleDistal',
  'leftRingProximal',
  'leftRingIntermediate',
  'leftRingDistal',
  'leftLittleProximal',
  'leftLittleIntermediate',
  'leftLittleDistal',
  'rightThumbMetacarpal',
  'rightThumbProximal',
  'rightThumbDistal',
  'rightIndexProximal',
  'rightIndexIntermediate',
  'rightIndexDistal',
  'rightMiddleProximal',
  'rightMiddleIntermediate',
  'rightMiddleDistal',
  'rightRingProximal',
  'rightRingIntermediate',
  'rightRingDistal',
  'rightLittleProximal',
  'rightLittleIntermediate',
  'rightLittleDistal',
] as const;

/** The four fingers, in the order they curl. Thumb is posed separately. */
const FINGERS = ['Index', 'Middle', 'Ring', 'Little'] as const;
/** Joints of a finger, outward from the knuckle. */
const JOINTS = ['Proximal', 'Intermediate', 'Distal'] as const;

type BoneName = (typeof BONES)[number];

/**
 * `rotateVRM0` turns the scene to face +Z, but the normalized bone space it
 * wraps still has forward at −Z. Every pitch is therefore negated relative to
 * the procedural rig — unnegated, the knees hinge the wrong way.
 */
const S = -1;

/**
 * Sign that flexes a **hip** forward — the opposite of `S`.
 *
 * A thigh hangs down from the hip and a shin folds back from the knee, so the
 * rotation that swings one forward is the rotation that folds the other. They
 * cannot share a sign, and for a long time they did.
 *
 * A symmetric sine wave hides this completely: mirror a sine walk and you get
 * a sine walk. It only became visible once the cycle had a real stance and a
 * real swing, at which point the character was unmistakably moonwalking — the
 * planted foot travelling *forwards* under a body moving forwards. Found by
 * measuring foot travel per frame in `tools/shoot-gait.mjs`, not by eye.
 */
const HIP = -S;

/** How long the crouch-and-reach lasts, in seconds. */
const PET_ANIM_SECONDS = 1.5;

/** Rotation that brings a T-posed arm down to the side, about Z. */
const ARM_DOWN = 1.25;

/** Seconds to cross-fade between captured clips. */
const FADE = 0.2;

/**
 * Captured motion for the VRM: a glTF whose skeleton and clips are played on
 * the normalized rig through `retargetToVrm`, mapped with a character
 * manifest's clip table.
 */
export interface VrmMotion {
  /** glTF with a Mixamo-style skeleton and its clips. */
  url: string;
  /** Canonical clip → clip name in that file. */
  clips: NonNullable<CharacterDefinition['clips']>;
  fallback?: CharacterDefinition['fallback'];
}

/**
 * Captured motion, once retargeted.
 *
 * When present it owns the skeleton for everything a performer was recorded
 * doing. The procedural rig keeps what no clip covers: the fingers (the
 * source skeleton has none), the face, the gaze, and the crouch to pet a cat.
 */
interface Captured {
  readonly mixer: THREE.AnimationMixer;
  readonly clips: Map<string, RetargetedClip>;
  readonly resolver: ClipResolver;
  /** The jump, played in parts around the controller's real arc. */
  readonly jump: { action: THREE.AnimationAction; takeoff: number; touchdown: number } | null;
  action: THREE.AnimationAction | null;
  source: string;
  role: ClipName;
}

export class VrmCharacter implements LoadedCharacter {
  definition: CharacterDefinition;
  readonly object3D: THREE.Object3D;

  private readonly vrm: VRM;
  private readonly bones = new Map<BoneName, THREE.Object3D>();
  private readonly rest = new Map<BoneName, THREE.Quaternion>();
  private readonly baseColours = new Map<THREE.Material, THREE.Color>();
  /** Captured clips, if any were attached; otherwise the gait is generated. */
  private captured: Captured | null = null;

  private clip: ClipName = 'idle';
  private pose: Pose = POSES.idle!;
  private current: Pose = { ...POSES.idle! };

  /** Gait phase, in turns. 0 is left heel strike. */
  private phase = 0;
  private carrying = false;
  private hipRestY = 0;
  private hipRestX = 0;

  /** Seconds since the current clip started, for phased jump and land. */
  private clipTime = 0;

  // ── locomotion, as measured rather than assumed ─────────────────────────
  private motion: LocomotionSample = {
    speed: 0,
    verticalSpeed: 0,
    grounded: true,
    turnRate: 0,
  };
  /** Smoothed gait amplitude, 0 at a standstill through 1 at a full run. */
  private effort = 0;
  /** Smoothed airborne weight, so take-off and landing blend rather than cut. */
  private airborne = 0;
  /** Smoothed pelvis drop. A body has mass; see poseSpine. */
  private hipSink = 0;
  /** Last frame delta, for smoothers that run outside update(). */
  private lastDt = 1 / 60;
  /** Smoothed bank angle for turning. */
  private bank = 0;
  /** Hip-to-ankle distance, measured from the rig. Sets the stride reach. */
  private legLength = 0.85;
  /** Segment lengths, measured from the rig. The sole is what touches ground. */
  private readonly foot: FootGeometry = {
    thighLength: 0.44,
    shinLength: 0.41,
    toeLength: 0.15,
    heelLength: 0.07,
  };
  /** This frame's gait shape, kept so the pelvis can be placed from it. */
  private legAmp = 0;
  /** Smoothed ground speed. Shapes the pose; never the phase. See `update`. */
  private speed = 0;
  private stance = 0.62;
  /** Peak downward speed since leaving the ground, so landings scale with the drop. */
  private fallSpeed = 0;
  /** Strength of the current landing absorb, 0..1. */
  private landForce = 0;
  /** Seconds left in the crouch-and-reach. */
  private petTime = 0;
  /** Hip Z at rest, so the crouch can rock back over the heels. */
  private hipRestZ = 0;

  private readonly prevForward = new THREE.Vector3();
  private hasPrevForward = false;

  // ── face ────────────────────────────────────────────────────────────────
  private blinkTimer = 1 + Math.random() * 3;
  private blinkValue = 0;
  /** Target and smoothed value for the emotional expression. */
  private expression: 'neutral' | 'happy' | 'relaxed' | 'sad' = 'neutral';
  private expressionValue = 0;
  private expressionHold = 0;

  /** What the eyes track. Parented to the scene, moved to the camera. */
  private readonly lookTarget = new THREE.Object3D();
  /**
   * The frame the hair is simulated in: where she is, a moment behind, and
   * never turned. See `updateSprings`.
   */
  private readonly springCentre = new THREE.Object3D();
  private springsPlaced = false;

  private constructor(vrm: VRM, displayName: string, height: number) {
    this.vrm = vrm;
    this.object3D = vrm.scene;

    for (const name of BONES) {
      const bone = vrm.humanoid?.getNormalizedBoneNode(name) ?? null;
      if (!bone) continue;
      this.bones.set(name, bone);
      this.rest.set(name, bone.quaternion.clone());
    }

    const hips = this.bones.get('hips');
    this.hipRestY = hips?.position.y ?? 0;
    this.hipRestX = hips?.position.x ?? 0;
    this.hipRestZ = hips?.position.z ?? 0;

    // Measure the leg rather than assuming it. `hipAmplitude` inverts the
    // step-length relationship using this, so a mis-measured leg is a
    // mis-matched stride — and the whole point of deriving amplitude is that
    // swapping in a character of a different height still walks correctly.
    const thigh = this.bones.get('leftUpperLeg');
    const shin = this.bones.get('leftLowerLeg');
    const ankle = this.bones.get('leftFoot');
    const toes = this.bones.get('leftToes');
    if (thigh && shin && ankle) {
      vrm.scene.updateWorldMatrix(true, true);
      thigh.getWorldPosition(_bonePos);
      shin.getWorldPosition(_kneePos);
      ankle.getWorldPosition(_footPos);
      const upper = _bonePos.distanceTo(_kneePos);
      const lower = _kneePos.distanceTo(_footPos);
      if (upper > 0.05 && lower > 0.05) {
        this.foot.thighLength = upper;
        this.foot.shinLength = lower;
        this.legLength = upper + lower;
      }
      if (toes) {
        toes.getWorldPosition(_toePos);
        const span = _footPos.distanceTo(_toePos);
        if (span > 0.02) {
          this.foot.toeLength = span;
          // Roughly half the forefoot again, behind the ankle.
          this.foot.heelLength = span * 0.45;
        }
      }
    }

    // Eyes track a target we move to the camera each frame. VRM look-at drives
    // the eye bones, so she actually meets your gaze rather than staring
    // through you — the cheapest possible "there is someone in there".
    vrm.scene.add(this.lookTarget);
    if (vrm.lookAt) vrm.lookAt.target = this.lookTarget;

    // The hair and the cloth's spring bones run in a frame of their own
    // (updateSprings); their rest state is taken again in it.
    if (vrm.springBoneManager) {
      for (const joint of vrm.springBoneManager.joints) joint.center = this.springCentre;
      vrm.springBoneManager.setInitState();
    }

    vrm.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const withColour = material as THREE.Material & { color?: THREE.Color };
        if (withColour.color && !this.baseColours.has(material)) {
          this.baseColours.set(material, withColour.color.clone());
        }
      }
    });

    this.definition = {
      id: 'aria_vrm',
      displayName,
      height,
      source: { kind: 'gltf', url: 'assets/characters/aria.vrm' },
      notes: {
        origin: 'VRoid Studio export (VRM 0.0).',
        animation: 'No clips in the file; locomotion, face and gaze are all generated.',
      },
    };
  }

  static async load(url: string, displayName = 'Aria Chen', motion?: VrmMotion): Promise<VrmCharacter | null> {
    try {
      const loader = new GLTFLoader();
      loader.register((parser) => new VRMLoaderPlugin(parser));

      const gltf = await loader.loadAsync(url);
      const vrm = gltf.userData.vrm as VRM | undefined;
      if (!vrm) {
        console.warn(`[VRM] ${url} loaded but contains no VRM extension`);
        return null;
      }

      VRMUtils.rotateVRM0(vrm);
      // Only the optimisation that does not rewrite skin weights.
      // `combineSkeletons` and `removeUnnecessaryVertices` shredded the arms.
      VRMUtils.combineMorphs(vrm);

      vrm.scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        // Tens of thousands of triangles; the shadow pass roughly doubled its
        // cost for a ground silhouette nobody looks at.
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        // Skinned bounds go stale as bones move.
        mesh.frustumCulled = false;
      });

      // In the burgundy and brown she likes, painted over the model's own
      // textures (entities/outfit).
      dressAria(vrm.scene);

      _box.setFromObject(vrm.scene);
      _box.getSize(_size);

      const character = new VrmCharacter(vrm, displayName, _size.y || 1.65);
      if (motion) await character.attachMotion(motion);
      return character;
    } catch (error) {
      console.warn(`[VRM] could not load ${url}`, error);
      return null;
    }
  }

  /**
   * Play captured clips instead of the generated gait.
   *
   * The clips come from another skeleton (Meshy's, recorded performers) and
   * are retargeted once, here, onto the normalized rig. If anything about
   * that fails she keeps the procedural gait, which is complete on its own.
   */
  private async attachMotion(motion: VrmMotion): Promise<void> {
    try {
      const gltf = await new GLTFLoader().loadAsync(motion.url);
      const role = new Map<string, ClipName>();
      for (const [ours, theirs] of Object.entries(motion.clips)) {
        if (theirs && !role.has(theirs)) role.set(theirs, ours as ClipName);
      }
      const named = (set: ReadonlySet<ClipName>): Set<string> =>
        new Set([...role].filter(([, clip]) => set.has(clip)).map(([name]) => name));

      const clips = retargetToVrm(gltf.scene, gltf.animations, this.vrm, {
        gaits: named(WALKING_CLIPS),
        airborne: named(AIRBORNE_CLIPS),
      });
      if (clips.size === 0) return;

      this.definition = {
        ...this.definition,
        clips: motion.clips,
        ...(motion.fallback ? { fallback: motion.fallback } : {}),
        notes: {
          ...this.definition.notes,
          animation: `Captured clips from ${motion.url}, retargeted onto the normalized rig; fingers, face and gaze generated.`,
        },
      };
      const mixer = new THREE.AnimationMixer(this.vrm.scene);
      const jumpName = motion.clips.jump_start;
      const jumpClip = jumpName ? clips.get(jumpName) : undefined;
      this.captured = {
        mixer,
        clips,
        resolver: new ClipResolver(this.definition, new Set(clips.keys())),
        jump: jumpClip?.flight ? { action: mixer.clipAction(jumpClip.clip), ...jumpClip.flight } : null,
        action: null,
        source: '',
        role: 'idle',
      };
      this.playCaptured(this.captured, this.clip, true);
    } catch (error) {
      console.warn('[VRM] captured motion unavailable; using the generated gait', error);
      this.captured = null;
    }
  }

  /** True when captured clips drive the body. */
  get usesCapturedMotion(): boolean {
    return this.captured !== null;
  }

  /** A retargeted clip by its source name, for tooling. */
  capturedClip(name: string): RetargetedClip | undefined {
    return this.captured?.clips.get(name);
  }

  get height(): number {
    return this.definition.height;
  }

  play(clip: ClipName, restart = false): void {
    if (this.clip === clip && !restart) return;
    this.clip = clip;
    this.clipTime = 0;
    this.carrying = clip.startsWith('carry') || clip === 'handoff';
    this.pose = POSES[CLIP_POSE[clip] ?? 'idle'] ?? POSES.idle!;

    // Scale the absorb to the drop that caused it, then clear the meter.
    if (clip === 'land') {
      this.landForce = Math.max(0.25, Math.min(1, this.fallSpeed / 9));
      this.fallSpeed = 0;
    }

    // Landing hard and completing a delivery both deserve a face.
    if (clip === 'land') this.setExpression('relaxed', 0.5);
    if (clip === 'celebrate' || clip === 'emote_cheer') this.setExpression('happy', 2.2);
    if (clip === 'handoff') this.setExpression('happy', 1.6);

    if (this.captured) this.playCaptured(this.captured, clip, restart);
  }

  /**
   * Choose the captured clip for a canonical one.
   *
   * The jump is played in parts around the controller's arc, because the
   * controller does the real jump and its airtime is never the clip's: from
   * take-off (not the crouch before it — she is already rising), held just
   * before touchdown for as long as she stays up, and resumed from touchdown
   * when she lands, so the absorb happens when her feet actually meet the
   * ground. Stepping off a ledge joins the same clip on the way down.
   */
  private playCaptured(motion: Captured, clip: ClipName, restart: boolean): void {
    const jump = motion.jump;
    if (jump && (clip === 'jump_start' || clip === 'fall' || clip === 'land')) {
      const inAir =
        motion.action === jump.action && (motion.role === 'jump_start' || motion.role === 'fall');
      if (clip === 'land') {
        if (!inAir) {
          this.playResolved(motion, 'land', false);
          return;
        }
        jump.action.paused = false;
        jump.action.time = Math.max(jump.action.time, jump.touchdown);
      } else if (!inAir || (restart && clip === 'jump_start')) {
        const takeoff = clip === 'jump_start';
        const from = takeoff ? Math.max(0, jump.takeoff - 0.08) : Math.max(0, jump.touchdown - 0.3);
        this.fadeTo(motion, jump.action, from, false, takeoff ? 0.1 : FADE);
      }
      motion.source = jump.action.getClip().name;
      motion.role = clip;
      return;
    }
    this.playResolved(motion, clip, restart);
  }

  private playResolved(motion: Captured, clip: ClipName, restart: boolean): void {
    const resolved = motion.resolver.resolve(clip);
    const entry = resolved ? motion.clips.get(resolved.sourceName) : undefined;
    if (!resolved || !entry) return;
    const action = motion.mixer.clipAction(entry.clip);
    if (action !== motion.action || restart) {
      this.fadeTo(motion, action, 0, LOOPING_CLIPS.has(resolved.via), FADE);
    }
    motion.source = resolved.sourceName;
    motion.role = resolved.via;
  }

  private fadeTo(
    motion: Captured,
    action: THREE.AnimationAction,
    from: number,
    loops: boolean,
    fade: number,
  ): void {
    action.reset();
    action.setLoop(loops ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !loops;
    action.timeScale = 1;
    action.time = from;
    action.play();
    const previous = motion.action;
    if (previous && previous !== action) previous.crossFadeTo(action, fade, false);
    motion.action = action;
  }

  /** Trigger a facial expression for `hold` seconds. */
  setExpression(name: 'neutral' | 'happy' | 'relaxed' | 'sad', hold = 1.5): void {
    this.expression = name;
    this.expressionHold = hold;
  }

  /** Feed the rig this frame's real motion. See `gait.ts` for why it matters. */
  setLocomotion(sample: LocomotionSample): void {
    this.motion = sample;
  }

  update(dt: number): void {
    this.clipTime += dt;
    this.lastDt = dt;

    if (this.captured) this.updateCaptured(dt, this.captured);
    else this.updateGenerated(dt);

    this.posePetting(dt);
    this.updateFace(dt);

    // Everything the VRM needs, the spring bones last (updateSprings).
    this.vrm.humanoid?.update();
    this.vrm.expressionManager?.update();
    this.vrm.lookAt?.update(dt);
    this.updateSprings(dt);
    // MToon copies its alpha cutoff into the shader only here. Skipping it
    // (with the rest of `vrm.update`) left every cut-out drawn: the clipped
    // edges of the top rendered black below its hem and round the armholes,
    // invisible on a navy top and glaring on a white one.
    for (const material of this.vrm.materials ?? []) {
      (material as THREE.Material & { update?: (delta: number) => void }).update?.(dt);
    }
  }

  /**
   * Captured clips drive the body.
   *
   * Walks and runs play at the rate the body is actually covering ground, so
   * the planted foot stays planted (each clip's own speed was measured from
   * its feet, see `retarget.ts`). The jump holds its reach for the ground for
   * as long as the real arc lasts.
   */
  private updateCaptured(dt: number, motion: Captured): void {
    const m = this.motion;
    this.speed = damp(this.speed, m.grounded ? m.speed : 0, 9, dt);
    const action = motion.action;

    const native = WALKING_CLIPS.has(motion.role) ? motion.clips.get(motion.source)?.groundSpeed : undefined;
    if (action && native) {
      const scale = this.object3D.getWorldScale(_scale).x || 1;
      action.timeScale = THREE.MathUtils.clamp(this.speed / (native * scale), 0.55, 1.9);
    }

    const jump = motion.jump;
    if (jump && action === jump.action && motion.role !== 'land') {
      action.paused = !m.grounded && action.time >= jump.touchdown - 0.06;
    }

    motion.mixer.update(dt);
    this.poseFingers(Math.min(1, this.speed / 4.6));
  }

  /** The generated gait: legs, arms, spine and pelvis from measured motion. */
  private updateGenerated(dt: number): void {
    const rate = 9;
    const c = this.current;
    const p = this.pose;
    // The pose table no longer owns the gait — `stride`, `legSwing` and
    // `armSwing` are measured from the body now. What it still owns is
    // everything that is a *stance* rather than a cycle: elbow bend, torso
    // lean, shoulder lift. Those are what makes a glide look like a glide.
    c.elbow = damp(c.elbow, p.elbow, rate, dt);
    c.lean = damp(c.lean, p.lean, rate, dt);
    c.bob = damp(c.bob, p.bob, rate, dt);
    c.shoulder = damp(c.shoulder, p.shoulder, rate, dt);

    const m = this.motion;

    // Gliding is an authored stance, not a fall, so it opts out of the
    // velocity-driven air pose entirely.
    const gliding = this.clip === 'glide' || this.clip === 'glide_in';
    this.airborne = damp(this.airborne, !m.grounded && !gliding ? 1 : 0, 11, dt);
    if (!m.grounded) this.fallSpeed = Math.max(this.fallSpeed, -m.verticalSpeed);

    // ── cadence ──
    //
    // Advance by distance travelled. This is the whole fix for sliding feet:
    // one stride now covers exactly one stride's worth of ground at any speed,
    // including through acceleration.
    //
    // Phase uses the *raw* speed, deliberately: it is an integral, so noise
    // averages out of it and damping here would lose ground-lock.
    if (m.grounded) this.phase = wrapPhase(this.phase + phaseAdvance(m.speed, dt));

    // Everything that shapes the *pose* uses a smoothed speed instead.
    //
    // This is what stopped the shaking. `planarSpeed` comes off a fixed-timestep
    // controller, so between physics ticks it is a held value that jumps, and
    // capsule depenetration makes it noisy tick to tick anyway. Feeding that
    // straight into leg amplitude and pelvis height put the noise directly into
    // her limbs — every frame the stride length and hip height twitched, and she
    // visibly trembled while walking. A pose is a shape, not a measurement; it
    // wants the trend, not the sample.
    this.speed = damp(this.speed, m.grounded ? m.speed : 0, 9, dt);
    const speed = this.speed;

    // Coming to a stop, settle onto the nearer double-support moment rather
    // than fading out mid-swing with one leg hanging.
    if (m.grounded && speed < 0.4) {
      this.phase = damp(this.phase, nearestFootfall(this.phase), 7, dt);
    }

    // Effort fades the cycle out at a crawl. Below 0.6 m/s the residual slide
    // is a few centimetres a second, which nobody can see; above it the legs
    // are geometrically locked to the ground.
    const wanted = m.grounded ? Math.min(1, speed / 0.6) : 0;
    this.effort = damp(this.effort, wanted, 12, dt);

    // Amplitude is derived from the ground the foot has to cover, not read
    // from a table, so reach and cadence always agree — and the same code
    // fits a character of any height.
    this.stance = stanceFraction(speed);
    this.legAmp = hipAmplitude(stanceTravel(speed), this.legLength) * this.effort;
    // Arm swing is smaller than it looks like it should be. Most of the
    // apparent reach of a swinging arm is the elbow, not the shoulder, and
    // driving the shoulder hard instead gives the straight-armed march the
    // first pass had.
    const armAmp = 0.17 + 0.28 * Math.min(1, speed / 5.2);

    this.trackTurn(dt);
    this.poseLegs(this.legAmp, this.effort, this.stance);
    this.poseArms(armAmp * this.effort, c);
    this.poseSpine(c, this.effort);
    this.poseLanding();
  }

  /**
   * Legs: the ground cycle and the air pose, blended by how airborne she is.
   *
   * The sole is kept level by countering the accumulated chain rotation
   * (`-thigh - knee`) before the ankle's own action is added on top. Without
   * that the foot pivots rigidly with the shin and the character skates.
   */
  private poseLegs(legAmp: number, gaitWeight: number, stance: number): void {
    const air = airPose(this.motion.verticalSpeed);
    const a = this.airborne;

    const leg = (side: 'left' | 'right', offset: number, lead: number): void => {
      const g = legPose(this.phase + offset, legAmp, stance);

      let thigh = g.thigh;
      let knee = g.knee;
      let ankle = g.ankle;

      if (a > 0.001) {
        // Tuck under the body at the apex, reach for the ground on the way
        // down — and let one leg lead, because two legs doing exactly the same
        // thing is what makes a jump read as a mannequin being lifted.
        const airThigh = air.tuck * 0.9 + air.reach * (0.35 + lead * 0.3);
        const airKnee = air.tuck * 1.3 + air.reach * (0.35 - lead * 0.2);
        const airAnkle = air.tuck * 0.2 - air.reach * 0.35;

        thigh = thigh + (airThigh - thigh) * a;
        knee = knee + (airKnee - knee) * a;
        ankle = ankle + (airAnkle - ankle) * a;
      }

      // Pitch accumulated down the chain by the time it reaches the ankle.
      // Cancelling it is what keeps the sole level through the stance instead
      // of pivoting rigidly with the shin.
      const chain = HIP * thigh + S * knee;

      this.rotate(`${side}UpperLeg` as BoneName, HIP * thigh, 0, 0);
      this.rotate(`${side}LowerLeg` as BoneName, S * knee, 0, 0);
      this.rotate(`${side}Foot` as BoneName, -chain + S * ankle, 0, 0);
      // Toes only articulate for the toe-off push, and only on the ground.
      this.rotate(`${side}Toes` as BoneName, S * Math.max(0, ankle) * 0.7 * gaitWeight, 0, 0);
    };

    leg('left', 0, 1);
    leg('right', 0.5, -1);
  }

  /**
   * Arms, swinging from a lowered rest.
   *
   * Identity for a VRM humanoid is a T-pose, so "no rotation" means arms
   * straight out — everything here is relative to a 72° drop. The elbow bends
   * *more* on the forward swing than the back, which is what real arms do and
   * is most of the difference between a swing and a pendulum.
   */
  private poseArms(armAmp: number, c: Pose): void {
    const armIn = 0.12;
    const air = airPose(this.motion.verticalSpeed);
    const a = this.airborne;

    // How much of a run this is. Drives the elbow, which is the whole tell.
    const run = Math.min(1, this.speed / 4.6);

    const arm = (side: 'left' | 'right', offset: number, sign: number): void => {
      const s = armSwing(this.phase + offset);
      let shoulderPitch = s * armAmp + c.shoulder;

      // The elbow is held rather than swung — but *gently*.
      //
      // A previous pass drove this to 1.45 rad at a run, reasoning from the
      // reference that a runner's elbow locks near a right angle. It does. The
      // reasoning was right and the result was a Naruto run: arms rigid and
      // trailing straight out behind her.
      //
      // The reason is that the elbow rotates about the *lower arm's* local X,
      // and the upper arm has already been swung ~72° about Z to bring it down
      // from the T-pose. The child inherits that rotated frame, so a large
      // "fold" no longer maps to forward — it swings the forearm out and back.
      // Small angles stay close enough to the intent to read correctly; large
      // ones do not, and no amount of sign-flipping fixes that.
      //
      // Doing this properly needs the fold applied about the elbow's true hinge
      // axis rather than a Euler triple. Until then it stays modest.
      const held = c.elbow - 0.4 * run;
      let bend = held - Math.max(0, -s) * armAmp * 0.5;

      let out = ARM_DOWN + armIn;

      if (a > 0.001) {
        // Leaving the ground, the arms trail back and down behind the leap.
        // Coming down, they come *out to the sides* to balance.
        //
        // The `z` term is what actually raises an arm — pitch alone only
        // swings it fore and aft, so driving pitch forward to "lift" the arms
        // put them straight out in front like a sleepwalker, which is exactly
        // how the first jump read.
        const airPitch = 0.5 * air.rise - 0.12 * air.fall;
        const airBend = -0.3 - 0.4 * air.fall;
        const airOut = ARM_DOWN + armIn - 0.8 * air.fall - 0.18 * air.rise;
        shoulderPitch = shoulderPitch + (airPitch - shoulderPitch) * a;
        bend = bend + (airBend - bend) * a;
        out = out + (airOut - out) * a;
      }

      this.rotate(`${side}UpperArm` as BoneName, S * shoulderPitch, 0, sign * out);

      // The elbow hinges about the forearm's local **Y**, not X.
      //
      // This is why every previous attempt at a real elbow came out wrong. The
      // shoulder gets away with X because `rotate` builds an XYZ Euler and
      // three composes those as R = Rx·Ry·Rz — Z is applied *first*, so `out`
      // has already swung the arm down out of the T-pose by the time the X term
      // acts on it, and X then reads as a fore-aft swing.
      //
      // The forearm inherits that rotated frame, and its local X now points
      // straight **along** the arm. Rotating about it does not flex the elbow
      // at all; it twists the forearm along its own length. That is what the
      // 1.45 rad "right angle" from the reference actually did, and why it
      // produced a rigid Naruto pose instead of a fold.
      //
      // Y is the axis perpendicular to both, so it is the hinge. Mirrored per
      // side, because the two elbows fold towards each other.
      this.rotate(`${side}LowerArm` as BoneName, 0, sign * bend, 0);
      // A relaxed wrist, following the forearm a beat late — same axis.
      this.rotate(`${side}Hand` as BoneName, 0, sign * bend * 0.25, 0);
    };

    // The left arm swings against the left leg, so it shares its phase.
    arm('left', 0, 1);
    arm('right', 0.5, -1);

    this.poseFingers(run);

    // Carrying: the right arm comes forward and up to cradle the parcel.
    if (this.carrying) {
      this.rotate('rightUpperArm', S * -1.0, 0, -ARM_DOWN * 0.72);
      this.rotate('rightLowerArm', S * -0.95, 0, 0);
      this.rotate('rightHand', S * -0.2, 0, 0);
    }
  }

  /**
   * Hands.
   *
   * Nobody walks with their fingers straight. A relaxed hand rests with a
   * gentle curl that deepens as you speed up — by a run it is a loose fist —
   * and the joints do not curl equally: the knuckle leads, the middle joint
   * follows hardest, the fingertip trails. Curling all three by the same
   * amount gives the claw that stock rigs are famous for.
   *
   * The carrying hand closes further, around something with a size. That is
   * the difference between holding a lumen and having one stuck to your palm.
   *
   * Fingers hinge about **Y**, for the same reason the elbow does: they
   * inherit the arm's rotated frame, where local X runs along the limb. See
   * the note in `poseArms`.
   */
  private poseFingers(run: number): void {
    // A little life even at a standstill, so they are never perfectly still.
    const breathe = Math.sin(this.clipTime * 1.1) * 0.02;

    for (const side of ['left', 'right'] as const) {
      const sign = side === 'left' ? 1 : -1;

      // Relaxed at rest, firmer at a run.
      let curl = 0.28 + 0.34 * run + breathe;
      let spread = 0.05;

      // The carrying hand wraps a lumen; the other stays relaxed.
      if (this.carrying && side === 'right') {
        curl = 0.62;
        spread = 0.16;
      }

      FINGERS.forEach((finger, index) => {
        // Little finger curls most, index least — the natural cascade across
        // the hand that makes a relaxed fist look relaxed.
        const across = 1 + index * 0.13;
        // Knuckle, middle, tip. The middle joint does most of the work.
        const perJoint = [0.85, 1.15, 0.7];

        JOINTS.forEach((joint, j) => {
          this.rotate(
            `${side}${finger}${joint}` as BoneName,
            0,
            sign * curl * across * (perJoint[j] ?? 1),
            // Only the knuckle fans; the joints beyond it cannot.
            j === 0 ? sign * spread * (index - 1.5) * 0.5 : 0,
          );
        });
      });

      // The thumb opposes rather than curls, so it gets its own, smaller pose
      // on a different axis — flattening it into the finger loop is what makes
      // a hand look like a mitten.
      const thumb = curl * 0.5;
      this.rotate(`${side}ThumbMetacarpal` as BoneName, 0, 0, -sign * (0.25 + thumb * 0.4));
      this.rotate(`${side}ThumbProximal` as BoneName, 0, sign * thumb * 0.7, 0);
      this.rotate(`${side}ThumbDistal` as BoneName, 0, sign * thumb * 0.6, 0);
    }
  }

  /**
   * Spine, pelvis and head.
   *
   * The three things that turn swinging limbs into a body: the pelvis rotates
   * with the stride, the chest counter-rotates against it, and the head stays
   * level while everything beneath it moves. Real walking is mostly this — the
   * legs are the least interesting part.
   */
  private poseSpine(c: Pose, gaitWeight: number): void {
    const shift = lateralShift(this.phase);
    const pelvisYaw = shift * 0.16 * gaitWeight;

    // Lean into speed on top of whatever the current stance asks for. A run
    // that stands as upright as a walk is the giveaway that the lean is a
    // constant rather than a response.
    // A runner is visibly pitched forward — it is what stops a sprint reading
    // as a brisk walk. 0.16 rad was barely 9°; the reference is nearer 18°.
    const speedLean = Math.min(1, this.speed / 5.2) * 0.32 * (1 - this.airborne);
    const lean = c.lean + speedLean;

    this.rotate('hips', 0, pelvisYaw, this.bank * 0.35);
    this.rotate('spine', S * lean * 0.35, -pelvisYaw * 0.5, this.bank * 0.3);
    this.rotate('chest', S * lean * 0.45, -pelvisYaw * 0.8, this.bank * 0.25);
    this.rotate('upperChest', S * lean * 0.2, -pelvisYaw * 0.4, 0);
    // Head counter-rotates the whole chain, so the gaze stays forward and
    // steady rather than swaying with the shoulders, and tips into the turn.
    this.rotate('neck', S * -lean * 0.5, pelvisYaw * 0.6 + this.bank * 0.5, -this.bank * 0.25);

    const hips = this.bones.get('hips');
    if (!hips) return;

    // Put the pelvis where the legs need it, rather than on a decorative sine.
    // This is what makes the feet actually reach the floor at full stride, and
    // the rise and fall it produces is the real one — see `hipDrop`.
    // Follow the leg geometry, but not instantaneously.
    //
    // The solution is continuous and still very *steep* around contact: at a
    // brisk walk the pelvis covers its whole vertical range in a few frames,
    // which measured as a 2.5 cm move between two consecutive frames and reads
    // as a jolt rather than a bob. A body has mass and lags its own legs, so a
    // damped follow is both smoother and more truthful. 16/s keeps the real
    // bob and loses the spike.
    const drop = hipDrop(this.phase, this.legAmp, this.stance, this.foot);
    this.hipSink = damp(this.hipSink, drop, 16, this.lastDt);
    hips.position.y =
      this.hipRestY - this.hipSink * (1 - this.airborne) + c.bob * Math.max(0, 1 - gaitWeight);
    // Lateral weight shift toward the standing leg.
    hips.position.x = this.hipRestX + shift * 0.026 * gaitWeight;
    // Only the crouch moves the pelvis fore and aft, and it blends from here.
    hips.position.z = this.hipRestZ;
  }

  /**
   * Measure how fast she is turning, for the bank.
   *
   * Taken from the root's own world orientation rather than plumbed in from the
   * controller: travelling forward on a sphere rotates the body about its right
   * axis, so the component about its *up* axis is genuine steering and nothing
   * else. Leaning into a turn is a small thing that reads as weight.
   */
  private trackTurn(dt: number): void {
    this.object3D.getWorldQuaternion(_worldQuat);
    _forward.set(0, 0, 1).applyQuaternion(_worldQuat);
    _localUp.set(0, 1, 0).applyQuaternion(_worldQuat);

    let rate = 0;
    if (this.hasPrevForward && dt > 1e-5) {
      _cross.copy(this.prevForward).cross(_forward);
      rate = Math.atan2(_cross.dot(_localUp), this.prevForward.dot(_forward)) / dt;
    }
    this.prevForward.copy(_forward);
    this.hasPrevForward = true;

    // Only bank when actually travelling — spinning on the spot should not
    // tip her over.
    const wanted = Math.max(-0.35, Math.min(0.35, rate * 0.12)) * this.effort;
    this.bank = damp(this.bank, wanted, 6, dt);
  }

  /**
   * The landing absorb.
   *
   * Everything else about being in the air is now a function of vertical
   * velocity (see `airPose`), which is why the jump no longer plays the same
   * canned arc whether you hopped off a kerb or fell off a cliff. But the
   * absorb *is* genuinely a timed event — it starts at the instant of contact
   * and recovers over about a third of a second — so this one stays on a clock.
   *
   * Its strength scales with how hard she hit. A gentle step down should not
   * play the same crumple as a long drop; that mismatch is most of what made
   * landings look wrong even once the arc was right.
   */
  /**
   * Crouching down to pet something.
   *
   * The first version of petting moved the cat, threw some motes and set a
   * facial expression — and from behind, which is where the camera lives, none
   * of that was the *player*. She stood bolt upright while a cat wobbled. The
   * body has to commit, or the interaction reads as a number changing.
   *
   * Four things at once, because a crouch is not one joint: the knees fold, the
   * hips drop and rock back over the heels, the spine folds forward, and the
   * near arm reaches out and down. Do only the knees and she squats like a
   * gym instructor; do only the spine and she bows.
   *
   * Eased in and out on a half-sine so there is no snap at either end, and
   * scaled by `weight` so it layers *over* whatever the gait was doing rather
   * than replacing it — she can be petting while still settling from a walk.
   */
  private posePetting(dt: number): void {
    if (this.petTime <= 0) return;
    this.petTime = Math.max(0, this.petTime - dt);

    const t = 1 - this.petTime / PET_ANIM_SECONDS;
    // Rise, hold, fall. The hold is what makes it look deliberate rather than
    // like a flinch.
    const weight =
      t < 0.25
        ? Math.sin((t / 0.25) * Math.PI * 0.5)
        : t < 0.7
          ? 1
          : Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5);

    // The full crouch, blended in by `weight` from whatever the body was
    // already doing — the generated gait or a captured idle alike.
    const w = weight;
    const knee = 1.15;
    const thigh = 0.95;
    const chain = HIP * thigh + S * knee;

    for (const side of ['left', 'right'] as const) {
      this.blend(`${side}UpperLeg` as BoneName, HIP * thigh, 0, 0, w);
      this.blend(`${side}LowerLeg` as BoneName, S * knee, 0, 0, w);
      // Sole stays flat: she is crouching, not standing on her toes.
      this.blend(`${side}Foot` as BoneName, -chain, 0, 0, w);
    }

    const hips = this.bones.get('hips');
    if (hips) {
      // Down, and back over the heels — a crouch that only goes down looks
      // like the floor moved.
      hips.position.y += (this.hipRestY - 0.42 - hips.position.y) * w;
      hips.position.z += (this.hipRestZ - 0.12 - hips.position.z) * w;
    }

    this.blend('hips', 0, 0, 0, w);
    this.blend('spine', S * 0.45, 0, 0, w);
    this.blend('chest', S * 0.22, 0, 0, w);
    this.blend('upperChest', 0, 0, 0, w);
    // Head stays down on the cat rather than following the spine's fold, which
    // is what makes her look *at* it.
    this.blend('neck', S * 0.3, 0, 0, w);

    // The reaching arm. Forward and down, elbow softened.
    //
    // **Elbow sign is mirrored per side** — the left arm folds on negative Y and
    // the right on positive, which is why `poseArms` multiplies by `sign`.
    // Writing the numbers directly here got both of them backwards and folded
    // her forearms *outward*, which is exactly as bad as it sounds. Same trap as
    // the original elbow bug, one level down.
    const LEFT = 1;
    const RIGHT = -1;

    // `out` keeps its full value — *reducing* it lifts the arm sideways, which
    // is what turned the reach into a straight horizontal pole. Reaching is
    // pitch's job; `out` only ever decides how far from the ribs the arm hangs.
    // A hand reaching down to an animal comes forward and *in*, not out.
    const reach = ARM_DOWN + 0.12 + 0.2;
    this.blend('rightShoulder', 0, 0, 0, w);
    this.blend('rightUpperArm', S * -0.72, 0, -reach, w);
    // A real reach keeps a bend. A straight arm is a signpost.
    this.blend('rightLowerArm', 0, RIGHT * -0.75, 0, w);
    this.blend('rightHand', 0, RIGHT * -0.35, 0, w);

    // The other arm rests on the knee.
    this.blend('leftShoulder', 0, 0, 0, w);
    this.blend('leftUpperArm', S * -0.35, 0, ARM_DOWN + 0.12 + 0.15, w);
    this.blend('leftLowerArm', 0, LEFT * -0.9, 0, w);
    this.blend('leftHand', 0, 0, 0, w);
  }

  /**
   * Turn a bone toward a pose (a rotation against its rest, as `rotate`
   * takes) by `weight`, from wherever it is now.
   */
  private blend(name: BoneName, x: number, y: number, z: number, weight: number): void {
    const bone = this.bones.get(name);
    const rest = this.rest.get(name);
    if (!bone || !rest) return;
    _euler.set(x, y, z, 'XYZ');
    _target.copy(rest).multiply(_delta.setFromEuler(_euler));
    bone.quaternion.slerp(_target, weight);
  }

  /** Crouch down and reach out. Called when the player pets something. */
  petGesture(): void {
    this.petTime = PET_ANIM_SECONDS;
    this.setExpression('happy', PET_ANIM_SECONDS + 0.6);
  }

  private poseLanding(): void {
    if (this.clip !== 'land') return;

    const absorb = Math.max(0, 1 - this.clipTime * 3.2) * this.landForce;
    if (absorb <= 0.001) return;

    // Hips flex forward, knees fold, and the sole stays flat on the ground it
    // just hit — the same chain cancellation the walk uses.
    const thigh = 0.55 * absorb;
    const knee = 0.95 * absorb;
    const chain = HIP * thigh + S * knee;
    for (const side of ['left', 'right'] as const) {
      this.rotate(`${side}UpperLeg` as BoneName, HIP * thigh, 0, 0);
      this.rotate(`${side}LowerLeg` as BoneName, S * knee, 0, 0);
      this.rotate(`${side}Foot` as BoneName, -chain, 0, 0);
    }
    // Arms come forward and down to catch the weight.
    this.rotate('leftUpperArm', S * -0.35 * absorb, 0, ARM_DOWN + 0.12 - 0.25 * absorb);
    this.rotate('rightUpperArm', S * -0.35 * absorb, 0, -(ARM_DOWN + 0.12 - 0.25 * absorb));

    this.rotate('spine', S * 0.22 * absorb, 0, 0);

    const hips = this.bones.get('hips');
    if (hips) hips.position.y = this.hipRestY - 0.11 * absorb;
  }

  /**
   * Blinking and expression.
   *
   * Blinking is the single highest-value animation in any character: a face
   * that never blinks reads as dead within about four seconds, and it costs one
   * timer and one blendshape.
   */
  private updateFace(dt: number): void {
    const expressions = this.vrm.expressionManager;
    if (!expressions) return;

    // ── blink ──
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      // Randomised, and occasionally a double blink — a metronome reads as a
      // tic rather than as breathing.
      this.blinkTimer = 1.8 + Math.random() * 4;
      this.blinkValue = 1;
    }
    // Closing is fast, opening slower, which is how eyelids actually move.
    this.blinkValue = Math.max(0, this.blinkValue - dt * 7.5);
    expressions.setValue('blink', Math.min(1, this.blinkValue * 1.6));

    // ── emotion ──
    if (this.expressionHold > 0) {
      this.expressionHold -= dt;
      if (this.expressionHold <= 0) this.expression = 'neutral';
    }
    const target = this.expression === 'neutral' ? 0 : 1;
    this.expressionValue = damp(this.expressionValue, target, 6, dt);

    for (const name of ['happy', 'relaxed', 'sad'] as const) {
      expressions.setValue(name, this.expression === name ? this.expressionValue : 0);
    }
  }

  /** Point the gaze at the camera, so she looks at the player. */
  /**
   * The hair, on a planet.
   *
   * Spring bones assume one fixed "down" and a character that does not go
   * anywhere much. Here down points at the middle of a planet sixty metres
   * across, and she runs round it: with world down and world space, the
   * solver read her as being flung about and answered by throwing every
   * strand outward into a spiked crown (docs/20), so the hair was frozen.
   *
   * Two changes put it right. Down is her own down, every frame, not world
   * −y. And the joints are simulated in a frame of their own, which follows
   * her position a moment behind and never turns: running steadily round the
   * planet is no motion to the hair, while turning her head, starting,
   * stopping, a jump and a landing are, as they should be. A jump of more
   * than a couple of metres in a frame (a teleport) puts the hair back at
   * rest rather than letting it swing from where she was.
   */
  private updateSprings(dt: number): void {
    const springs = this.vrm.springBoneManager;
    if (!springs) return;
    const root = this.vrm.scene;
    root.updateWorldMatrix(true, false);
    _springAt.setFromMatrixPosition(root.matrixWorld);
    const centre = this.springCentre;
    const jumped = !this.springsPlaced || centre.position.distanceToSquared(_springAt) > 4;
    if (jumped) centre.position.copy(_springAt);
    else centre.position.lerp(_springAt, 1 - Math.exp(-Math.max(dt, 0) / SPRING_LAG));
    centre.updateMatrixWorld(true);

    _springDown.set(0, -1, 0).transformDirection(root.matrixWorld);
    for (const joint of springs.joints) joint.settings.gravityDir.copy(_springDown);

    if (jumped) {
      springs.reset();
      this.springsPlaced = true;
      return;
    }
    // A long frame (a hitch, a tab coming back) is not a long push.
    springs.update(Math.min(dt, 1 / 30));
  }

  lateUpdate(camera: THREE.Camera): void {
    camera.getWorldPosition(_camPos);
    this.lookTarget.parent?.worldToLocal(_camPos);
    this.lookTarget.position.copy(_camPos);
  }

  getSocket(name: string): THREE.Object3D | null {
    if (name !== 'hand_R') return null;
    return this.vrm.humanoid?.getNormalizedBoneNode('rightHand') ?? null;
  }

  /** Current gait phase in turns, for tooling. */
  get gaitPhase(): number {
    return this.phase;
  }

  /**
   * A posed bone, for tooling.
   *
   * `tools/gait-preview.html` measures foot travel through stance to prove the
   * feet are not sliding — a thing screenshots cannot show and unit tests
   * cannot reach, because it needs a real skeleton. Read-only by nature: the
   * caller gets the node the rig already poses, and posing it back would simply
   * be overwritten next frame.
   */
  getBone(name: string): THREE.Object3D | null {
    return this.bones.get(name as BoneName) ?? null;
  }

  setTint(colour: THREE.Color): void {
    for (const [material, base] of this.baseColours) {
      const withColour = material as THREE.Material & { color?: THREE.Color };
      withColour.color?.copy(base).lerp(colour, 0.14);
    }
  }

  dispose(): void {
    VRMUtils.deepDispose(this.vrm.scene);
  }

  /** Apply a rotation as a delta against the bone's captured rest pose. */
  private rotate(name: BoneName, x: number, y: number, z: number): void {
    const bone = this.bones.get(name);
    const rest = this.rest.get(name);
    if (!bone || !rest) return;

    _euler.set(x, y, z, 'XYZ');
    _delta.setFromEuler(_euler);
    bone.quaternion.copy(rest).multiply(_delta);
  }
}
