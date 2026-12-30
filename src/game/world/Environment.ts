import * as THREE from 'three';
import { atmosphereUniforms } from '@engine/render/Atmosphere';
import { PLANET_RADIUS, SEA_LEVEL_RADIUS } from '@config/constants';
import { Skydome, type SkyState } from './Skydome';
import type { WeatherState } from './Weather';
import { carryTangent } from './skyFrame';
import {
  LIGHT_HANDOVER,
  SKY_HANDOVER,
  START_HOUR,
  moonDirection,
  moonlight,
  skyLightStrength,
  starlight,
  sunDirection,
  sunlight,
} from './DayCycle';

/**
 * One lighting mood: everything the environment blends between.
 *
 * Colours are authored as sRGB hex, the way an artist picks them, and blended
 * in linear space by three.
 */
interface Mood {
  zenith: string;
  mid: string;
  horizon: string;
  /** Far air. Also the fog colour, so it must sit inside the sky's range. */
  haze: string;
  /** Low mist over water and in hollows. */
  mist: string;
  /** Bounce from below, for the environment capture. */
  ground: string;
  /**
   * The sun's light, and the colour of its glow in the sky. After sunset it
   * is the afterglow only (direct light is gone by then, see `sunlight`);
   * at night it is black: the moon's light is its own (`MOON`).
   */
  sun: string;
  /** Direct light, in lux-ish three units. */
  sunIntensity: number;
  /** In-scattering toward the sun, sky and fog alike. */
  glow: number;
  hazeDensity: number;
  mistDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** Scale on the sky-captured image-based lighting. */
  envIntensity: number;
  cloudCover: number;
  cloudLit: string;
  cloudShade: string;
  fujiRock: string;
  fujiSnow: string;
  ridgeFar: string;
  ridgeNear: string;
  mistBand: string;
  lowland: string;
  /** 0..1, how much air stands in front of the far country. */
  farHaze: number;
}

/**
 * The planet as the player finds it: a quiet, clouded morning. Pale and cool
 * rather than grey — the valley has to be worth lighting, and a world that
 * opens in fog is a world nobody can see. The colour is held back, not the
 * visibility.
 */
const DORMANT: Mood = {
  zenith: '#5f8fc9',
  mid: '#9cc0e4',
  horizon: '#dbe8f1',
  haze: '#d3e0ea',
  mist: '#e3ebf0',
  ground: '#4a5a44',
  sun: '#fff4e2',
  sunIntensity: 1.75,
  glow: 0.3,
  hazeDensity: 0.0042,
  mistDensity: 0.012,
  hemiSky: '#c3d6ee',
  hemiGround: '#6f7d62',
  hemiIntensity: 0.95,
  envIntensity: 0.9,
  cloudCover: 0.62,
  cloudLit: '#f4f7fb',
  cloudShade: '#aebdd2',
  fujiRock: '#63759c',
  fujiSnow: '#f2f5fb',
  ridgeFar: '#8ea3c2',
  ridgeNear: '#5d7c7a',
  mistBand: '#e6edf3',
  lowland: '#b4c7c2',
  farHaze: 0.62,
};

/**
 * Every district lit: a summer afternoon out of a background painting. Deep
 * azure overhead, a pale horizon, cumulus with clean white tops and lilac
 * undersides.
 */
const AWAKE: Mood = {
  zenith: '#2468d2',
  mid: '#58a6f2',
  horizon: '#c8e8fa',
  haze: '#c4e2f4',
  mist: '#e8f3f8',
  ground: '#4f6a36',
  sun: '#fff0cf',
  sunIntensity: 2.25,
  glow: 0.55,
  hazeDensity: 0.0034,
  mistDensity: 0.006,
  hemiSky: '#bcd8ff',
  hemiGround: '#8a9a62',
  hemiIntensity: 0.92,
  envIntensity: 1.0,
  cloudCover: 0.48,
  cloudLit: '#ffffff',
  cloudShade: '#a8bbe6',
  fujiRock: '#4a63a8',
  fujiSnow: '#ffffff',
  ridgeFar: '#7d9fd6',
  ridgeNear: '#3f7f73',
  mistBand: '#eaf4fb',
  lowland: '#a9cdb8',
  farHaze: 0.46,
};

/**
 * The golden hour, morning and evening: a low sun, peach light on the snow,
 * violet in every shadow. The last delivery runs the day on to it, and the
 * festival starts.
 */
const GOLDEN: Mood = {
  zenith: '#3857a6',
  mid: '#b08fbc',
  horizon: '#ffc58f',
  haze: '#f7c79b',
  mist: '#f8dcc0',
  ground: '#5a5236',
  sun: '#ffbe7a',
  sunIntensity: 2.4,
  glow: 1.15,
  hazeDensity: 0.0046,
  mistDensity: 0.012,
  hemiSky: '#d9bfe0',
  hemiGround: '#8c7458',
  hemiIntensity: 0.88,
  envIntensity: 1.0,
  cloudCover: 0.44,
  cloudLit: '#ffe0b4',
  cloudShade: '#a987b4',
  fujiRock: '#5a4f8c',
  fujiSnow: '#ffd9c2',
  ridgeFar: '#8a78ae',
  ridgeNear: '#4f5878',
  mistBand: '#fbd7b6',
  lowland: '#c9a48f',
  farHaze: 0.5,
};

/**
 * The blue hour, a few degrees after sunset and before sunrise: the sky
 * deepening to indigo overhead, rose along the horizon where the sun went,
 * and nothing lit from any one side, so the clouds and the mountain are flat.
 * The light changes hands here (`SKY_HANDOVER`).
 */
const TWILIGHT: Mood = {
  zenith: '#1e2c66',
  mid: '#5560a0',
  horizon: '#d49aa6',
  haze: '#9488b4',
  mist: '#a59fc4',
  ground: '#2f2c36',
  sun: '#ff8a5c',
  sunIntensity: 1.6,
  glow: 1.0,
  hazeDensity: 0.0042,
  mistDensity: 0.011,
  hemiSky: '#8e92cc',
  hemiGround: '#3d3844',
  hemiIntensity: 1.05,
  envIntensity: 0.9,
  cloudCover: 0.42,
  cloudLit: '#d79aaa',
  cloudShade: '#8a7aa8',
  fujiRock: '#3c4178',
  fujiSnow: '#e9bccb',
  ridgeFar: '#6c6ba2',
  ridgeNear: '#353e5f',
  mistBand: '#b5a5c8',
  lowland: '#8e88aa',
  farHaze: 0.5,
};

/**
 * Night: deep blue, never black. A painted night is a blue picture with the
 * values held up, the lamps the only warm thing in it; one too dark to walk
 * through is a loading screen. The moon is the light (`MOON`), and the sky's
 * colour is most of what fills the shade.
 */
const NIGHT: Mood = {
  zenith: '#0b1532',
  mid: '#16285a',
  horizon: '#2e4a86',
  haze: '#25386a',
  mist: '#2e4274',
  ground: '#171f22',
  sun: '#000000',
  sunIntensity: 0,
  glow: 0.3,
  hazeDensity: 0.0036,
  mistDensity: 0.01,
  hemiSky: '#5a78c8',
  hemiGround: '#26303a',
  hemiIntensity: 1.1,
  envIntensity: 0.85,
  cloudCover: 0.4,
  cloudLit: '#5b6fa3',
  cloudShade: '#223057',
  fujiRock: '#202a52',
  fujiSnow: '#9eb1e2',
  ridgeFar: '#1e2c56',
  ridgeNear: '#121d30',
  mistBand: '#2d4072',
  lowland: '#1c2c44',
  farHaze: 0.45,
};

/** Moonlight: cool, and a fifth of the sun's, which is a great deal more than the real thing. */
const MOON = {
  light: new THREE.Color('#9db4f2'),
  intensity: 0.42,
  /** Its disk and the glow round it, in the sky. */
  sky: new THREE.Color('#e2e8ff'),
};

/**
 * Where on the way down (the sine of the sun's elevation) each mood is the
 * whole sky. Between them the moods blend; morning runs the same way up.
 */
const DAY_FROM = 0.42;
const GOLDEN_AT = 0.16;
const TWILIGHT_AT = SKY_HANDOVER;
const NIGHT_FROM = -0.28;

/**
 * How sharply mist thins with altitude, per metre. At 0.9 it is down to 40% a
 * metre above the water and gone by four: it lies *on* the lagoon and in the
 * hollows rather than hanging in front of everything.
 */
const MIST_FALLOFF = 0.9;
/**
 * How far the sun has to move before the sky is captured again as light:
 * the capture costs a few milliseconds, and the light it gives changes by
 * nothing the eye could find over a degree or two.
 */
const RECAPTURE_TURN = THREE.MathUtils.degToRad(2);
const RECAPTURE_RISE = 0.01;


/** What a lightning flash turns the sky toward: a pale, cold white. */
const FLASH_SKY = new THREE.Color('#dfe3f7');
export interface EnvironmentFrame {
  /** Where the player is — defines local up. */
  anchor: THREE.Vector3;
  camera: THREE.Camera;
  /** 0 = every district dark, 1 = all lit. */
  illumination: number;
  /** How far above the air the camera is, 0–1: it thins the haze between it and the ground. */
  aloft?: number;
  elapsed: number;
  /** Orbital menu shot: no fog, sun keyed from the camera. */
  menu: boolean;
  /** The hour of the day, 0–24 (`DayClock`). */
  hour: number;
  /** What the weather is doing (`Weather`); fair if absent. */
  weather?: WeatherState;
}

const _up = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _bitangent = new THREE.Vector3();
const _sunLocal = new THREE.Vector3();
const _moonLocal = new THREE.Vector3();
const _lightLocal = new THREE.Vector3();
const _menuOut = new THREE.Vector3();
const _menuSide = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _euler = new THREE.Euler();
const _a = new THREE.Color();
const _b = new THREE.Color();
const _grey = new THREE.Color();

/** Toward a grey of the same brightness, and dimmer: what an overcast does to a colour. */
function greyOut(colour: THREE.Color, amount: number, dim: number): void {
  const luma = colour.r * 0.2126 + colour.g * 0.7152 + colour.b * 0.0722;
  colour.lerp(_grey.setRGB(luma, luma, luma), amount).multiplyScalar(dim);
}

function blendColour(target: THREE.Color, from: string, to: string, t: number): THREE.Color {
  return target.set(from).lerp(_b.set(to), t);
}

/** A direction in the sky's frame (x mountain, y up, z its right) in world space, this frame. */
function toWorld(local: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  return out
    .copy(_tangent)
    .multiplyScalar(local.x)
    .addScaledVector(_up, local.y)
    .addScaledVector(_bitangent, local.z)
    .normalize();
}

/**
 * Sky, sun, air and the light they cast — one object, because they are one
 * thing. The sky colour *is* the ambient light; the sun in the sky *is* the
 * shadow-casting light; the haze in front of the hills *is* the colour of the
 * horizon behind them. Kept in separate places, those relationships drift and
 * the image stops agreeing with itself, which is most of what makes a render
 * look like a render.
 *
 * Image-based lighting is captured from the sky itself whenever the mood or
 * the sun has moved enough to show, in a canonical frame (local up = +Y), and
 * then *rotated* to the player's frame every frame via
 * `scene.environmentRotation`. Walking round the planet turns the whole sky
 * with you, so recapturing per step would be pure waste.
 *
 * The hour (`DayClock`) moves the sun and the moon and walks the moods from
 * day through the golden hour and the blue hour to night; how far the planet
 * is lit chooses which day — the pale dormant morning or the awake summer one.
 * One light casts the shadows: the sun's, handed to the moon after sunset at
 * a moment when both are dark (`LIGHT_HANDOVER`), so it never jumps.
 */
export class Environment {
  readonly sun: THREE.DirectionalLight;
  readonly ambient: THREE.HemisphereLight;
  readonly skydome: Skydome;

  private readonly fog = new THREE.Fog('#ffffff', 1, 1000);
  private readonly captureScene = new THREE.Scene();
  private readonly captureDome = new Skydome({ envMode: true, radius: 50 });
  private readonly pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private capturedAt = -1;
  private capturedCloud = 0;
  private readonly capturedSun = new THREE.Vector3();
  private captureClock = 0;

  private readonly state: SkyState = {
    up: new THREE.Vector3(0, 1, 0),
    tanA: new THREE.Vector3(1, 0, 0),
    tanB: new THREE.Vector3(0, 0, 1),
    sunDir: new THREE.Vector3(0, 1, 0),
    moonDir: new THREE.Vector3(0, -1, 0),
    lightDir: new THREE.Vector3(0, 1, 0),
    lightStrength: 1,
    fujiDir: new THREE.Vector3(1, 0, 0),
    sunColour: new THREE.Color(),
    moonColour: new THREE.Color(0, 0, 0),
    night: 0,
    glow: 0,
    zenith: new THREE.Color(),
    mid: new THREE.Color(),
    horizon: new THREE.Color(),
    haze: new THREE.Color(),
    ground: new THREE.Color(),
    cloudCover: 0.45,
    cloudLit: new THREE.Color(),
    cloudShade: new THREE.Color(),
    fujiRock: new THREE.Color(),
    fujiSnow: new THREE.Color(),
    ridgeFar: new THREE.Color(),
    ridgeNear: new THREE.Color(),
    mistBand: new THREE.Color(),
    lowland: new THREE.Color(),
    farHaze: 0.5,
    rainVeil: 0,
    mistVeil: 0,
    time: 0,
  };
  /**
   * The sky's frame: one axis in the ground plane, pointing at the mountain,
   * carried along with the player by parallel transport.
   *
   * It used to be rebuilt every frame from world +Y — a compass. A compass
   * needle turns relative to a walker who is going straight: at the village's
   * latitude by 1.7° for every metre walked east or west, and without limit
   * near the poles. The camera's heading is parallel-transported and does not
   * turn, so the sun, the clouds and the shadows slid sideways across the view
   * whenever she moved — thirteen degrees in three seconds of running. Now the
   * sky is carried the same way the camera is, and only turning the camera
   * turns it.
   */
  private readonly frameAxis = new THREE.Vector3();
  private readonly frameUp = new THREE.Vector3();
  private frameSet = false;
  private goldenLevel = 0;
  private height = 0.5;
  private darkness = 0;
  private hazeDensity = 0.01;
  private mistDensity = 0.04;
  private hemiIntensity = 0.3;
  private envIntensity = 1;
  private sunIntensity = 2;
  /** What the one shadow-casting light is giving: the sun's or the moon's. */
  private keyIntensity = 2;
  /** Lightning's light, fading (docs/41). */
  private flashLevel = 0;
  private readonly sunLightColour = new THREE.Color();

  constructor(
    private readonly scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    shadows: boolean,
    shadowMapSize: number,
  ) {
    this.skydome = new Skydome();
    scene.add(this.skydome.mesh);
    this.captureScene.add(this.captureDome.mesh);

    this.ambient = new THREE.HemisphereLight(0xbcd3f0, 0x55654a, 0.3);
    scene.add(this.ambient);

    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = shadows;
    if (shadows) {
      this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      const cam = this.sun.shadow.camera;
      cam.near = 1;
      cam.far = 180;
      cam.left = cam.bottom = -22;
      cam.right = cam.top = 22;
      cam.updateProjectionMatrix();
      // A low sun grazes the ground, which is where acne lives; the normal
      // offset does most of the work so the depth bias can stay small enough
      // not to detach shadows from the feet.
      this.sun.shadow.bias = -0.0002;
      this.sun.shadow.normalBias = 0.05;
      this.sun.shadow.radius = 3;
    }
    scene.add(this.sun, this.sun.target);

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.fog = this.fog;
    atmosphereUniforms.atmoSeaRadius.value = SEA_LEVEL_RADIUS;
  }

  /** How far into the golden hour the sky is, 0..1 (and back out into the blue hour). */
  get dawn(): number {
    return this.goldenLevel;
  }

  /** The sine of the sun's elevation: 1 overhead, 0 on the horizon, below 0 at night. */
  get sunHeight(): number {
    return this.height;
  }

  /**
   * 0 by day, 1 once it is dark: for the night grade, the windows and the
   * fireflies. Clouds hide the stars, not the dark, so this ignores them.
   */
  get night(): number {
    return this.darkness;
  }

  /** The current far-air colour, for anything that must match the horizon. */
  get hazeColour(): THREE.Color {
    return this.state.haze;
  }

  /** Unit vector toward the sun, world space. */
  get sunDirection(): THREE.Vector3 {
    return this.state.sunDir;
  }

  /** Unit vector along the ground toward the mountain, world space. */
  get landmarkDirection(): THREE.Vector3 {
    return this.state.fujiDir;
  }

  /**
   * Stand the mountain in a direction, as seen from `anchor`. Called when a
   * run begins, so the opening view is composed; after that the sky is only
   * ever carried, never turned.
   */
  resetFrame(anchor: THREE.Vector3, toward: THREE.Vector3): void {
    this.frameUp.copy(anchor).normalize();
    this.frameAxis.copy(toward).projectOnPlane(this.frameUp);
    if (this.frameAxis.lengthSq() < 1e-8) this.frameAxis.set(0, 1, 0).projectOnPlane(this.frameUp);
    if (this.frameAxis.lengthSq() < 1e-8) this.frameAxis.set(1, 0, 0).projectOnPlane(this.frameUp);
    this.frameAxis.normalize();
    this.frameSet = true;
  }

  /** Carry the sky's frame to a new local up without turning it. */
  private carryFrame(up: THREE.Vector3): void {
    if (!this.frameSet) {
      this.frameUp.copy(up);
      this.frameAxis.set(0, 1, 0).projectOnPlane(up);
      if (this.frameAxis.lengthSq() < 1e-8) this.frameAxis.set(1, 0, 0).projectOnPlane(up);
      this.frameAxis.normalize();
      this.frameSet = true;
      return;
    }
    carryTangent(this.frameAxis, this.frameUp, up);
    this.frameUp.copy(up);
  }

  /** Lightning: lift the sky and the light toward white, for a moment (docs/41). */
  flash(strength: number): void {
    this.flashLevel = Math.max(this.flashLevel, Math.min(1, strength));
  }

  update(frame: EnvironmentFrame, dt: number): void {
    // The orbital menu shot is always the morning: it is the box art.
    const hour = frame.menu ? START_HOUR : frame.hour;
    sunDirection(hour, _sunLocal);
    moonDirection(hour, _moonLocal);
    this.height = _sunLocal.y;
    const weather = frame.menu ? undefined : frame.weather;
    this.blendMood(frame.illumination, _sunLocal.y, weather);
    this.state.time = frame.elapsed;

    // Local frame at the player, carried rather than rebuilt (see frameAxis).
    // Right-handed (tangent × up = bitangent), because it doubles as a
    // rotation matrix below.
    _up.copy(frame.anchor).normalize();
    this.carryFrame(_up);
    _tangent.copy(this.frameAxis);
    _bitangent.crossVectors(_tangent, _up).normalize();
    this.state.fujiDir.copy(_tangent);

    // The sun and the moon in that frame, at the hour's places.
    const s = this.state;
    toWorld(_sunLocal, s.sunDir);
    toWorld(_moonLocal, s.moonDir);

    // The clouds and the mountain are lit from the sun's side by day and the
    // moon's by night, flat at the blue-hour handover between them.
    const moonUp = _moonLocal.y;
    const sunUp = _sunLocal.y;
    _lightLocal.copy(sunUp > SKY_HANDOVER ? _sunLocal : _moonLocal);
    toWorld(_lightLocal, s.lightDir);
    s.lightStrength = skyLightStrength(sunUp, moonUp);
    // A cloud deck hides the stars and the moon, and the moon's light.
    const overcast = weather?.cloud ?? 0;
    this.darkness = starlight(sunUp);
    s.night = this.darkness * (1 - overcast);
    // The moon comes out as the sun goes down.
    const moonShows =
      (1 - THREE.MathUtils.smoothstep(sunUp, -0.12, 0.08)) * THREE.MathUtils.smoothstep(moonUp, -0.03, 0.04);
    s.moonColour.copy(MOON.sky).multiplyScalar(moonShows * (1 - overcast));

    // One light casts the shadows: the sun's while it is up, the moon's
    // after. Both are dark at the handover.
    const byMoon = sunUp <= LIGHT_HANDOVER;
    if (byMoon) {
      this.keyIntensity = MOON.intensity * moonlight(sunUp, moonUp) * (1 - overcast * 0.85);
      this.sun.color.copy(MOON.light);
    } else {
      this.keyIntensity = this.sunIntensity * sunlight(sunUp);
      this.sun.color.copy(this.sunLightColour);
    }

    if (frame.menu) {
      this.keyFromCamera(frame.camera);
      this.keyIntensity = this.sunIntensity;
      this.sun.color.copy(this.sunLightColour);
    } else {
      const key = byMoon ? s.moonDir : s.sunDir;
      this.sun.position.copy(frame.anchor).addScaledVector(key, 80);
      this.sun.target.position.copy(frame.anchor);
    }
    this.sun.target.updateMatrixWorld();

    this.state.up.copy(_up);
    this.state.tanA.copy(_tangent);
    this.state.tanB.copy(_bitangent);
    // A flash fades in a fifth of a second, which is how long one is seen.
    this.flashLevel = frame.menu ? 0 : Math.max(0, this.flashLevel - dt * 5.5);
    if (this.flashLevel > 0) {
      const k = this.flashLevel * 0.6;
      this.state.zenith.lerp(FLASH_SKY, k);
      this.state.horizon.lerp(FLASH_SKY, k);
      this.state.haze.lerp(FLASH_SKY, k * 0.7);
    }
    this.skydome.apply(this.state);
    // Centred on the camera so its directions are the camera's directions.
    this.skydome.mesh.position.copy(frame.camera.position);
    // The orbital menu shot is the planet against space: a sky seen from
    // eighty metres out is a sky the planet is not inside, and it read as a
    // grey wash behind the title.
    this.skydome.mesh.visible = !frame.menu;

    this.sun.intensity = this.keyIntensity;
    this.ambient.intensity = this.hemiIntensity * (1 + 5 * this.flashLevel);

    // The air.
    this.scene.fog = frame.menu ? null : this.fog;
    this.fog.color.copy(this.state.haze);
    const u = atmosphereUniforms;
    u.atmoSunDir.value.copy(this.state.sunDir);
    u.atmoSunColour.value.copy(this.state.sunColour);
    const air = 1 - 0.8 * (frame.aloft ?? 0);
    u.atmoParams.value.set(this.hazeDensity * air, this.mistDensity * air, MIST_FALLOFF, this.state.glow);

    // The sky as light: recapture when the mood or the sun has moved,
    // rotate every frame.
    this.captureClock += dt;
    const moved =
      Math.abs(frame.illumination - this.capturedAt) > 0.01 ||
      Math.abs(overcast - this.capturedCloud) > 0.03 ||
      this.capturedSun.angleTo(_sunLocal) > RECAPTURE_TURN ||
      Math.abs(this.capturedSun.y - _sunLocal.y) > RECAPTURE_RISE;
    if (this.capturedAt < 0 || (moved && this.captureClock > 0.25)) {
      this.capture();
      this.capturedAt = frame.illumination;
      this.capturedCloud = overcast;
      this.capturedSun.copy(_sunLocal);
      this.captureClock = 0;
    }
    this.scene.environmentIntensity = this.envIntensity;

    // Canonical → world is the basis (tangent, up, bitangent). three samples
    // the map at `M(-rotation) · direction`, so to look up `Bᵀ · direction`
    // the stored rotation is the negated Euler of Bᵀ.
    _basis.makeBasis(_tangent, _up, _bitangent).transpose();
    _euler.setFromRotationMatrix(_basis, 'XYZ');
    this.scene.environmentRotation.set(-_euler.x, -_euler.y, -_euler.z, 'XYZ');
  }

  dispose(): void {
    this.skydome.dispose();
    this.captureDome.dispose();
    this.envTarget?.dispose();
    this.pmrem.dispose();
    this.scene.environment = null;
  }

  /**
   * The moods, blended: the day chosen by how far the planet is lit, then on
   * through gold and the blue hour to night by how high the sun is.
   */
  private blendMood(illumination: number, sunHeight: number, weather?: WeatherState): void {
    const lit = THREE.MathUtils.clamp(illumination, 0, 1);
    const golden = 1 - THREE.MathUtils.smoothstep(sunHeight, GOLDEN_AT, DAY_FROM);
    const twilight = 1 - THREE.MathUtils.smoothstep(sunHeight, TWILIGHT_AT, GOLDEN_AT);
    const night = 1 - THREE.MathUtils.smoothstep(sunHeight, NIGHT_FROM, TWILIGHT_AT);
    this.goldenLevel = golden * (1 - twilight);

    const colour = (target: THREE.Color, key: keyof Mood): void => {
      blendColour(target, DORMANT[key] as string, AWAKE[key] as string, lit);
      target.lerp(_a.set(GOLDEN[key] as string), golden);
      target.lerp(_a.set(TWILIGHT[key] as string), twilight);
      target.lerp(_a.set(NIGHT[key] as string), night);
    };
    const scalar = (key: keyof Mood): number => {
      let value = THREE.MathUtils.lerp(DORMANT[key] as number, AWAKE[key] as number, lit);
      value = THREE.MathUtils.lerp(value, GOLDEN[key] as number, golden);
      value = THREE.MathUtils.lerp(value, TWILIGHT[key] as number, twilight);
      return THREE.MathUtils.lerp(value, NIGHT[key] as number, night);
    };

    const s = this.state;
    colour(s.zenith, 'zenith');
    colour(s.mid, 'mid');
    colour(s.horizon, 'horizon');
    colour(s.haze, 'haze');
    colour(s.ground, 'ground');
    colour(s.cloudLit, 'cloudLit');
    colour(s.cloudShade, 'cloudShade');
    colour(s.fujiRock, 'fujiRock');
    colour(s.fujiSnow, 'fujiSnow');
    colour(s.ridgeFar, 'ridgeFar');
    colour(s.ridgeNear, 'ridgeNear');
    colour(s.mistBand, 'mistBand');
    colour(s.lowland, 'lowland');
    s.farHaze = scalar('farHaze');
    colour(atmosphereUniforms.atmoMistColour.value, 'mist');
    colour(this.ambient.color, 'hemiSky');
    colour(this.ambient.groundColor, 'hemiGround');
    colour(this.sunLightColour, 'sun');

    s.cloudCover = scalar('cloudCover');
    s.glow = scalar('glow');
    this.sunIntensity = scalar('sunIntensity');
    this.hazeDensity = scalar('hazeDensity');
    this.mistDensity = scalar('mistDensity');
    this.hemiIntensity = scalar('hemiIntensity');
    this.envIntensity = scalar('envIntensity');
    s.rainVeil = 0;
    s.mistVeil = 0;
    if (weather) this.applyWeather(weather, starlight(sunHeight));

    // The colour scattered toward the eye is the sun's colour at a strength
    // that reads as glow, not as a second sun. It outlasts the sun's direct
    // light by the length of the afterglow, and is gone by night.
    s.sunColour.copy(this.sunLightColour).multiplyScalar(0.55 + this.sunIntensity * 0.12);
  }

  /**
   * The weather over whatever the hour has made of the sky (docs/34). An
   * overcast greys every colour toward its own brightness and dims it, takes
   * most of the sun's direct light (so the shadows go soft and faint) and
   * draws a deck over the sky; rain darkens it further and thickens the air;
   * mist lies in the hollows and hides the far country, Fuji with it.
   */
  private applyWeather(w: WeatherState, dark: number): void {
    const s = this.state;
    // An overcast sky is one even grey, as bright as the air is at this hour:
    // the gaps between clouds go the same grey as the clouds, or a rain sky
    // reads as white cumulus on a dark one.
    const air = s.haze.r * 0.2126 + s.haze.g * 0.7152 + s.haze.b * 0.0722;
    const deck = w.cloud * 0.85;
    s.zenith.lerp(_grey.setScalar(air * 0.8), deck);
    s.mid.lerp(_grey.setScalar(air * 0.88), deck);
    s.horizon.lerp(_grey.setScalar(air * 0.96), deck);
    s.cloudLit.lerp(_grey.setScalar(air * 1.02), deck);
    s.cloudShade.lerp(_grey.setScalar(air * 0.74), deck);
    // The land and the air go grey toward their own brightness.
    for (const colour of [
      s.haze,
      s.ground,
      s.fujiRock,
      s.fujiSnow,
      s.ridgeFar,
      s.ridgeNear,
      s.mistBand,
      s.lowland,
      atmosphereUniforms.atmoMistColour.value,
      this.ambient.color,
    ]) {
      greyOut(colour, w.cloud * 0.7, 1);
    }
    // Rain darkens all of it.
    const dim = 1 - 0.12 * w.cloud - 0.22 * w.rain;
    for (const colour of [s.zenith, s.mid, s.horizon, s.haze, s.cloudLit, s.cloudShade, s.ground, this.ambient.color]) {
      colour.multiplyScalar(dim);
    }
    s.cloudCover = THREE.MathUtils.lerp(s.cloudCover, 0.97, w.cloud);
    s.glow *= 1 - 0.8 * w.cloud;
    this.sunIntensity *= 1 - 0.85 * w.cloud;
    // By day the deck spreads the light about; at night it takes the moon's
    // and the stars' away, and an overcast night is a dark one.
    this.hemiIntensity *= (1 + 0.15 * w.cloud * (1 - dark)) * (1 - 0.32 * w.cloud * dark);
    this.hazeDensity *= 1 + 0.9 * w.mist + 0.7 * w.rain;
    this.mistDensity *= 1 + 2.6 * w.mist + 0.8 * w.rain;
    // The far country: rain and a heavy deck veil all of it, the summit too;
    // mist lies in the valleys and leaves the mountain standing over it.
    s.farHaze = THREE.MathUtils.lerp(s.farHaze, 0.9, Math.max(w.mist, w.rain) * 0.8);
    s.rainVeil = Math.min(0.92, 0.82 * w.rain + 0.22 * w.cloud);
    s.mistVeil = 0.9 * w.mist;
  }

  /** Re-render the sky into the image-based lighting, in the canonical frame. */
  private capture(): void {
    // The sky's own frame is the canonical one: its directions go in as they are.
    this.captureDome.apply({
      ...this.state,
      up: new THREE.Vector3(0, 1, 0),
      tanA: new THREE.Vector3(1, 0, 0),
      tanB: new THREE.Vector3(0, 0, 1),
      sunDir: _sunLocal.clone(),
      moonDir: _moonLocal.clone(),
      lightDir: _lightLocal.clone(),
      fujiDir: new THREE.Vector3(1, 0, 0),
    });
    const target = this.pmrem.fromScene(this.captureScene, 0, 0.1, 200, { size: 128 });
    this.envTarget?.dispose();
    this.envTarget = target;
    this.scene.environment = target.texture;
  }

  /**
   * Menu: the camera orbits far above the planet, and the sun keys the face
   * we are looking at — a three-quarter light from up and to the left, which
   * gives the sphere a terminator, the only thing that makes a ball read as a
   * world.
   */
  private keyFromCamera(camera: THREE.Camera): void {
    const outward = _menuOut.copy(camera.position).normalize();
    const side = _menuSide.set(0, 1, 0).cross(outward).normalize();
    this.state.sunDir
      .copy(outward)
      .multiplyScalar(0.55)
      .addScaledVector(side, 0.7)
      .addScaledVector(camera.up, 0.45)
      .normalize();
    this.sun.position.copy(this.state.sunDir).multiplyScalar(PLANET_RADIUS * 3);
    this.sun.target.position.set(0, 0, 0);
  }
}
