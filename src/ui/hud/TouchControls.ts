import type { EventBus } from '@core/events/EventBus';
import type { InputManager } from '@engine/input/InputManager';
import type { ButtonAction } from '@engine/input/actions';
import { t } from '@engine/i18n/Localization';
import type { Hud } from './Hud';

/**
 * Drawn, not written: "ГОВОРИТЬ" does not fit in a circle a thumb wide, and a
 * picture is the same in every language. The word is still there to be read out.
 */
const ICONS = {
  talk: '<path d="M4 5h16v11h-9l-5 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  jump: '<path d="M12 16V4M6.5 9.5 12 4l5.5 5.5M6 20h12"/>',
  photo: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
  book: '<path d="M12 6.5C10 5 7 4.6 4 4.9v13c3-.3 6 .1 8 1.6 2-1.5 5-1.9 8-1.6v-13c-3-.3-6 .1-8 1.6zM12 6.5v13"/>',
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  shutter: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
  away: '<path d="M6 6l12 12M18 6 6 18"/>',
} as const;

/**
 * On-screen controls for a phone or a tablet.
 *
 * The input layer has understood touch from the start — a thumb on the left
 * half moves, a thumb on the right half looks — but nothing was ever drawn,
 * and there was no way at all to jump, talk to anyone or pause. A game you
 * cannot start the first conversation of is not a game that works on a phone,
 * however well the canvas fits the screen.
 *
 * So: the stick is drawn where the thumb lands, and the things thumbs cannot
 * say by dragging get buttons (how fast to go is how far the stick is pushed).
 * The bubble that says "Talk" is one too, since that is where a finger goes
 * first. They appear the first time the screen is touched, go away again when a
 * key or a pad is used, and are part of the HUD: gone from the menu, a
 * conversation and the story's pages along with the rest of it.
 */
export class TouchControls {
  private readonly root: HTMLElement;
  private readonly stick: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly hint: HTMLElement;
  private shown = false;
  private used = false;

  constructor(
    hud: Hud,
    private readonly input: InputManager,
    private readonly bus: EventBus,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'lp-touch';

    this.stick = document.createElement('div');
    this.stick.className = 'lp-stick';
    this.knob = document.createElement('i');
    this.stick.appendChild(this.knob);

    this.hint = document.createElement('div');
    this.hint.className = 'lp-stick-hint';
    this.hint.textContent = t('controls.move');

    const buttons = document.createElement('div');
    buttons.className = 'lp-touch-buttons';
    const camera = this.button('photo', t('controls.photo'));
    const jump = this.button('jump', t('controls.jump'));
    const main = this.button('talk', t('controls.talk'), true);
    buttons.append(this.holds('camera', camera), this.holds('jump', jump), this.holds('interact', main));
    this.holds('interact', hud.prompt);
    // With the camera up the same two buttons take the picture and put it away.
    this.bus.on('photo:modeChanged', ({ active }) => {
      this.draw(camera, active ? 'away' : 'photo', t(active ? 'controls.putAway' : 'controls.photo'));
      this.draw(main, active ? 'shutter' : 'talk', t(active ? 'controls.takePicture' : 'controls.talk'));
      jump.style.visibility = active ? 'hidden' : '';
    });

    const top = document.createElement('div');
    top.className = 'lp-touch-top';
    const journal = this.button('book', t('controls.journal'));
    journal.addEventListener('click', () => this.bus.emit('ui:requestJournal'));
    const pause = this.button('pause', t('pause.title'));
    pause.addEventListener('click', () => this.bus.emit('ui:requestPause'));
    top.append(journal, pause);

    this.root.append(this.stick, this.hint, buttons, top);
    hud.root.appendChild(this.root);

    // Coarse pointers get the controls straight away; anything else, the
    // first time a finger actually lands.
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) this.setShown(true);
    window.addEventListener('pointerdown', this.onPointer, { passive: true });
    this.bus.on('input:deviceChanged', ({ device }) => this.setShown(device === 'touch'));
  }

  /** Follow the thumb. Called once a frame. */
  update(): void {
    if (!this.shown) return;
    const stick = this.input.touchStick;
    this.stick.dataset.shown = String(stick !== null);
    if (!stick) return;
    if (!this.used) {
      this.used = true;
      this.hint.style.display = 'none';
    }
    this.stick.style.left = `${stick.origin.x}px`;
    this.stick.style.top = `${stick.origin.y}px`;
    this.knob.style.transform = `translate(${stick.vector.x * 34}px, ${-stick.vector.y * 34}px)`;
  }

  dispose(): void {
    window.removeEventListener('pointerdown', this.onPointer);
    this.root.remove();
  }

  private onPointer = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') this.setShown(true);
  };

  private setShown(shown: boolean): void {
    this.shown = shown;
    this.root.dataset.shown = String(shown);
  }

  private button(icon: keyof typeof ICONS, label: string, main = false): HTMLElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `lp-touch-btn${main ? ' lp-touch-btn--main' : ''}`;
    this.draw(button, icon, label);
    return button;
  }

  private draw(button: HTMLElement, icon: keyof typeof ICONS, label: string): void {
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg>`;
    button.setAttribute('aria-label', label);
  }

  /** Makes an element a button that is down for as long as the finger is. */
  private holds(action: ButtonAction, element: HTMLElement): HTMLElement {
    const up = (): void => {
      element.dataset.down = 'false';
      this.input.releaseTouchButton(action);
    };
    element.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      element.setPointerCapture?.(event.pointerId);
      element.dataset.down = 'true';
      this.input.pressTouchButton(action);
    });
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    // The press can take the button away from under the finger: a conversation
    // hides the HUD. It must not stay down.
    element.addEventListener('lostpointercapture', up);
    return element;
  }
}
