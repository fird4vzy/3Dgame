import * as THREE from 'three';
import type { EventBus } from '@core/events/EventBus';
import type { DeviceKind } from '@core/events/EventMap';
import { walkingDistance } from '@game/world/placement';
import { Minimap } from './Minimap';
import { DayDial, type DayReading } from './DayDial';
import { icon } from '../icons';
import type { MinimapMarker } from '@game/world/mapMarkers';
import type { SpellSlot } from '@game/systems/SpellSystem';
import { SPELLS } from '../../data/spells';
import { t } from '@engine/i18n/Localization';

const _toTarget = new THREE.Vector3();
const _up = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export interface Objective {
  title: string;
  hint: string;
  position: THREE.Vector3 | null;
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** What to press, per device. Words are looked up when drawn, so they are in the player's language. */
const GLYPHS: Record<DeviceKind, Record<'interact' | 'camera' | 'journal', string>> = {
  keyboard: { interact: 'E', camera: 'C', journal: 'Tab' },
  gamepad: { interact: 'X', camera: 'Y', journal: 'Back' },
  touch: { interact: 'glyph.tap', camera: 'glyph.cam', journal: 'glyph.book' },
};

/** A glyph as shown: a key's own name, or a word in the player's language. */
const glyph = (name: string): string => (name.startsWith('glyph.') ? t(name) : name);

/** The spell bar's keys, per device, slot by slot. */
const SPELL_GLYPHS: Record<DeviceKind, readonly string[]> = {
  keyboard: ['1', '2', '3', '4', '5'],
  gamepad: ['◀', '▲', '▶', '▼', 'RB'],
  touch: ['', '', '', '', ''],
};

/** What to say when a spell does not go off. Silence for the rest. */
const FIZZLES = new Set(['nowhere', 'heavy', 'unknown', 'nothing']);

/**
 * The in-game HUD, drawn as captions on a manga page.
 *
 * Four things are always answerable at a glance: what am I doing (the
 * objective, top left), which way is it (the compass, top centre), how am I
 * getting on (the journal chip, top right) and what is round me (the dial,
 * bottom right). Everything else appears when it has something to say and
 * leaves when it does not.
 */
export class Hud {
  private readonly minimap: Minimap;
  private readonly dayDial: DayDial;
  private markers: readonly MinimapMarker[] = [];
  private litFraction = 0;

  /** Everything drawn here. The phone's controls live in it too, and come and go with it. */
  readonly root: HTMLElement;
  /** The bubble that says what she can do here; on a phone it is also the button for it. */
  readonly prompt: HTMLElement;
  private readonly objective: HTMLElement;
  private readonly objectiveTitle: HTMLElement;
  private readonly objectiveHint: HTMLElement;
  private readonly compass: HTMLElement;
  private readonly compassNeedle: HTMLElement;
  private readonly compassLabel: HTMLElement;
  private readonly rank: HTMLElement;
  private readonly rankTitle: HTMLElement;
  private readonly rankCount: HTMLElement;
  private readonly rankBar: HTMLElement;
  private readonly promptKey: HTMLElement;
  private readonly promptText: HTMLElement;
  private readonly parcel: HTMLElement;
  private readonly district: HTMLElement;
  private readonly course: HTMLElement;
  private readonly courseTime: HTMLElement;
  private readonly courseGates: HTMLElement;
  private readonly found: HTMLElement;
  private readonly foundSeal: HTMLElement;
  private readonly foundKicker: HTMLElement;
  private readonly foundTitle: HTMLElement;
  private readonly foundNote: HTMLElement;
  private readonly controls: HTMLElement;
  private readonly viewfinder: HTMLElement;
  private readonly viewTag: HTMLElement;
  private readonly viewHelp: HTMLElement;
  private readonly flash: HTMLElement;
  private readonly spellBar: HTMLElement;
  private readonly spellSlots: Array<{ button: HTMLElement; key: HTMLElement }> = [];
  private readonly spellNote: HTMLElement;
  private spellNoteTimer = 0;

  private target: THREE.Vector3 | null = null;
  private objectiveKey = '';
  private districtTimer = 0;
  private foundTimer = 0;
  private controlsTimer = 45;
  private device: DeviceKind = 'keyboard';
  private photo = false;
  private readonly foundQueue: Array<{ kicker: string; title: string; note: string; seal?: string }> = [];

  constructor(
    parent: HTMLElement,
    private readonly bus: EventBus,
  ) {
    this.root = el('div', 'lp-hud');

    this.objective = el('div', 'lp-objective lp-chip');
    this.objective.append(
      el('div', 'lp-objective-kicker', t('hud.now')),
      (this.objectiveTitle = el('div', 'lp-objective-title')),
      (this.objectiveHint = el('div', 'lp-objective-hint')),
    );
    this.objective.dataset.hidden = 'true';

    this.compass = el('div', 'lp-compass lp-chip');
    this.compassNeedle = el('div', 'lp-compass-needle');
    this.compassNeedle.appendChild(icon('compass', 20, 'var(--lp-seal)'));
    this.compassLabel = el('div', 'lp-compass-label');
    this.compass.append(this.compassNeedle, this.compassLabel);
    this.compass.dataset.hidden = 'true';

    this.rank = el('button', 'lp-rank lp-chip');
    (this.rank as HTMLButtonElement).type = 'button';
    this.rank.setAttribute('aria-label', t('hud.openJournal'));
    const rankText = el('div', '');
    this.rankTitle = el('div', 'lp-rank-title', '');
    this.rankCount = el('div', 'lp-rank-count', '0 / 25');
    const bar = el('div', 'lp-rank-bar');
    this.rankBar = document.createElement('i');
    bar.appendChild(this.rankBar);
    rankText.append(this.rankTitle, this.rankCount, bar);
    this.rank.append(el('span', 'lp-seal lp-rank-seal', '帳'), rankText);
    this.rank.addEventListener('click', () => this.bus.emit('ui:requestJournal'));

    this.prompt = el('div', 'lp-prompt lp-chip');
    this.promptKey = el('span', 'lp-key', 'E');
    this.promptText = el('span', '');
    this.prompt.append(this.promptKey, this.promptText);

    // Warmth is shown as the parcel's colour, never as a bar: a draining meter
    // would turn a gentle bonus into pressure.
    this.parcel = el('div', 'lp-parcel');
    this.parcel.appendChild(icon('parcel', 22, 'rgba(34,28,43,.85)'));

    this.district = el('div', 'lp-district');

    this.course = el('div', 'lp-course lp-chip');
    this.course.append(
      (this.courseTime = el('div', 'lp-course-time', '0.0')),
      (this.courseGates = el('div', 'lp-course-gates', '')),
    );

    this.found = el('div', 'lp-found lp-chip');
    this.foundSeal = el('span', 'lp-seal', '済');
    const foundText = el('div', '');
    foundText.append(
      (this.foundKicker = el('div', 'lp-found-kicker')),
      (this.foundTitle = el('div', 'lp-found-title')),
      (this.foundNote = el('div', 'lp-found-note')),
    );
    this.found.append(this.foundSeal, foundText);

    this.controls = el('div', 'lp-controls lp-chip');
    this.renderControls();

    this.viewfinder = el('div', 'lp-viewfinder');
    this.viewTag = el('div', 'lp-viewfinder-tag lp-chip');
    this.viewHelp = el('div', 'lp-viewfinder-help lp-chip');
    this.viewfinder.append(el('div', 'lp-viewfinder-frame'), this.viewTag, this.viewHelp);
    this.flash = el('div', 'lp-flash');

    this.spellBar = el('div', 'lp-spells');
    this.spellBar.dataset.hidden = 'true';
    for (const spell of SPELLS) {
      const button = el('button', 'lp-spell');
      (button as HTMLButtonElement).type = 'button';
      button.setAttribute('aria-label', spell.name);
      button.title = spell.name;
      const key = el('span', 'lp-spell-key');
      button.append(el('span', 'lp-spell-seal', spell.seal), key, el('span', 'lp-spell-name', spell.name));
      // A tap on a slot casts it: how a phone does it, and a mouse when the pointer is free.
      button.addEventListener('click', () => this.bus.emit('ui:requestCast', { id: spell.id }));
      button.addEventListener('animationend', () => button.classList.remove('lp-spell--cast'));
      this.spellBar.appendChild(button);
      this.spellSlots.push({ button, key });
    }
    this.spellNote = el('div', 'lp-spell-note lp-chip');
    this.renderSpellKeys();

    this.minimap = new Minimap(this.root);
    this.dayDial = new DayDial(this.root);
    this.root.append(
      this.objective,
      this.compass,
      this.rank,
      this.course,
      this.prompt,
      this.parcel,
      this.district,
      this.found,
      this.controls,
      this.spellBar,
      this.spellNote,
      this.viewfinder,
      this.flash,
    );
    parent.appendChild(this.root);

    this.subscribe();
  }

  private subscribe(): void {
    this.bus.on('delivery:completed', () => {
      this.parcel.dataset.shown = 'false';
    });

    this.bus.on('interaction:focusChanged', ({ prompt }) => {
      if (prompt && !this.photo) {
        this.promptText.textContent = prompt;
        this.prompt.dataset.shown = 'true';
      } else {
        this.prompt.dataset.shown = 'false';
      }
    });

    this.bus.on('parcel:picked', () => {
      this.parcel.dataset.shown = 'true';
    });

    this.bus.on('parcel:warmthChanged', ({ warmth }) => {
      // Amber when fresh, cooling toward blue — the only warmth readout.
      const colour = new THREE.Color('#69a5d8').lerp(new THREE.Color('#f6bd60'), warmth);
      this.parcel.style.background = `#${colour.getHexString()}`;
    });

    this.bus.on('district:entered', ({ displayName }) => {
      this.district.replaceChildren(el('small', '', t('hud.nowEntering')), document.createTextNode(displayName));
      this.district.dataset.shown = 'true';
      this.districtTimer = 2.6;
    });

    this.bus.on('dialogue:started', () => this.setVisible(false));
    this.bus.on('dialogue:ended', () => this.setVisible(true));

    this.bus.on('journal:changed', ({ points, total, rank }) => this.setJournal(points, total, rank));
    this.bus.on('journal:found', ({ kind, title, note, seal }) => {
      const kicker = t(
        kind === 'stamp' || kind === 'souvenir' || kind === 'postcard' ? `hud.found.${kind}` : 'hud.found.other',
      );
      this.queueFound({ kicker, title, note, ...(seal ? { seal } : {}) });
    });
    this.bus.on('journal:rankUp', ({ title, reward, note }) => {
      this.queueFound({
        kicker: t('hud.rankUp'),
        title: reward ? `${title} — ${reward}` : title,
        note: note ?? t('hud.rankUpNote'),
        seal: '昇',
      });
    });

    this.bus.on('spell:learned', ({ name, note, seal }) => {
      const index = SPELLS.findIndex((spell) => spell.name === name);
      const key = SPELL_GLYPHS[this.device][index];
      this.queueFound({ kicker: t('hud.newSpell'), title: key ? `${name} — ${key}` : name, note, seal });
    });
    this.bus.on('spell:fizzled', ({ reason }) => {
      if (!FIZZLES.has(reason)) return;
      this.spellNote.textContent = t(`spell.fizzle.${reason}`);
      this.spellNote.dataset.shown = 'true';
      this.spellNoteTimer = 2.4;
    });
    this.bus.on('spell:cast', ({ id }) => {
      const slot = this.spellSlots[SPELLS.findIndex((spell) => spell.id === id)];
      if (!slot) return;
      slot.button.classList.remove('lp-spell--cast');
      void slot.button.offsetWidth;
      slot.button.classList.add('lp-spell--cast');
    });

    this.bus.on('course:started', ({ name, gates }) => {
      this.course.dataset.shown = 'true';
      this.courseTime.textContent = '0.0';
      this.courseGates.textContent = `${name} · 0 / ${gates}`;
    });
    this.bus.on('course:tick', ({ seconds, gate, gates }) => {
      this.courseTime.textContent = seconds.toFixed(1);
      this.courseGates.textContent = t('hud.course.lantern', { n: Math.min(gate + 1, gates), total: gates });
    });
    this.bus.on('course:finished', ({ seconds, medal, best }) => {
      this.course.dataset.shown = 'false';
      const time = seconds.toFixed(1);
      this.queueFound({
        kicker: t(best ? 'hud.course.best' : 'hud.course.done'),
        title: medal ? t('hud.course.timeMedal', { time, medal: t(`medal.${medal}`) }) : t('hud.course.time', { time }),
        note: t(medal ? 'hud.course.medalNote' : 'hud.course.noMedalNote'),
        seal: medal === 'gold' ? '金' : medal === 'silver' ? '銀' : medal === 'bronze' ? '銅' : '走',
      });
    });
    this.bus.on('course:abandoned', () => {
      this.course.dataset.shown = 'false';
    });

    this.bus.on('photo:modeChanged', ({ active }) => {
      this.photo = active;
      this.viewfinder.dataset.shown = String(active);
      this.prompt.dataset.shown = 'false';
      this.setViewTag(null, false);
      this.renderViewHelp();
    });
    this.bus.on('photo:framed', ({ title, taken }) => this.setViewTag(title, taken));
    this.bus.on('photo:taken', () => {
      this.flash.dataset.fire = 'false';
      void this.flash.offsetWidth;
      this.flash.dataset.fire = 'true';
    });

    this.bus.on('input:deviceChanged', ({ device }) => this.setDevice(device));
  }

  /** Say what to press on this device. */
  setDevice(device: DeviceKind): void {
    this.device = device;
    this.promptKey.textContent = glyph(GLYPHS[device].interact);
    this.renderControls();
    this.renderViewHelp();
    this.renderSpellKeys();
  }

  /** The hour and the sun, for the clock over the minimap. */
  setTime(reading: DayReading): void {
    this.dayDial.update(reading);
  }

  /** The spell bar: which are known, cooling, holding. Called every frame. */
  setSpells(slots: readonly SpellSlot[]): void {
    const anyKnown = slots.some((slot) => slot.known);
    this.spellBar.dataset.hidden = String(!anyKnown || this.photo);
    slots.forEach((slot, i) => {
      const view = this.spellSlots[i];
      if (!view) return;
      const key = `${slot.known}|${slot.cooling.toFixed(2)}|${slot.active.toFixed(2)}`;
      if (view.button.dataset.key === key) return;
      view.button.dataset.key = key;
      view.button.dataset.known = String(slot.known);
      view.button.dataset.active = String(slot.active > 0);
      (view.button as HTMLButtonElement).disabled = !slot.known;
      view.button.style.setProperty('--lp-cool', String(slot.cooling));
      view.button.style.setProperty('--lp-hold', String(slot.active));
    });
  }

  /** What the player is doing now. Null clears it. */
  setObjective(objective: Objective | null): void {
    this.target = objective?.position ?? null;
    this.compass.dataset.hidden = String(this.target === null);
    const key = objective ? `${objective.title}|${objective.hint}` : '';
    if (key === this.objectiveKey) return;
    this.objectiveKey = key;
    this.objective.dataset.hidden = String(objective === null);
    if (!objective) return;
    this.objectiveTitle.textContent = objective.title;
    this.objectiveHint.textContent = objective.hint;
    // A new objective announces itself once.
    this.objective.classList.remove('lp-objective-flash');
    void this.objective.offsetWidth;
    this.objective.classList.add('lp-objective-flash');
  }

  setJournal(points: number, total: number, rank: string): void {
    this.rankTitle.textContent = rank;
    this.rankCount.textContent = `${points} / ${total}`;
    this.rankBar.style.width = `${Math.round((points / Math.max(1, total)) * 100)}%`;
  }

  setVisible(visible: boolean): void {
    this.root.style.display = visible ? '' : 'none';
  }

  /** Feed the minimap. Called by the scene, which owns what is out there. */
  setMinimapData(markers: readonly MinimapMarker[], litFraction: number): void {
    this.markers = markers;
    this.litFraction = litFraction;
  }

  update(dt: number, playerPosition: THREE.Vector3, cameraForward: THREE.Vector3): void {
    if (this.spellNoteTimer > 0) {
      this.spellNoteTimer -= dt;
      if (this.spellNoteTimer <= 0) this.spellNote.dataset.shown = 'false';
    }
    if (this.districtTimer > 0) {
      this.districtTimer -= dt;
      if (this.districtTimer <= 0) this.district.dataset.shown = 'false';
    }
    if (this.controlsTimer > 0) {
      this.controlsTimer -= dt;
      if (this.controlsTimer <= 0) this.controls.dataset.hidden = 'true';
    }
    if (this.foundTimer > 0) {
      this.foundTimer -= dt;
      if (this.foundTimer <= 0) {
        this.found.dataset.shown = 'false';
        // A beat between cards, so two finds do not read as one.
        if (this.foundQueue.length > 0) this.foundTimer = -0.35;
      }
    } else if (this.foundTimer < 0) {
      this.foundTimer = Math.min(0, this.foundTimer + dt);
      if (this.foundTimer === 0) this.showNextFound();
    }

    this.minimap.setVisible(!this.photo);
    this.dayDial.setVisible(!this.photo);
    this.minimap.update(playerPosition, cameraForward, this.markers, this.litFraction);

    if (!this.target) return;

    // Bearing is computed in the player's tangent plane: on a sphere there is
    // no global "north" to measure against, only the local frame.
    _up.copy(playerPosition).normalize();
    _toTarget.copy(this.target).sub(playerPosition).projectOnPlane(_up);
    if (_toTarget.lengthSq() < 1e-6) return;
    _toTarget.normalize();

    _forward.copy(cameraForward).projectOnPlane(_up).normalize();
    _right.copy(_up).cross(_forward).normalize();

    const angle = Math.atan2(_right.dot(_toTarget), _forward.dot(_toTarget));
    this.compassNeedle.style.transform = `rotate(${(angle * 180) / Math.PI}deg)`;

    const distance = walkingDistance(playerPosition, this.target);
    this.compassLabel.textContent = distance < 4 ? t('hud.here') : t('hud.metres', { n: Math.round(distance) });
  }

  dispose(): void {
    this.minimap.dispose();
    this.root.remove();
  }

  private queueFound(card: { kicker: string; title: string; note: string; seal?: string }): void {
    this.foundQueue.push(card);
    if (this.foundTimer === 0) this.showNextFound();
  }

  private showNextFound(): void {
    const card = this.foundQueue.shift();
    if (!card) return;
    this.foundKicker.textContent = card.kicker;
    this.foundTitle.textContent = card.title;
    this.foundNote.textContent = card.note;
    this.foundSeal.textContent = card.seal ?? '済';
    this.foundSeal.classList.remove('lp-seal--stamped');
    void this.foundSeal.offsetWidth;
    this.foundSeal.classList.add('lp-seal--stamped');
    this.found.dataset.shown = 'true';
    this.foundTimer = 4.2;
  }

  private setViewTag(title: string | null, taken: boolean): void {
    if (!title) {
      this.viewTag.textContent = t('hud.photo.none');
      this.viewTag.dataset.state = 'none';
    } else {
      this.viewTag.textContent = t(taken ? 'hud.photo.taken' : 'hud.photo.new', { title });
      this.viewTag.dataset.state = taken ? 'old' : 'new';
    }
  }

  /** A key and what it does; `action` is a `controls.*` word. */
  private key(label: string, action: string): HTMLElement {
    const item = document.createElement('span');
    item.append(el('span', 'lp-key', glyph(label)), document.createTextNode(t(`controls.${action}`)));
    return item;
  }

  private renderControls(): void {
    const g = GLYPHS[this.device];
    const pairs: Array<[string, string]> =
      this.device === 'gamepad'
        ? [['L', 'move'], ['R', 'look'], ['A', 'jump'], [g.interact, 'talk'], [g.camera, 'camera'], [g.journal, 'journal'], ['glyph.dpad', 'spells']]
        : [['WASD', 'move'], ['Shift', 'walk'], ['glyph.space', 'jump'], [g.interact, 'talk'], [g.camera, 'camera'], [g.journal, 'journal'], ['1–5', 'spells']];
    this.controls.replaceChildren(...pairs.map(([label, action]) => this.key(label, action)));
  }

  private renderSpellKeys(): void {
    const glyphs = SPELL_GLYPHS[this.device];
    this.spellSlots.forEach((slot, i) => {
      slot.key.textContent = glyphs[i] ?? '';
      slot.key.hidden = !glyphs[i];
    });
  }

  private renderViewHelp(): void {
    const g = GLYPHS[this.device];
    this.viewHelp.replaceChildren(this.key(g.interact, 'takePicture'), this.key(g.camera, 'putAway'));
  }
}
