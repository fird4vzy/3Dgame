import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LETTER, type Letter } from '../../src/data/letter';
import {
  answerLink,
  codeInHash,
  decodeLetter,
  encodeLetter,
  letterUrl,
  telegramName,
  tidyLetter,
} from '../../src/game/letter/letterLink';
import { LetterBox, type AddressBar } from '../../src/game/letter/LetterBox';
import { memoryStorage } from '../../src/engine/save/SaveManager';
import { migrate } from '../../src/engine/save/migrations';
import { FLYOVER_SECONDS, Flyover } from '../../src/game/camera/Flyover';
import { FollowRig, instancedRaycast } from '../../src/game/camera/FollowRig';
import { ParticleSystem } from '../../src/engine/vfx/ParticleSystem';

const WRITTEN: Letter = {
  to: 'Для Беа',
  lines: ['Чайник «Старый друг» снова течёт — почини, пожалуйста…', 'Вторая строка\nс переносом, 100 % правды, 祭 и 🎆.'],
  from: 'Одд, №1',
  seal: '縁',
  answers: [
    { label: 'Починю!', message: 'Починю сегодня же. & = ? #' },
    { label: 'Не сейчас', message: '' },
  ],
  telegram: 'post_office',
  fireworks: 'heart',
};

const bar = (hash: string): AddressBar & { cleared: number } => {
  const address = { hash, cleared: 0, clear: () => void (address.cleared += 1) };
  return address;
};

describe('a letter in a link (docs/44)', () => {
  it('comes out as it went in: Russian, kanji, an emoji, line breaks and all', () => {
    expect(decodeLetter(encodeLetter(WRITTEN))).toEqual(WRITTEN);
    expect(decodeLetter(encodeLetter(LETTER))).toEqual(LETTER);
  });

  it('is short enough to send, and made of characters an address keeps', () => {
    const page = { ...WRITTEN, lines: Array.from({ length: 4 }, () => 'Сто пятьдесят букв письма. '.repeat(6).trim()) };
    const code = encodeLetter(page);
    expect(page.lines.join('').length).toBeGreaterThan(600);
    expect(code.length).toBeLessThan(1150);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('is not shown at all if the link lost part of it', () => {
    const code = encodeLetter(WRITTEN);
    for (const cut of [1, 2, 7, 40]) expect(decodeLetter(code.slice(0, -cut)), `cut ${cut}`).toBeNull();
    expect(decodeLetter(code.replace(/^(.{30})./, '$1' + (code[30] === 'A' ? 'B' : 'A')))).toBeNull();
    for (const junk of ['', '1', '2abc', '1!!!', 'letter']) expect(decodeLetter(junk), junk).toBeNull();
  });

  it('is found after the # beside anything else there', () => {
    const url = new URL(letterUrl('https://example.com/game/?lang=ru#old', WRITTEN));
    expect(url.search).toBe('?lang=ru');
    expect(decodeLetter(codeInHash(url.hash)!)).toEqual(WRITTEN);
    expect(codeInHash('#a=1&letter=xyz')).toBe('xyz');
    expect(codeInHash('#a=1')).toBeNull();
  });

  it('is tidied: nothing endless, no empty answers, one character on the seal', () => {
    const tidy = tidyLetter({
      ...WRITTEN,
      lines: ['  ', 'а'.repeat(5000), ...Array.from({ length: 50 }, () => 'б')],
      seal: '祭り',
      answers: [{ label: ' ', message: 'x' }, ...Array.from({ length: 9 }, () => ({ label: 'да', message: '' }))],
    });
    expect(tidy.lines.length).toBeLessThanOrEqual(14);
    expect(tidy.lines[0]!.length).toBeLessThanOrEqual(700);
    expect(tidy.seal).toBe('祭');
    expect(tidy.answers).toHaveLength(4);
  });

  it('sends the answer to the right person with the words already written', () => {
    const link = new URL(answerLink(WRITTEN, WRITTEN.answers[0]!)!);
    expect(link.origin + link.pathname).toBe('https://t.me/post_office');
    expect(link.searchParams.get('text')).toBe('Починю сегодня же. & = ? #');
    // An answer with no message of its own says what its button said.
    expect(new URL(answerLink(WRITTEN, WRITTEN.answers[1]!)!).searchParams.get('text')).toBe('Не сейчас');
    expect(answerLink(LETTER, LETTER.answers[0]!)).toBeNull();
  });

  it('takes a Telegram name however it is written, and nothing that is not one', () => {
    for (const written of ['post_office', '@post_office', ' https://t.me/post_office ', 't.me/post_office?text=hi']) {
      expect(telegramName(written)).toBe('post_office');
    }
    for (const written of ['', '@ab', 'имя', 'evil.com/x', 'javascript:alert(1)', 'a b c d']) {
      expect(telegramName(written), written).toBe('');
    }
  });
});

describe('the letter in the bag', () => {
  it('is the game’s own until somebody sends another', () => {
    const box = new LetterBox(bar(''), memoryStorage());
    expect(box.letter).toBe(LETTER);
    expect(box.isPersonal).toBe(false);
    expect(box.arrived).toBe(false);
  });

  it('stays in the address until it is read, and is kept for the next time without it', () => {
    const storage = memoryStorage();
    const address = bar(`#letter=${encodeLetter(WRITTEN)}`);
    const first = new LetterBox(address, storage);
    expect(first.letter).toEqual(WRITTEN);
    expect(first.arrived).toBe(true);
    // Opened again half way, in another browser, it has to be there still.
    expect(address.cleared).toBe(0);
    first.opened();
    expect(address.cleared).toBe(1);

    const later = new LetterBox(bar(''), storage);
    expect(later.letter).toEqual(WRITTEN);
    expect(later.arrived).toBe(false);
    // The same link again is the same letter, not a new one.
    expect(new LetterBox(bar(`#letter=${encodeLetter(WRITTEN)}`), storage).arrived).toBe(false);
  });

  it('is not replaced by a broken link', () => {
    const storage = memoryStorage();
    new LetterBox(bar(`#letter=${encodeLetter(WRITTEN)}`), storage);
    const address = bar(`#letter=${encodeLetter({ ...WRITTEN, from: 'Другой' }).slice(0, -5)}`);
    expect(new LetterBox(address, storage).letter).toEqual(WRITTEN);
  });

  it('is still to come in a game finished before there was one', () => {
    const old = { schemaVersion: 5, progress: { completedContracts: ['c01_landing', 'c05_spire'] } };
    const { save, migrated } = migrate(old);
    expect(migrated).toBe(true);
    expect(save.progress.letter).toEqual({ read: false, answer: null });
    const kept = migrate({ schemaVersion: 6, progress: { letter: { read: true, answer: 'Да' } } });
    expect(kept.save.progress.letter).toEqual({ read: true, answer: 'Да' });
  });
});

describe('the look back over the planet', () => {
  const tower = new THREE.Vector3(6, 60, 12);
  const mountain = new THREE.Vector3(1, 0, 0.3).normalize();

  it('keeps the tower in the picture from start to finish, and ends high above it', () => {
    const flight = new Flyover(tower, mountain);
    const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 500);
    const lamp = tower.clone().addScaledVector(tower.clone().normalize(), 11);
    let last = camera.position.clone();
    for (let t = 0; t <= FLYOVER_SECONDS + 0.1; t += 1 / 30) {
      flight.update(1 / 30, camera);
      const at = lamp.clone().project(camera);
      expect(Math.abs(at.x)).toBeLessThan(0.9);
      expect(Math.abs(at.y)).toBeLessThan(0.95);
      expect(camera.position.length() - tower.length()).toBeGreaterThan(7.5);
      if (t > 1 / 30) expect(camera.position.distanceTo(last)).toBeLessThan(0.35);
      last = camera.position.clone();
    }
    expect(flight.done).toBe(true);
    expect(flight.height).toBe(1);
    expect(camera.position.length() - tower.length()).toBeGreaterThan(30);
  });
});

describe('what was never seen', () => {
  it('particles take their colour from the instances: the quad has none to multiply by', () => {
    const { mesh } = new ParticleSystem(4);
    expect(mesh.geometry.getAttribute('color')).toBeUndefined();
    expect((mesh.material as THREE.MeshBasicMaterial).vertexColors).toBe(false);
    expect(mesh.instanceColor).not.toBeNull();
  });

  it('a wall the camera must not pass is still a wall when it is an instance', () => {
    const house = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial(), 2);
    house.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 60, 0));
    house.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 60, 10));
    const rig = new FollowRig(new THREE.PerspectiveCamera(), {} as never, {} as never);
    rig.addOccluders([house]);
    expect(house.raycast).toBe(instancedRaycast);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 60, 5), new THREE.Vector3(0, 0, 1), 0, 9);
    (ray as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
    const hits = ray.intersectObject(house, false);
    expect(hits).toHaveLength(1);
    expect(hits[0]!.distance).toBeCloseTo(4, 1);
    expect(hits[0]!.object).toBe(house);
  });
});
