# 44 — The last letter

The story had an end but no ending: the last lantern caught, fireworks, and a
card with the time on it. There were two things written down for it and never
built: the look back over the lit planet, and a reason for the courier to have
been the one carrying the bag.

## How the day ends now

1. The last parcel is handed over and the Spire catches. The day runs on to
   the golden hour, as before.
2. **The look back** (`game/camera/Flyover`). Bea says "look at what you did
   on the way here", so the camera does: 14 seconds from low beside the
   lighthouse, the mountain past it and the sun going down, up to where the
   ground is a ball with lights on it. The hours run on to 18:42 underneath,
   so the lanterns come up as it climbs. Any key or a tap brings her down.
3. **The card**, over the festival. It looks like the last page. It says there
   is still one letter in the bag, and its only button goes to it.
4. **Bea.** "Wait. That was not the last one."
5. **The letter.** An envelope with her name on it; a seal to break; and then
   what is inside, in a hand (Caveat, SIL OFL, both alphabets, fetched when a
   letter is opened and not before).
6. She answers, and the sky does: fireworks in a shape, sky lanterns going up
   all round her.

Odd has a new line for anyone who talks to him between rounds: "Something
else rustling at the bottom of your bag? Leave it."

## It cannot be missed

- The card waits for her. If she is in a menu or talking to somebody when the
  evening comes, it is there when she is done. It used to give up, and the
  ending with it.
- Close the game anywhere before the seal is broken and the compass points at
  Bea next time: "One letter left". A game finished before there was a letter
  has it still to come (save version 6).
- Escape opens the envelope; it does not skip it.
- Once open it is read, whatever happens next, and it stays in the journal
  under Deliveries to be read again.

## Writing your own

Whoever shares the game can write the letter. `npm run dev`, then
`/tools/letter.html`: who it is to, the text, a signature, the character on the
seal, up to three answers, and a Telegram name for the answer to go to, if any.
It shows the letter as it will look and makes a link.

The letter is in the link and nowhere else: in the part after the `#`, which a
browser does not send to the server. The game keeps it on the device, and takes
it out of the address once it has been read (docs/45).

- A character costs one byte if it is a common one (Latin, Russian, the usual
  punctuation) and three if not, then base64. Six hundred characters of
  Russian add about eight hundred to the address.
- A checksum at the end. A link that lost its tail on the way shows the game's
  own letter, not half of somebody's.
- The words are drawn with `textContent` and nothing else, and a Telegram name
  has to look like one. An address can say anything.
- An answer opens `t.me/<name>` with the message already written. Sending it is
  still up to her. The letter then says so, and leaves a way to try again.

`?finale`, on a development server, opens the game on the last delivery, on a
save of its own.

## Three old faults it turned up

**Nobody had ever seen a firework.** Or a mote at a delivery, the dust of a
footstep, the steam off the Coil's pipes, the burst of a shard. The particle
system's material asked for vertex colours, its quad has none, an attribute
that is not there reads as black, and black added to the frame is nothing. It
has been so since the first commit. The fireworks could be heard. `FireflyCall`
even has a comment about this very trap. They also went off above the top of the
picture; they are over the mountain's shoulders now.

**The camera went through houses.** `three-mesh-bvh`'s fast raycast knows
nothing of instances: given an instanced mesh it tests one house at the middle
of the planet. Every imported house, gate and stone lantern is instanced, so
the camera had been going through all of them since they were indexed (docs/30).
Found because the cut to Bea put it inside her cottage. `instancedRaycast`
tests each copy through the same index.

**The rig was put down behind walls.** Cutting to behind somebody took one
shoulder without looking. `clearView` tries the other, and straight behind her
at worst.

## Tests

`npm run test:ending` walks it in a browser four ways at once, in about half a
minute: from the last delivery; with a letter from a link, one that tries to be
markup; on a phone, by thumb (docs/45); and in a finished game saved by the
version before this one.
