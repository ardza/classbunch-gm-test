# Quiet Time: a classroom quiet monitor (Units and Fun)

**The first screen is a chooser with two big buttons.** **Units** opens the Unit Library (browse grade 3-5 units by name and open one A-Z word list per unit, or create your own). Grade 5 **Water** is still the hand-wired experience described below (placed art); the library opens it as `water-both`, and `water` / `water-p2` still load for old links. **States & Capitals** is in the library under Grade 5.
**Fun** is a fun scene that reacts to the room: **Lava Lamp**, **Monkey Chain**, and **Balloon House**. The chooser is a small registry in `js/hub.js`
(`Hub.register('fun', {id, name, blurb, icon, open})`), so more fun scenes can be added later. Units has an `open()` handler that goes straight to the library; a Fun button with one item opens it straight away, and with several it opens a short list. From a unit's start screen, **Back to Units** returns to the library, and **Back** on the library returns to the chooser.
URL shortcuts: `?fun=lava` (open the lamp), `?fun=monkeys` (Monkey Chain), `?fun=balloons` (Balloon House), `?unit=water`, `?units=1` (open the library), `?demo=1` / `?mic=1` (start right away; alone they start the water unit like before). A saved or bookmarked path that used to open the old Units list (Water / Water Part 2 / States) now lands in the library.

## Fun: Lava Lamp (`js/lava.js`)
Quiet room: the wax heats up, rises, stretches, merges and splits (metaballs drawn on a canvas, all in code, no images). Loud room: it slowly
cools, sinks and settles into a puddle at the bottom and the glow dims a bit; quiet again and it warms up and rises. It uses the same listening
engine as Units (short noises ignored, latched "too loud"), the same goal / calibration / demo-mode controls, and shows no score, needle or red.
**🎨 Lamp colors** (top bar or the start screen) opens a live-preview panel: big look swatches (Sunset, Ocean, Toxic Glow, Cotton Candy, Galaxy, Fire,
Rainbow = slowly cycling hues), color pickers for wax 1, wax 2, liquid and room glow, sparkle on/off, glow strength, blob size and blob count.
Choices are saved in this browser, and to the account when signed in (`qw:lava`). Tests: `tests/quiet-fun.test.js`.

**Size and warm-up.** The lamp is scaled to fill the screen (about 92% of the height on landscape screens, below a small top margin so the top bar does not cover it; full width in portrait).
It starts as a cold, dim, settled puddle. `heat` (0 to 1) grows only with continuous quiet: `WARM_SECONDS = 10` (soft glow and wobble, then the wax softens, then blobs lift off at heat 0.25 and are visibly rising within about 8 to 10 seconds).
Loud noise cools it more slowly than it warms (`COOL_SECONDS = 30`), and only while the room is actually over the goal, so a short spike does not wipe the warm-up; about 30 s of loud settles it back to the puddle. Constants are at the top of `js/lava.js`.
`?warm=3` (seconds) shortens the warm-up for testing; `?speed=N` also speeds heat. Tests: `tests/lava-warmup.test.js`.

## Fun: Monkey Chain (`js/monkeys.js`)
One monkey starts hanging from a branch. Every minute (default; 15 seconds to 5 minutes in Chain settings) another links on. There is no cap: the tree grows and the camera zooms out so the whole chain stays in view, even at hundreds of monkeys (drawing is simplified when zoomed far out). If the room is louder than the limit they all fall and it starts over with one. Original canvas art of hanging cartoon monkeys; on-screen name is Monkey Chain (not a licensed toy). Interval and best chain are saved in `qw:monkeys`. Chain settings include **Reset best** (with a confirm step) to clear the saved best chain. Tests: `tests/monkeys.test.js`.

## Fun: Balloon House (`js/balloons.js`)
A cute house starts on the ground. At the default 60 s per balloon (15 s to 5 minutes in House settings) it leaves the ground after about 5 minutes, is solidly in the sky at 10, and reaches space by 15, then keeps rising slowly with no cap (`altitudeOf`, `ALT_KEYS`; stage edges `GROUND_MAX`, `SKY_END`, `SUN_END`, `SPACE_IN0`). The house also creeps up between balloons (`driftFrac`) so there are no jumps. The camera zooms out so the cluster stays in view. Ground shows only grass, fence, tree and flowers; the sky band shows clouds, birds and a small propeller plane towing the banner (one pass every 60 to 90 seconds of scene time; never at ground level or in space); space shows stars, moon, planet and the UFO, plus a shooting star (bright head, long fading tail) roughly every 2 to 3 minutes and an alien that appears only after 3 minutes of quiet in space (scene time, `?speed=` scales it, sinking out of space resets it). Noise over the limit pops balloons one at a time and the house sinks. Bottom bar: the balloon count only. Settings (`qw:balloons`): interval, banner, and the old `best` value kept for older saves (no best display). **Banners** (defaults: “Great job, class!” and “Have a great day!”; teachers can edit the text, add one more, or remove extras, up to 3; a blank line falls back to that slot’s default so the plane never tows an empty banner). Saved in `qw:balloons` as `banners` (older `banner` keys are ignored). Each pass picks one at random (seeded by `?seed=`). Red lettering, banner sized to its words, up to 24 characters, run through a short classroom word filter. Edit from the Banners button on the scene or from House settings. Shortcuts: `?fun=balloons`, `?demo=1`, `?speed=`, `?pace=`, `?seed=`. Tests: `tests/balloons.test.js`.

## Fun: Bouncing Pictures (`js/bounce-pics.js`, console switch `qt-bounce-pics`: Free, starts Off)
A standalone Fun scene (not part of any unit). The teacher adds up to 5 pictures with the existing Quiet Time pictures code (`pics.js`): each is cropped into a big round ball with a colored border. With no pictures, 5 smiley faces drawn in code are used. One ball bounces at the start; one more comes out every 15 seconds of quiet, up to 12 (the pictures are reused). Too loud (the engine's latched "too loud"): no new balls and the balls slow down. Pause holds everything, Start resets to one ball. Reduced motion drifts at a fifth of the speed. The balls stay between the toolbar and the bottom of the screen. Setup (the Pictures button) shows "Use your own photos. Please don't upload pictures of students." Pictures are stored by `pics.js` only (localStorage `qw:pics:v1`, and the account when signed in); the scene stores nothing itself. It hooks into `App` from its own file, so `main.js` is untouched. Test: `tests/qt-bounce-pics.test.js`.

## Units: Chapter 1, Water

A free, original web app for the projector. While the class stays under the volume goal, shy **water vocabulary words**
(glacier, evaporation, canal, aquifer…) come out one at a time, each drawn as a little cartoon and shown with a big,
kid-friendly **definition**. Get too loud and the scene clouds over (a storm across the whole landscape) and the words immediately
run away or freeze. It was built to work like a "shy animal" noise monitor, but with the teacher's own vocabulary.

There is **one continuous scene**: a glacier and mountain on the left, a river through the valley, a town
(reservoir, dam, water tower, treatment plant, canal, channel) in the middle, the ocean on the right, and sky,
atmosphere and clouds above. All 36 words appear in the part of the landscape where they belong. There is no
scene picker.

No score, no needle, no red warning, no login, nothing recorded. Everything is drawn in code (no image files),
it works offline after the first visit, and it runs from any static host (GitHub Pages is fine).

## Run it
* Open the GitHub Pages link (HTTPS is needed for the microphone), or run `python3 -m http.server` in this folder and open
  http://localhost:8000 (localhost counts as secure).
* **No microphone?** Press **Try without a microphone (demo)**. A slider (and holding the **Space bar**) pretends the room is loud.
* URL shortcuts for demos/tests: `?demo=1` (start in demo mode), `?mic=1` (start with the mic),
  `?speed=30` (fast clock so words arrive quickly), `?nosw=1` (no service worker).

## The 36 words
They all live in the same view, in the place that matches the idea:

* **Mountain and river:** glacier, watershed, stream, runoff, freshwater, transpiration, erosion, river, infiltration, groundwater, aquifer, lake, wetland, flood
* **Sky and cycle:** water cycle, atmosphere, cloud, water vapor, condensation, precipitation, rainfall, evaporation
* **Town:** reservoir, dam, water tower, water treatment, conservation, irrigation, pollution, drought, canal, channel
* **Ocean:** ocean, saltwater, collection, ice cap

Words are **common / uncommon / rare**. Rare ones sparkle gold and many sessions will not see them.

## Make your own unit (edit the words)
1. In the app press **Edit word list**. Add, edit, duplicate or delete words, definitions, rarity and picture
   (40 pictures to choose from). You can rename the unit title. Changes save in the browser automatically.
2. **Export JSON** downloads the list; **Import JSON** loads one (so you can keep one file per unit or share with other teachers).
   Older lists that still have a "scene" field are accepted; that field is ignored.
3. Or edit **`js/words.js`**, the single data file the defaults come from, and re-deploy.
4. **Reset to water unit** restores the original list.

## Settings (all of them are in the ⚙ panel)
Microphone chooser · noise meter on screen · draggable goal line · Silent / Independent / Partner work presets · optional
calibration (5 s silence + 5 s talking) · too-loud behaviour (words run away / pause the scene) · pace Relaxed 8 min / Normal 5 /
Lively 2 + any custom minutes · count words (arrived / here now) · chance of common / uncommon / rare · definition pop-up length ·
read words aloud · language (English, Español, Français) · demo speed · bring out every word ·
**Show all words at once** (preview mode, default OFF: every word and its definition appear together, nothing waits for quiet;
the tiled view has zoom, but no scene tabs).
Top bar: word wall (one collection for the whole unit), timer (numbers / circle / hourglass, movable + resizable), add text / draw on the scene, pause listening,
reset scene, Present, float over other tabs (Chrome/Edge), classes (each class has its own word wall).

See `docs/RESEARCH-shy-safari-features.md` for the feature research and `docs/PARITY.md` for the checklist.

## Privacy
The microphone is turned into a single volume number on the computer many times a second. Audio is never recorded,
stored or sent anywhere; the code has no network calls at all. Settings, calibration, word list and word walls live in this browser's localStorage.

## Tests
`tests/e2e.js` (Playwright, headless Chromium): run `python3 tests/make-wavs.py`, serve the folder on :8765, then `node tests/e2e.js`.
Uses both the built-in demo mode and a real `getUserMedia` fake microphone (`--use-file-for-fake-audio-capture`).


## Chapters (adding more later)
Quiet Time is the app; **Water** is its first chapter. A chapter is a word list plus a scene:

* word list: `window.WATER_DEFAULT` in `js/words.js`, registered with `Chapters.add({ id, name, scene, data })`
* scene: a draw function for the 1920x1080 stage, registered with `Scenes.register(id, fn)` in `js/scenes.js`
* names: add `chapter_<id>` to `js/i18n.js` (EN/ES/FR). The app shows "Chapter: Water" under the title and at the top of Settings.

There is intentionally no chapter picker yet; `Chapters.current()` returns the chapter in use (Water). Saved data
keeps its old `qw:*` storage keys so nothing a teacher saved is lost by the rename. The web address is `/quiet-water/` on mrsardagna.com.

## Meter on screen
With "Show on screen" on, the HUD shows only the meter and its goal line (no words). Silent / Independent / Partner
presets live in Settings.

## Lightning (Units)
While the storm is fully in (too loud), one soft bolt and a brief screen flash appear, then a random 1 to 3 seconds of quiet before the next one
(one smooth pulse, never more than one flash a second). Drawn in `Scenes.weather` (`js/scenes.js`). The old light box on the right during rain was a
flat fog `fillRect`; it is now a soft radial fade with no hard edges.


## States & Capitals (unit)
Quiet Time > **Units** now offers **Water** and **States & Capitals**. A greyed-out map of the United States fills in while the room stays quiet: one state at a time takes a color, a star marks its capital and the capital's name appears on the map. A big banner at the bottom shows the newest state and its capital ("Capital: Jefferson City") and a count (`12 / 50`). When the room gets loud (same listening engine, short noises ignored, "too loud" latches) all the colored states fade out together over a couple of seconds; when it is calm again the map starts building from the beginning. Add text, Add picture/drawing, Timer, Pause, demo mode and calibration all work as in the other scenes.

* **Pace**: 6 seconds per state by default (about 5 minutes for all 50). **Map options** (top bar or Settings) set Fast 3 s / Normal 6 s / Slow 10 s, turn **capital names on the map** on or off (the star stays), and **Start the map over**. Saved in `localStorage` key `qw:states`.
* **URL shortcuts**: `?unit=states` opens it, `?demo=1` starts in demo mode, `?speed=N` speeds the clock like the other scenes, `?pace=S` sets seconds per state, `?seed=N` makes the order repeatable. Test hooks: `States.setLit(n)`, `States.stats()`, `States.litNames()`, `States.seed(n)`.
* **Map data**: `js/states-data.js` holds simplified outlines of the 50 states (Alaska and Hawaii as insets) as compact SVG path data, plus each capital's position. Source: US Census Bureau cartographic boundary files (a US government work, public domain) via the `us-atlas` TopoJSON (ISC license), already in the Albers USA projection; simplified and converted by `tools/build_states_data.py`. Nothing is downloaded when the page runs. The 50 capitals were checked to fall inside their own state outlines (`tests/states.test.js`).
* Offline cache is `quiet-water-site-v41` (includes `js/states.js`, `js/states-data.js`, `js/monkeys.js` and `js/balloons.js`).

## Unit Library (grade 3-5 units and "Create your own unit")

* **Where**: the **Units** card on the Quiet Time chooser (also `?units=1`). The card uses the blue open-book icon (the same Units icon as Chalkboard's mock). **Tabs** at the top show one group at a time (Grade 3, Grade 4, Grade 5, My units). The last tab is remembered in `localStorage` key `qw:lib-tab:v1` (a `qw:` key, so it can sync). With no saved tab it opens on Grade 3, or on My units if the teacher already has a custom unit. A **search** box filters unit names and words across every grade as you type, with a clear button and a "No units match" message. Back and **Create your own unit** stay in a sticky header. Cards are compact (name and word count, 16px or larger) so a whole grade fits at 1440 without scrolling. Each unit is **one combined A-Z word list**: picking a unit opens the normal start screen with every word (its `<unit>-both` chapter; Water is `water-both`). There is no part dialog. The combined list drops repeats ignoring capitals, keeps each word's definition (and example, when the data has one), and sorts A-Z ignoring capitals and accents (`Chapters.combine` in `js/words.js`). The older chapter ids `<unit>-1` / `<unit>-2` (and `water` / `water-p2`) still load, so saved lists, progress and old links keep working.
* **Word picker** (console switch `qt-word-picker`, Free, starts Off; added through `api/features.php` + `php tools/feature_tiers.php --write`, saved console values win): when it is On, picking a unit (or one of My units) opens a word picker first: A-Z checkboxes (all checked the first time), **Select all** / **Clear all**, a live "n words picked" count, and **Start** (off at 0 words). Unchecked words are saved per unit in `localStorage` key `qw:picks:v1` (`{ v: 1, units: { <chapter id>: [unchecked words] } }`, synced like the other `qw:` keys). Quiet Time then runs, shows on the word wall and in Show all with only the checked words, and the start screen says "Using 12 of 33 words" with a **Change words** button. Esc or **Close** closes the picker and focus goes back to the unit card. With the switch Off (or on a page without the switch scripts) a unit opens all its words. States & Capitals never gets the picker. No unit or week numbers are in the data or on screen. Grade 5 also includes **States & Capitals** (opens its own start screen, no part picker).
* **Data**: `js/units-data.js`, generated by `tools/build_qt_units.py` from the unit JSON files in `/workspace/mrsardagna-units-regroup` (the regrouped lists; the script looks there first, then `/workspace/mrsardagna-units`, which still holds the older grouping; those files are not inside this git tree). That set already has **coastal** (not "costal") and **ghost town** (the two PDF entries merged). The script keeps only grade, unit name, part, and each word's term and definition (and an example sentence, when a word has one),  and refuses a definition that mentions a unit or week number. Grade 4 **Nature**, **Invaders** and **Habitats** are the fallback titles from that source (the PDF Unit Theme line was blank); they are shown by those names, never by unit number. Grade 5 **Water** is not repeated: the library points at the hand-wired `water` / `water-p2` chapters in `words.js`, and adds the combined `water-both`. In the data every unit is split by word type, not by week: part 1 holds the subject words and part 2 the academic words, each in A-Z order, about 14 to 17 words, with a few of our own words added. On the page the two parts are shown as one A-Z list (`-both`); each part is still a normal `Chapters` entry (ids like `g3-helping-others-1`, `-2`, `-both`; the ids never change), so old links and saved lists keep loading. Imported words have no placed positions (the scene packs them) and get a plain scene picture and a spread of common/uncommon/rare from a hash of the word.
* **Create your own unit** (`js/units-tab.js`): a name (40 characters), up to 30 words (word 30 characters, meaning 140), up to 20 units. Saved in `localStorage` key `qw:units:v1`, which the account sync copies like every other `qw:` key when signed in. Edit and Delete (Delete asks first). A custom unit is a chapter with `custom: true`; its words always come from the saved unit, so the start screen shows **Edit this unit** instead of the Water word-list editor.
* **Premium**: the button has `id="createUnit"`, the hook that `accounts-features.js` / `accounts-switches.js` use for the `edit-qt-units` switch (lock badge, Premium dialog, grayed with a Coming soon tag, or hidden when switched off; a saved `custom-units` value is still honored until `edit-qt-units` gets its own saved value); `units-tab.js` also asks `window.MAFeatures.locked('edit-qt-units')` before opening the form. Browsing built-in units is never gated.
* **Kid-safe text**: names, words and meanings are checked against the Balloon House banner blocklist (`Balloons.blockWords`, a read-only copy of the list in `balloons.js`; whole words, over the full text). The same check runs again when a saved unit is loaded.
* **Hooks for the next branch (pictures and backgrounds)**: `Units.customToChapter(unit)` (read `unit.ext` / `word.ext` there), `Units.hooks.editor.push(fn(box, draft))` (an empty `#ueExtras` box is in the form), and `ext` objects are kept as-is on save.
* **Translations**: the new Spanish and French strings in `units-tab.js` and the `chapter_water-both` lines in `i18n.js` are machine translations and need a native-speaker check. Unit names and words stay in English (they are content, like the Water words).
* Tests: `QT_PORT=8930 node tests/qt-units-tab.test.js`.