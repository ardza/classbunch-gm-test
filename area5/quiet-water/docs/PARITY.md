# Parity checklist vs the reference noise-monitor (Shy Safari)
Legend: ✅ matched · ➕ extra · ◐ differs · ✖ not built

Quiet Time uses **one continuous water landscape** (glacier → river → town → ocean, sky above) instead of
several interchangeable animal scenes. There is no scene picker anywhere.

| Feature | Status | Notes |
|---|---|---|
| Press Start, browser asks for mic | ✅ | one water journey, not 7 animal scenes |
| Mic loudness only, never recorded/sent | ✅ | no network code at all |
| Goal presets Silent / Independent / Partner work | ✅ | meter 15 / 30 / 50 |
| Draggable goal line on the meter | ✅ | mouse, touch, arrow keys |
| Meter optional on screen ("Show on screen") | ✅ | default off |
| Optional calibration 5 s silence + 5 s talking, retry if too close, "Calibrated", Recalibrate, "what the mic hears" | ✅ | |
| Microphone chooser | ✅ | |
| First item after 10-20 quiet s, then ~1 per 5 min | ✅ | jittered ±25 % |
| Pace Relaxed 8 / Normal 5 / Lively 2 + custom minutes | ✅ | |
| Short noises ignored | ✅ | needs ~0.1 s of cumulative over-goal time inside a 0.3 s window (speech trips it at once, one knock does not); stays latched until 1 s under the line |
| Clears within 3 s of quiet | ✅ | 1.5 s calm + 1.4 s fade |
| Too loud: scene clouds over, nothing new arrives | ✅ | a storm (rain and dark cloud) across the whole landscape |
| Too loud choice: run away (every word leaves right away) / pause scene | ✅ | words visibly run across the scene and off the edge; they stay in the word wall |
| Common / uncommon / rare + chance sliders | ✅ | |
| Collection that remembers everything | ✅ | one word wall for the unit, per class, with reset |
| Classes (separate collections) | ✅ | |
| Counter "arrived" vs "here now" | ✅ | |
| "Bring out every animal" | ✅ | "Bring out every word"; labels are packed so they do not overlap |
| Timer (numbers/circle/hourglass, movable, resizable) | ✅ | |
| Add text / draw on scene (ink colours, undo, clear) | ✅ | |
| Pause listening, Reset scene (confirm) | ✅ | |
| Present · float over other tabs (Document PiP) | ✅ | float needs Chrome/Edge; untested headless |
| Languages EN / ES / FR | ✅ | UI only; your words stay as you typed them |
| Projector friendly, no score/needle/red | ✅ | |
| No login, free, offline | ✅ ➕ | works offline (service worker) |
| Word + definition per item | ➕ | the point of this version; read-aloud option |
| Editable word list, JSON export/import | ➕ | no per-word scene field |
| Demo mode without a mic | ➕ | |
| **Show all words at once** preview | ➕ | requested extra, default off; zoom, no scene tabs |
| Multiple selectable scenes | ✖ | intentionally a single continuous scene |
| Seasonal/limited-time scenes, daily unlock | ✖ | not needed |
| Analytics | ✖ | none, on purpose |
