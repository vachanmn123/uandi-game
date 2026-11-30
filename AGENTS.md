# AGENTS.md · U&I "First Class"

Handoff notes for an agent picking this up cold. Read §2 (domain model) before
touching any dialogue — it is the thing most easily got wrong, and it has been
got wrong twice already.

---

## 1. What this is

A short **BabylonJS** game that introduces a new volunteer to a U&I class. Five
chapters from walking in the door to the debrief. Built for onboarding, shown on
a laptop or phone.

- Stack: **Vite 5 + TypeScript (strict) + BabylonJS 7**. No framework. No backend.
- All 3D art is **procedural** (capsules, boxes, canvas textures). No model files.
- All UI is **DOM/CSS** overlaid on the canvas. No Babylon GUI.
- Progress persists in `localStorage`.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # tsc --noEmit && vite build  → dist/
npm run preview    # serve dist/
```

Deploy: static on Vercel via `vercel.json` (see §10).

---

## 2. Domain model — U&I (READ THIS FIRST)

U&I is a volunteer-run Indian charity teaching underprivileged children.
What the game must reflect:

**Classes are one-to-one, not lectures.**
- There is **no whole-class lesson, no board, no chalk, no lecture.**
- A volunteer takes **1–3 children** (the game assigns **one**) and teaches them
  **1:1**, sitting with them, working from that child's book.
- Once a child is assigned to a volunteer they are **bonded for the year**.
  **Nobody else teaches them.** Therefore: **no handover notes, no "next
  volunteer", no "continuing what the last volunteer did".** It is just you and
  that child again next Saturday. This was a real correction — the codebase has
  already been scrubbed of all such language.
- **~10 volunteers for 15 kids.** Some volunteers take two.
- **2–3 leaders** run a room. A leader is **also a volunteer** — they do not have
  a batch, they walk around and help. Leaders have **short informal names**
  (`Anu`, `Diya`, `Sanju`), not "Ms. Rekha". Keep the tone informal.

**Foundational Literacy levels** (`src/game/data/fl.ts`):
| level id | label | content |
|---|---|---|
| `letter` | Letter Level | letters a–z and their sounds |
| `word-explorer` | Word Level · Explorer | CVC words, sight words, picture matching |
| `word-navigator` | Word Level · Navigator | longer words, spelling patterns, phrases |
| `sentence-explorer` | Sentence Level · Explorer | whole sentences, punctuation, expression |
| `sentence-navigator` | Sentence Level · Navigator | passages, inference, own writing |

- Each level has **its own textbook** (topics are placeholders).
- Children are **assessed before the year starts, twice mid-year, and at the
  end**. The assessment — not the book — moves them up.
- `FL_LEVELS[level].confidence` (0..1) is used to weight how likely a child is to
  pick the right answer mat in the game. It is **not** a personality score.

**Debrief ritual:** everything at U&I **starts with a good thing**. In a circle,
each person says *"Hi, I am X. My good thing is Y. Class today was Z."* The good
thing must be **about their week, not about class** (e.g. "I met an old friend
and we ate golgappa"). Leaders open and close it.

**Address terms:** children call a female volunteer **akka**, a male volunteer
**anna** (never "didi"). This is tokenised — see §6.

---

## 3. Chapter flow

Defined in `src/game/game.ts` → `CHAPTERS` / `makeStage()`.

| # | title | file | what happens |
|---|---|---|---|
| 1 | Showing Up | `stage-arrival.ts` | Corridor outside Class 3. Talk to **Diya** (volunteer), then **Anu** (leader), then enter. Info card on how a centre runs. |
| 2 | Meeting the Kids | `stage-meet.ts` | 15 kids running around + 3 befriendable volunteers (**Diya, Sanju, Rhea**) + a crate of kits. Greet kids (`E`). At **4** greeted an info modal fires and the crate unlocks (you may stop early). Only children you spoke to can be picked later. |
| 3 | Kits & Seating | `stage-seating.ts` | Leader hands out **per-child kits**; you **pick one child** (restricted to met kids); the **materials pouch** is opened card by card (the fundraiser beat — `ui.pouch()`); they **walk to the sitting corner and sit opposite you**; then a real **1:1 session**: recap → new concept → 2 worksheet questions → bye → report. |
| 4 | Answer Dash | `stage-play.ts` | Game beat. Question on screen, 4 floor mats. Run to one, press `E`. Kids *and four volunteers* run too. 5 rounds. |
| 5 | The Debrief | `stage-debrief.ts` | Circle of 10 volunteers + Anu. The good-thing ritual, your turn, then the report card. |

`Chapter 3` is where the teaching simulation lives. The user's original brief said
"add a full class simulation later" — that has since been **built**; do not
re-introduce a "to be continued" placeholder.

### The 30-second cut (campaign mode)

`Game.mode` is `"full" | "short"`. The chapters live in `FULL_CHAPTERS` /
`SHORT_CHAPTERS` in `game.ts`; `new SeatingStage(g, { short: true })` switches
behaviour, so there is one stage class per chapter, not a fork.

| # | title | file | what happens |
| --- | --- | --- | --- |
| 1 | Meet Your Child | `stage-seating.ts` (`short`) | you spawn at the **door**, fifteen kids are already running around → the first kid you `E` becomes yours (their `greet` line, then **their** pouch) → walk to the mat, sit → recap + 2 concept beats + 1 worksheet question + bye |
| 2 | Join In | `stage-join.ts` | camera-fixed classroom + `UI.campaign()` popup |

- Reached from the title screen's second button, from the continue menu, or
  directly with **`?qr`** / **`?short`** / **`?mode=short`** (all bare-flag
  aliases, parsed by `isShortCutLink()` in `game.ts`; they skip the title and
  use the default profile). `?qr` is the one printed on QR codes — keep it short
  and value-free so a generated code stays low-density.
- **The short cut never touches `save.ts`** — `Game.saveNow()` and
  `runChapters()` both check `mode`. Sharing the link must not clobber a
  half-finished walkthrough.
- **There is no Answer Dash in the short cut.** Choosing a child by walking up to
  them is the interactive part; a menu picker was explicitly rejected as boring.
  `PlayStage` has no `short` mode any more — don't re-add one by reflex.
- The short cut reuses `SeatingStage`, so the kid wander (in `update()`), the
  per-kid `Say hi to X` interactors and the door spawn are all gated on
  `this.opts.short`. The full game still starts by the kits table.
- Pouch, lesson beats and the report card are all trimmed by opting into `short`
  in the stage, never by editing the shared data files.
- Campaign links (`data/campaign.ts`): fundraiser = the Ketto page, volunteer =
  `uandi.org.in/volunteer`. Swapping the fundraiser there updates every link.

### Stage lifecycle contract (important)
- Each stage extends `Stage` (`src/game/stage.ts`) and implements `start(): Promise<void>`.
- **`start()` resolving means the chapter is over.** `Game.playStage()` then fades
  out and disposes.
- Chapters 1–3 await a promise and call `this.finish()` from an interaction.
- **Chapters 4–5 must NOT use `finish`.** `start()` just returns. Calling
  `this.finish()` in stage-play crashed the game because the promise that assigns
  it came later (`this.finish is not a function`).
- `dispose()` calls `root.dispose(false, false)` — meshes go, **materials stay**
  because `colorMat` caches them per scene (see §7).

---

## 4. File map

```text
src/
  main.ts                 boot: WebGL probe, canvas sizing, try/catch around Game
  styles.css              all UI + touch + mobile styles
  game/
    game.ts               Game: engine/scene/camera, chapter runner, save, menus, Esc
    stage.ts              Stage base: root node, cameraSetup(), focus(), playerFacing
    save.ts               localStorage save/load/reset, freshState()
    camera.ts             FollowCamera: behind-player follow + reverse shot on speakers
    player.ts             Player: camera-relative movement, footstep audio
    input.ts              keyboard + touch stick + virtual key presses
    interact.ts           Interactor: nearest "press E" target + prompt
    ui.ts                 ALL DOM UI: title/setup, dialogue, modals, pouch reveal,
                          picker, roster, quiz bar, toasts, menus, touch controls,
                          address tokens
    labels.ts             projects world→screen DOM labels (nameplates, pointer)
    audio.ts              WebAudio: mp3/ogg clips + synth fallbacks + ambience loop
    types.ts              GameState, KidDef, KidOption, FlLevel, KidLesson, Profile…
    build/
      materials.ts        colorMat cache, canvas textures, signPlane (flip rules!)
      characters.ts       buildCharacter() chibi rig + animateRig()/turnToward()
      props.ts            desks, shelves, posters, noticeboard, level wall, logo, fan
      classroom.ts        the classroom (diorama shell + furniture + lights)
      corridor.ts         the waiting-room corridor
    data/
      kids.ts             15 children: personality, likes/dislikes, 3 responses each
      kid-lessons.ts      15 hand-written 1:1 sessions (recap/concept/worksheet/bye)
      materials.ts        what's inside a child's pouch + the real cover paths
      fl.ts               FL level metadata + confidence
      campaign.ts         campaign + volunteer URLs used by the short cut
      rounds.ts           Answer Dash questions
    stage-*.ts            the five chapters (see §3)
    stage-join.ts         chapter 3 of the 30-second cut: the campaign popup
```

---

## 5. State, saving and menus

`GameState` (in `types.ts`) holds cross-chapter progress: `greeted[]`, `approach`
(kidId → `"best" | "ok" | "bad"`), `bond`, `score`, `correct`, `rounds`,
`teachKid`, `lessonRight`, `lessonWrong`, `debrief[]`, `befriended[]`.

- Save key: **`uandi.first-class.v1`**, schema version in `save.ts`.
- Saves **as you play** — `Game.saveNow()` is called from `recordGreeting`, after
  choosing a child, etc. Chapter boundaries also save the *next* chapter.
- The save also carries `profile` (name + gender).
- Boot with a save → menu: **Continue** (shows `Kids met: N of 15 · Teaching X ·
  Answer Dash: N pts`) or **Start over**.
- `Esc` in play → same menu (Resume / Restart from the beginning).
- Resuming a half-met classroom restores the roster and the already-greeted kids
  (green ✓ nameplates, attached to you).
- **`?stage=arrival|meet|seating|play|debrief`** jumps to a chapter for QA. It
  bypasses the save system and does not overwrite it. `?stage=campaign` renders the
  short cut's final popup on its own; `?qr` (or `?mode=short`) runs the whole
  30-second cut, exactly as a scanned code would.

`Game.restoreRoster()` rebuilds the kids roster from state on every chapter, so
later chapters don't show `0 / 15`.

---

## 6. Content conventions

### Dialogue
- All dialogue goes through `UI.dialogue({ speaker, sub, initial, accent, text, options, focus })`.
- Markup inside text: `**bold**`, `__emphasis__`, `` `key` `` (renders as a key cap).
  Parsed by `setRich()` — **never pass HTML**.
- `focus:` is a world `Vector3` of the speaker's head. The camera cuts **behind
  that speaker** for a reverse shot (§8). Pass the child's head when they are
  answering, omit it when you (the volunteer) are teaching.
- `initial` is the avatar letter. **Check it matches the speaker** — Diya was
  showing "R" for a long time because she used to be "Riya".

### Address tokens (akka/anna)
Children's lines contain `{Address}` / `{address}`. `UI.setAddressTokens()` fills
them from `Game.profile.gender` (female → akka, male → anna). `el()` and
`setRich()` substitute on render. **Never hardcode "didi"/"akka" in data.**

### Kids (`data/kids.ts`)
Each child has: `id, name, age, behaviour, energy, level, topic, colour, accent,
skin, hair, hairStyle, tagline, likes[], dislikes[], learning, strength, greet,
options[], insight, flag?`.

- `options` is **exactly 3 hand-written responses** with `grade: "best" | "ok" |
  "bad"` and a `reply`. Do **not** reintroduce shared/generic options — that was
  a user complaint. Responses must be specific to that child.
- `behaviour` drives movement in chapter 2: `runner | orbiter | shy | showoff |
  copycat | shadow`. **They must move freely**; a child that tracked the player
  looked "on a leash" and was explicitly rejected. Greeted children wander
  randomly and only check in on you ~22% of the time.
- `flag: "priority"` (Gopal) / `"also-watch"` (Arjun) feed the debrief.
- Ids: aarav, meera, kabir, fatima, rohan, ananya, dev, priya, imran, lakshmi,
  arjun, zoya, nikhil, sana, gopal.

### 1:1 lessons (`data/kid-lessons.ts`)
`KID_LESSONS: KidLesson[]` + `lessonFor(id)`. Each: `recap` (question),
`concept: { title, beats[] }`, `worksheet` (exactly 2 questions), `bye`. Questions
are `{ prompt, options[], answer, right, wrong }` — reactions in the child's
voice. Content must be plausible for that child's FL level.

### The materials pouch (`data/materials.ts` + `UI.pouch()`)
When the leader puts the pouch in your hands (chapter 3), `ui.pouch()` shows it in
the middle of the screen with one big **OPEN** button. Opening it deals the
contents **one big card at a time**, centred, each on its own click; after the
fifth the whole pouch fans out at once (`showAll()` → `.pdeck`) as the payoff.
- `kitContents(level)` is the single source of truth for what's inside, and it
takes the child's level because the textbook is printed per level.
- The textbook card shows a **real cover** from `public/textbooks/` (the actual
  U&I workbook PDF, page 1) via `KitItem.image`; the other four items draw
  line-art icons. See `CREDITS.md` for how the covers were made.
- Nothing is on a timer: `OPEN` reveals card 1, every later card needs a click /
  `E` / `Space` / `Enter`. `nextAt` (320 ms) stops a double-tap skipping a card,
  and `readyAt` (after the finale) stops a fast clicker closing before the deck
  lands. The whole thing is one `await` that cannot dead-end.

---

## 7. BabylonJS gotchas (all learned the hard way)

**Lighting — the #1 crash-looking bug.** `PointLight.intensity` is not 0–1.
Values like `70` blow the entire scene to pure white. Keep `0.25–0.5` and set
`.range`. This caused "the whole game is white".

**Cutaway diorama.** The follow camera lives *outside* the room, so:
- **no ceiling** (a ceiling hid every child — looked like a white screen),
- the **front wall is a low parapet** (`0.85` tall),
- the classroom door is **open** (a closed panel sat between camera and player).

**Wall textures / mirroring.** `MeshBuilder.CreatePlane` normal is `-Z` and `u`
increases along local `+X`. Consequences:
- `signPlane()` in `materials.ts` has a `flip: "u" | "v" | "none"` option. Signs on
  the back wall need `flip: "v"`; canvas-drawn chalk needed an extra canvas mirror
  on top. **Always verify text by screenshot after moving/adding a sign.**
- **File textures** (`Texture`, e.g. the logo) need the **u** flip only (verified
  by rendering the same PNG with none / u / v / u+v side by side and comparing).
  A plane's `u` runs opposite to what a viewer on its `+Z` side expects, so
  everything on a plane reads left-right mirrored. Canvas signs need **u and v**
  on top of that, because `DynamicTexture.update(false)` also skips the v flip a
  file texture gets from `invertY` — which is why every canvas wall sign is
  currently upside down (`signPlane` only applies the u flip).
- `backFaceCulling = false` means you see the back face (mirrored) instead of
  nothing — that's why mirroring appears rather than the mesh vanishing.

**Unlit sign material.** `diffuseTexture` **and** `emissiveTexture` both set with
white colours renders white; `emissiveTexture` **alone** also renders white.
`diffuseTexture + emissiveTexture + disableLighting` is what actually shows the
art. Verified by A/B testing four variants.

**`DynamicTexture`** — draw, then `tex.update(false)`. Repaint in place with
`redrawTexture()`.

**Materials** — `colorMat(scene, hex)` caches **per scene**, so the scene lives
across chapters. Don't dispose materials on stage teardown.

**Character rig** (`build/characters.ts`) — authored at `NOMINAL = 1.26` then
`root.scaling` to the desired height. `animateRig(rig, dt, { speed, hopY, lean })`
drives legs/arms/bob. Floor-sitting pose is `sitPose()` in `stage-seating.ts`
(also used by volunteers). A child must visibly **walk to the seat** before sitting.

**DOM labels** beat in-scene GUI text: `LabelLayer` projects `Vector3` → screen px
each frame. Returns `null` from the getter to hide an entry.

---

## 8. Camera (`camera.ts`)

`FollowCamera` wraps a Babylon `FreeCamera` (not `ArcRotateCamera`) so position
can be clamped inside the room.

- **Follow mode:** sits `dist` behind the player (`pitch`, `targetY`, `bounds` per
  stage via `Stage.cameraSetup()`), swings behind the facing only while moving,
  mouse-drag orbits, wheel zooms.
- **Fixed mode:** used by the debrief (`position` + `target`).
- **Reverse shot:** if a speaker `focus` is passed, the camera relocates **behind
  the speaker** (`speaker + awayFromListener*2.3 + side*0.85 + up*0.7`) and looks
  at them, with a faster lerp so the cut lands. Aim-only rotation was rejected —
  in a 1:1 the two people are 2 units apart, so re-aiming was a few degrees and
  invisible. **The user explicitly asked for "behind the kid".**
- Always pass a **real `Vector3`** as focus. A plain `{x,y,z}` object produced
  `NaN` positions.

---

## 9. Input (`input.ts`)

Two edge sets on purpose:
- `justDown` — cleared every render frame, for game input.
- `uiDown` — **only cleared when consumed** (`consumeUi` / `clearUiEdges`).

Reason: the UI polls at 40 ms, far slower than a frame, so polling `justDown`
silently dropped key presses (menus seemed unresponsive). UI must use
`pressedUi()` / `consumeUi()`; each UI element calls `input.clearUiEdges()` on open
so a press doesn't leak into the next prompt.

Touch: `setStick(x, z, run)`, `clearStick()`, `pressVirtual("KeyE")`. The stick
runs when magnitude > 0.82. Controls are built only when `(pointer: coarse)` or
`ontouchstart` exists, and are hidden on desktop.

---

## 10. Deployment

Vercel, fully static. No env vars, no server, no database.

- `vercel.json` — framework `vite`, `npm run build` → `dist`, immutable caching for
  `/assets` and `/audio`, `nosniff` + referrer policy.
- `vite.config.ts` — splits `@babylonjs` into its own chunk (app chunk ~145 kB,
  engine chunk ~5.1 MB / ~1.1 MB gzip). **Build target is `es2019`** so `?.`/`??`
  are transpiled (older Safari reports a parse error as `"Script error."`).
- Audio is `public/audio/*` — the long clips were re-encoded to MP3 (92 kB
  applause, 198 kB classroom ambience, down from 3 MB of WAV). The ambience
  (`classroom.mp3`) is a 20 s gapless loop of children playing, high-passed at
  110 Hz and low-passed at 7 kHz so it sits behind the dialogue instead of
  screaming over it. Attribution in `CREDITS.md` is required
  (one is CC-BY).
- Repo: `github.com/vachanmn123/uandi-game`. `git push origin HEAD` deploys if the
  Vercel project is connected.
- `?stage=` debug jumps work in production (useful for demos).

---

## 11. Verifying changes (no browser automation available)

There is **no Playwright/Puppeteer**. What works:

```bash
# 1. serve the real build
npm run build && npx vite preview --port 5180

# 2. screenshot (fresh profile each time, or Chrome hangs)
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --enable-unsafe-swiftshader \
  --user-data-dir=/tmp/sp$RANDOM --hide-scrollbars \
  --window-size=1280,800 --virtual-time-budget=12000 \
  --screenshot=/tmp/shot.png "http://localhost:5180/?stage=meet"
```

Then read the PNG (the `read` tool renders images) and **crop + upscale** with PIL
to check small text.

Hard-won tips:
- **Do not wrap Chrome in `timeout`** — it kills the parent and the renderer dies
  with "No rendezvous client". Let the command run.
- If screenshots start hanging, `pkill -f headless=new` and use a **new
  `--user-data-dir`**.
- `--enable-unsafe-swiftshader` is required or you get "WebGL not supported"
  (which is what the in-page overlay will show).
- For **interaction** tests, drive CDP over a WebSocket from Node (`fetch` the
  `/json` list, `Runtime.evaluate`, `Input.dispatchKeyEvent` / `dispatchTouchEvent`,
  `Emulation.setDeviceMetricsOverride` + `setTouchEmulationEnabled`). Key events
  need `code` **and** `text` or they may not fire handlers.
- `tsc --noEmit` is the source of truth for "does it compile". The in-editor LSP
  cache goes stale after renaming files; if it reports phantom errors, trust
  `tsc` + `vite build`.

---

## 12. Known issues / next steps

1. **Mobile Safari reportedly fails with `"Script error."`** while Chrome works.
   Mitigations already shipped: es2019 target (transpiles `?.`/`??`), WebGL
   pre-flight with an actionable message, an error overlay that now prints the
   real message/stack/`file:line:col`/user agent, explicit canvas sizing, and
   `noscript`. **If it still fails, read the overlay text** — it now names the
   cause. Prime suspects: an in-app browser (Instagram/WhatsApp block WebGL) or an
   iOS version lacking `Element.replaceChildren` (needs a polyfill).
2. **Bundle is dominated by Babylon** (~1.1 MB gzip). The fix is replacing
   `@babylonjs/core` barrel imports with deep per-module imports so Rollup can
   tree-shake. Not done — wide change, ~20 files.
3. **Side-wall posters** in the classroom share `signPlane` with the noticeboard
   and were never individually verified for mirroring. Cheap to check by
   screenshot; adjust with the `flip` option.
4. The 1:1 session pacing (how many lines before each question) has only been
   driven programmatically, never played by a human end to end — tune by feel.

---

## 13. Style

- TypeScript **strict**, `noUnusedLocals`. Keep `tsc` at zero errors.
- 2-space indent, double quotes, semicolons, `import type` for types.
- Comments explain **why**, especially for the Babylon workarounds above.
- UI text never uses innerHTML — `setRich()` / `textContent` only.
- Prefer data-driven content (kids, lessons, rounds) over hardcoding in stages.
