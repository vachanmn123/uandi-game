# Credits

## Audio

All clips live in `public/audio/` so the game runs offline. The long clips were
re-encoded to MP3 for the web — sources are the links below.

| File | Used for | Author | Licence | Source |
| --- | --- | --- | --- | --- |
| `applause.mp3` | cheering when a kid warms to you / end of game | **leezh** | CC-BY 3.0 | https://opengameart.org/content/applause |
| `classroom.mp3` | quiet classroom ambience loop (children playing, distance-softened) | **Pixabay community** | [Pixabay Content Licence](https://pixabay.com/service/license-summary/) | https://pixabay.com/sound-effects/search/children/ |
| `3pops.ogg` | UI / interaction blips (first 0.5s slice) | **wubitog** | CC0 | https://opengameart.org/content/3-pop-sounds |
| `vgmenuhighlight.ogg` | menu hover tick | **fupi** | CC0 | https://opengameart.org/content/8bit-menu-highlight |

CC-BY 3.0 requires attribution: the applause clip is by **leezh** from OpenGameArt.org.
The classroom ambience is from Pixabay's free children sound effects — see
<https://pixabay.com/sound-effects/search/children/>. Everything else is CC0 (public
domain) — credit given anyway.

The shipped `classroom.mp3` is a derived mix of that recording: high-passed at 110 Hz,
low-passed at 7 kHz, limited, and crossfaded into a 20 s gapless loop so it sits behind
the dialogue instead of screaming over it.

If you swap any of these out, keep the attribution table accurate.

## 3D art

Everything in the 3D scene — characters, classroom, corridor, props, the blackboard
and all wall text — is generated procedurally at runtime in `src/game/build/`.
No external models or textures are used, so there is nothing else to license.

## Branding

`public/branding/uandi-logo.png` is the U&I logo (red roundel + "BE THE CHANGE"),
supplied by the project owner. It is used on the title screen, the menus, the
favicon / apple-touch-icon, and as a sign on the classroom wall.

## Textbook covers

`public/textbooks/*.jpg` are page 1 of the five real U&I Foundational Literacy
workbooks — Letter Level, Word Level · Explorer / Navigator, Sentence Level ·
Explorer / Navigator. They were taken from U&I's own materials library at
<https://trainingandresources.softr.app/foundational-literacy> (
"WorkBooks!"), rendered from the PDFs and downscaled to 560 px wide. They are
U&I's own artwork, used here with the project owner's permission.

To refresh them, download the matching workbook PDF from that page and re-run:

```bash
pdftoppm -f 1 -l 1 -r 110 -png "<workbook>.pdf" cover
python3 - <<'PY'
from PIL import Image
im = Image.open("cover-01.png").convert("RGB")
w = 560
im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save("letter.jpg", "JPEG", quality=84, optimize=True)
PY
```

File names must match `COVERS` in `src/game/data/materials.ts`.

U&I is a registered charity; the mark belongs to them. This game is an unofficial
fan-made onboarding demo — see the note at the bottom of this file.

## Music / voice

None. Character dialogue is text; "voices" are the ambience clip above.
## U&I information

Volunteer facts shown in-game (2.5 hours/week, June–March, English/Math/Life Skills,
first-generation learners, 39 cities, ~30,000 volunteers, volunteer-run registered charity)
are taken from https://uandi.org.in/volunteer and https://uandi.org.in/.

This is an unofficial fan-made introduction for onboarding. It is not an official U&I product.
