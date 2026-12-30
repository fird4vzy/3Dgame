# 45 — On the web, and in one hand

The game is at <https://fird4vzy.github.io/3Dgame/>. Until now it ran on one
computer, and putting it where a phone could open it showed at once what
nobody had looked at.

## How it gets there

`ci.yml` has a second job, `publish`. It runs on `main` only and only after
`verify` has passed: a build with `--base=/3Dgame/`, since the site is a folder
on the domain and not the whole of it, pushed as one commit to the `gh-pages`
branch. Nothing in the code had to change for the folder. Every path already
went through `BASE_URL` or was relative.

- A push made with a workflow's own token does not set off a Pages build, so
  the job asks for one (`POST /repos/…/pages/builds`).
- `.nojekyll` is in the site, or GitHub runs Jekyll over it and drops the files
  that start with an underscore.
- Nobody touched the settings: Pages switched itself on when the branch was
  first pushed by hand, and answered 36 seconds later.

The first visit is 17.4 MB in 138 files. 9.4 of them are the courier: her model
is 16.5 MB, and GitHub compresses it. On an emulated phone at 12 Mbit/s the menu
is there after 17 seconds.

## What a phone showed

There were touch controls (docs/30), tried on a phone held sideways, in English.
Held upright, in Russian:

- **The second tap did nothing**, where a browser grants a pointer lock to a
  tap. The game took itself to be on a keyboard until a finger touched the
  world; the tap on "Start" asked for the lock, and with the lock on, touches go
  nowhere. For the same reason the first thing a phone was told was to press E.
  `InputManager` now knows a coarse pointer for a phone from the start.
- **The buttons lay over the main menu** and the story's first page. They were
  beside the HUD rather than in it. They are in it now, and come and go with it.
- **Everything at the foot of the screen was in one heap**: the stick, three
  buttons, five seals and the dial. Upright, the foot belongs to the thumbs now,
  the seals are in a row above, and what is only looked at (the dial, the clock,
  the way to go) is at the top.
- **"ГОВОРИТЬ" does not fit in a circle a thumb wide.** The buttons have
  drawings instead of words.
- **The bubble that says "Talk" could not be pressed**, and a conversation moved
  on only from its own bubble. A finger goes to both, and to the person
  speaking; all of it works.
- The first page's captions covered their drawings. On a narrow screen the
  drawing is beside the words.

## The letter stays in the address until it is read

It used to be taken out as the game started. But a link opened inside a
messenger opens in the messenger's own browser, and people leave that for a real
one half way through. The address is all that goes along: the letter would have
been left behind, and the game's own put in its place, with nobody the wiser. It
stays now until the seal is broken.

`tools/letter.html` puts the published address in the link by itself (`homepage`
in `package.json`), and says so if the address is only this computer's.

## Tests

`npm run test:ending` has a fourth walk: 390 × 664, touch only, from the menu to
the answer. It checks that every button can be reached, that none lies on
another, and that nothing on the screen names a key. 395 unit tests, one new.
