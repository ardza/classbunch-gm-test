# Research: what Shy Safari (shysafari.com, by teacher.dev) does

Sources read: shysafari.com (home, /about, /privacy, sitemap) and teacher.dev/apps/shy-safari.
The app's own help text and its UI text strings (setting labels) were read to list features.
No code or art was copied; "Quiet Time" is an original build.

## Core behaviour
- Free, no ads, no login/sign-up, nothing to install. Runs in a browser, built for a projector / interactive whiteboard (works on tablet/phone too).
- Mic is used only to measure loudness as a single number moment to moment. Never recorded, saved or sent anywhere.
- No score, no needle, no red warning light. Calm scene slowly fills with shy animals.
- Settings, calibration and each class's collection are saved in the browser (localStorage) on that computer.
- Scenes (7 + seasonal): Savanna, Coral reef, Deep space, Prehistoric floodplain, Forest/woodland, Jungle/rainforest, Arctic sea ice (+ limited-time Halloween, Mythical creatures).
- Start screen: pick scene, press Start, browser asks for microphone.

## Volume goal
- Presets: Silent (no talking), Independent (quiet whispers), Partner work (conversation voices). Internally goals of ~15 / 30 / 50 on a 0-100 meter.
- Draggable goal line on the meter to anywhere between.
- Meter ("Noise Meter") can be shown on screen over the scene ("Show on screen", off by default). Text: "Animals arrive while the room stays left of the line".
- Calibration (optional): "Calibrate this room" = Step 1 quiet room (5 s of silence), Step 2 normal talking (5 s). Fit meter to microphone; shows "Calibrated" and Recalibrate; retry if the two samples are too close together; shows what the mic hears.
- Microphone chooser (Default / Microphone N / Connect microphone); "microphone blocked" / "no longer available" / "unsupported" messages with Try again.

## Arrival of animals
- First animal after 10-20 quiet seconds, then about one every 5 minutes of quiet work.
- Pace presets: Relaxed (8 min), Normal (5 min), Lively (2 min) + "About one animal every [ ] minutes" custom.
- Chance sliders (Advanced): chance of common / uncommon / rare (three tiers: Common, Uncommon, Rare).
- "Bring out every animal" (Try it out) summons all.
- Counter option: "Count animals as they arrive" with mode "Total animals arrived" (keeps counting) or "Animals here now" (goes down when they run away).

## Too loud
- Short noises ignored: must stay over the goal ~6 s if just over, ~1 s if much louder.
- Scene clouds over (savanna dust haze, reef murky water, space interference, river mist, forest fog, jungle downpour, Arctic whiteout). No new animals while too loud.
- Clears within ~3 s of quiet.
- Setting "When it's too loud": (a) Animals run away (default): scene freezes, then one animal, then a few more every 5 s run off the edge (space: fade to static); (b) Pause the scene: animals hold still, nothing removed, progress to next animal waits.

## Collection
- Per scene: all animals listed, "Not seen yet" for unspotted, "Seen N", tier badge (Common/Uncommon/Rare). Remembers everything the class has spotted.
- Classes: add / rename / delete classes ("Each class keeps its own animals and its own collection"), change class from top bar. Default "My class".

## Controls / extras
- Top controls: Scene change, Animals (collection), Timer, Add text, Pause (stop listening for a moment so you can talk), Reset (empty this scene and start over - confirm), Settings, Present / Exit present mode, "Float over other tabs" (Document Picture-in-Picture mini window), Change language.
- Timer: minutes + seconds, Start/Pause/Resume/Reset, style Numbers / Circle / Hourglass, draggable + resizable, "Time's up!", close.
- Add text: type or draw on the scene; ink colours (dark/red/blue/green), undo, clear drawing, delete.
- Languages: English, Spanish, French (UI).
- Pages: About, Privacy, "How it works" guide with FAQ.
- Limited-time seasonal scenes with "new animal every school day" (Halloween). Not mirrored.

## Not mirrored on purpose
- Seasonal / daily-unlock scenes, their art, their branding, Cloudflare analytics (we have none).
