# Solar System unlock banner: facts and sources

When a body lights up in the Solar System Fun scene (`quiet-water/js/solar-system.js`, `FACTS`), a bottom banner shows its name and three short facts:

1. **Temperature**: the average in °F, with a familiar comparison. The banner says which temperature it is: "on average" (rocky planets), "at the surface" (Venus, and the Sun's visible surface) or "at the cloud tops" (Jupiter, Saturn, Uranus, Neptune).
2. **How heavy things feel**: two familiar objects, for example "At the cloud tops, a backpack feels as heavy as a bowling ball". This uses NASA's surface gravity compared with Earth's.
3. **Moons**: the current confirmed count from NASA.

All banner wording is original.

## Banner text, body by body

| Body | Temperature fact | How-heavy-things-feel fact | Moons fact |
|---|---|---|---|
| Neptune | About −328°F at the cloud tops, colder than a freezer (0°F) | At the cloud tops, a soccer ball feels as heavy as a loaf of bread | Neptune has more than 15 moons |
| Uranus | About −319°F at the cloud tops, colder than a freezer (0°F) | At the cloud tops, a loaf of bread feels as light as a soccer ball | Uranus has more than 25 moons |
| Saturn | About −220°F at the cloud tops, colder than a freezer (0°F) | At the cloud tops, a soccer ball feels as light as a loaf of bread | Saturn has more than 290 moons |
| Jupiter | About −166°F at the cloud tops, colder than a freezer (0°F) | At the cloud tops, a backpack feels as heavy as a bowling ball | Jupiter has more than 110 moons |
| Mars | About −85°F on average, colder than a freezer (0°F) | On Mars, a loaf of bread feels as light as an apple | Mars has 2 moons |
| Earth | About 59°F on average, like a nice spring day | Earth’s pull is what every other weight here is compared to | Earth has 1 moon |
| Venus | About 872°F at the surface, hotter than a pizza oven | On Venus, a loaf of bread feels as light as a soccer ball | Venus has no moons |
| Mercury | About 333°F on average, hotter than boiling water (212°F) | On Mercury, a soccer ball feels as light as an apple | Mercury has no moons |
| Sun | About 10,000°F at the surface, way, way hotter than a pizza oven (about 800°F) | On the Sun, an apple would feel as heavy as a bowling ball | The Sun has no moons |

(The banner follows the unlock order: Neptune, Uranus, Saturn, Jupiter, Mars, Earth, Venus, Mercury, Sun.)

## 1. Temperatures

| Body | Source value | In °F | Source |
|---|---|---|---|
| Neptune | mean temperature −200 °C | −200 × 9/5 + 32 = **−328 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Uranus | mean temperature −195 °C | −195 × 9/5 + 32 = **−319 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Saturn | mean temperature −140 °C | −140 × 9/5 + 32 = **−220 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Jupiter | mean temperature −110 °C | −110 × 9/5 + 32 = **−166 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Mars | mean temperature −65 °C | −65 × 9/5 + 32 = **−85 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Earth | mean temperature 15 °C | 15 × 9/5 + 32 = **59 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Venus | surface "about 872 degrees Fahrenheit" | **872 °F** | NASA Venus facts, https://science.nasa.gov/venus/facts/ |
| Mercury | mean temperature 167 °C | 167 × 9/5 + 32 = **332.6 °F**, rounded to **333 °F** | NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| Sun | "The part of the Sun we call its surface – the photosphere – is a relatively cool 10,000 °F" | **10,000 °F** | NASA Sun facts, https://science.nasa.gov/sun/facts/ |

Notes:
- The fact sheet's "Temperature" row is the mean temperature. For the gas giants it is measured near the cloud tops (about the 1-bar level), so the banner says "at the cloud tops".
- Mercury's average (333 °F) hides a huge day/night swing: NASA gives daytime highs of 800 °F and night lows of −290 °F (https://science.nasa.gov/mercury/facts/). The banner uses the average.
- Comparisons: a freezer is 0 °F, boiling water is 212 °F, and a wood-fired pizza oven is typically about 800 °F. So 333 °F is "hotter than boiling water", and 872 °F is "hotter than a pizza oven". 59 °F is "like a nice spring day".
- **Sun pizza-oven wording:** the banner says "way, way hotter than a pizza oven (about 800°F)". It avoids a "times hotter" ratio, because a ratio of temperatures only holds on an absolute scale (about 8× in kelvin: 5,772 K / 700 K).
- **Pizza oven temperature (about 800 °F):** this is a typical wood-fired oven figure. Chicago Brick Oven gives 800–900 °F for a Neapolitan-style wood-fired oven (https://chicagobrickoven.com/blogs/the-hangout/what-temperature-should-a-wood-fired-pizza-oven-be-a-simple-guide-for-beginners). XO Appliance gives 800–900 °F for wood-fired ovens (https://xoappliance.com/pizza-oven-temperature-guide/).

## 2. How heavy things feel (object pairs)

**Gravity.** NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/:

| Body | Surface gravity (m/s²) | Ratio to Earth (9.8) |
|---|---|---|
| Mercury | 3.7 | 0.378 |
| Venus | 8.9 | 0.908 |
| Earth | 9.8 | 1.000 |
| Mars | 3.7 | 0.378 |
| Jupiter | 23.1 | 2.357 |
| Saturn | 9.0 | 0.918 |
| Uranus | 8.7 | 0.888 |
| Neptune | 11.0 | 1.122 |

Sun: NASA Sun Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html, gives the Sun's surface gravity as 274.0 m/s² and lists the ratio to Earth as **28.0**.

For the gas giants, "surface gravity" is measured at the cloud tops (the 1-bar level), so the banner says "at the cloud tops".

**Assumed object weights** (on Earth):

| Object | Assumed weight | Source / reasoning |
|---|---|---|
| Medium apple | 182 g = 0.401 lb | USDA FoodData Central, medium apple about 182 g (quoted at https://primoscale.app/blog/how-much-does-an-apple-weigh) |
| Soccer ball | 430 g = 0.948 lb | FIFA Law 2: a size 5 ball is 410–450 g; 430 g is the middle of that range (https://elitechampionscoaching.com/soccer-balls/soccer-ball-weight/) |
| Loaf of bread | 1 lb | Common classroom estimate: "a loaf of bread … 1 pound" (https://commoncoresheets.com/pdfs/1015/worksheet.pdf) |
| Backpack | 5 lb | A school backpack with books and supplies. Empty school backpacks are about 1–2 lb (https://initibag.com/backpacks-weigh/). Loaded school bags in studies are about 3–4 kg, or 7–9 lb (https://pmc.ncbi.nlm.nih.gov/articles/PMC10380383/table/jcm-12-04621-t005/). 5 lb is in between. |
| Bowling ball | 12 lb | Bowling balls go from 6 to 16 lb. Classroom weight sheets use 12–14 lb as the estimate (https://commoncoresheets.com/pdfs/1364/estimating-weight-customary.pdf) |

**The math.** "Object A on this body" feels as heavy as A × (gravity ratio). We compare that with object B on Earth. The difference must be 15% or less: |A × ratio − B| / B ≤ 15%.

| Body | Banner pair (A → B) | A on Earth (lb) | × ratio | = felt weight (lb) | B on Earth (lb) | Difference |
|---|---|---|---|---|---|---|
| Neptune | soccer ball → loaf of bread | 0.948 | 1.122 | 1.064 | 1.0 | 6.4% |
| Uranus | loaf of bread → soccer ball | 1.0 | 0.888 | 0.888 | 0.948 | 6.3% |
| Saturn | soccer ball → loaf of bread | 0.948 | 0.918 | 0.871 | 1.0 | 12.9% |
| Jupiter | backpack → bowling ball | 5.0 | 2.357 | 11.79 | 12.0 | 1.8% |
| Mars | loaf of bread → apple | 1.0 | 0.378 | 0.378 | 0.401 | 5.9% |
| Earth | no object pair: "Earth’s pull is what every other weight here is compared to" | – | 1.000 | – | – | exempt |
| Venus | loaf of bread → soccer ball | 1.0 | 0.908 | 0.908 | 0.948 | 4.2% |
| Mercury | soccer ball → apple | 0.948 | 0.378 | 0.358 | 0.401 | 10.8% |
| Sun | apple → bowling ball | 0.401 | 28.0 | 11.23 | 12.0 | 6.4% |

Every pair is within 15%. `tests/qt-solar-system.test.js` checks this from the numbers stored in `solar-system.js` (`OBJECTS`, `gravityRatio`, `FACTS[id].pair`).

The banner only compares objects with objects. It never mentions people or body weight.

**Earth:** Earth has no object pair. Its gravity ratio is 1 by definition, since every other body is compared with Earth. So its weight line says: "Earth’s pull is what every other weight here is compared to." The 15% pair check in the tests skips Earth, but still checks that Earth has this line and that it has no people words.

## 3. Moons

| Body | Moons | Source |
|---|---|---|
| Neptune | 16 (banner: more than 15) | "Neptune has 16 officially recognized moons", https://science.nasa.gov/neptune/moons/ |
| Uranus | 29 (banner: more than 25) | "Uranus has 29 officially recognized moons, as of August 2026", https://science.nasa.gov/uranus/moons/ (the Uranus facts page still says 28; the newer moons page is used) |
| Saturn | 293 (banner: more than 290) | "Saturn has 293 confirmed moons in its orbit as of August 2026", https://science.nasa.gov/saturn/moons/ (the Saturn facts page still says 274, as of March 2025; the newer moons page is used) |
| Jupiter | 115 (banner: more than 110) | "Jupiter has 115 moons that have been officially recognized", https://science.nasa.gov/jupiter/moons/ |
| Mars | 2 | "Mars has two moons, Phobos and Deimos", https://science.nasa.gov/mars/moons/ |
| Earth | 1 | "Earth has one moon", https://science.nasa.gov/earth/facts/ |
| Venus | 0 | "Venus is one of only two planets in our solar system that doesn't have a moon", https://science.nasa.gov/venus/facts/ |
| Mercury | 0 | "Mercury doesn't have moons", https://science.nasa.gov/mercury/facts/ |
| Sun | 0 | The Sun is a star, not a planet, and has no moons: https://science.nasa.gov/sun/facts/ |

Moon counts change as new moons are confirmed, so the four giants say "more than" a round number below NASA's count (more than 290 / 110 / 25 / 15) and stay true when new moons are added. Check the moons pages again before a later release.

Banner placement (short landscape screens): the card sits below the toolbar and its round buttons and above the noise meter; on a short screen it goes side by side (name on the left) and tightens its padding, with text never under 16 px.

## 4. Orbit speed, spacing and starting positions (not banner facts, but the numbers the scene uses)

**Speed.** Earth goes around once every 10 s on screen (`EARTH_LAP_SECS`). Every other planet keeps its real ratio to Earth. The periods come from JPL's "Keplerian Elements for Approximate Positions of the Major Planets", Table 1 (https://ssd.jpl.nasa.gov/planets/approx_pos.html): period in days = 360 deg x 36525 d / (mean-longitude rate L in deg per century), and lap time = 10 s x (period / Earth's period). The starting mean longitudes (L at J2000) are from the same table.

| Planet | JPL mean-longitude rate L (deg/century) | Orbital period (days) | Lap on screen |
|---|---|---|---|
| Mercury | 149472.67411175 | 87.969 | 2.4 s |
| Venus | 58517.81538729 | 224.701 | 6.2 s |
| Earth (Earth-Moon barycenter) | 35999.37244981 | 365.256 | 10 s |
| Mars | 19140.30268499 | 686.980 | 18.8 s |
| Jupiter | 3034.74612775 | 4332.82 | 118.6 s |
| Saturn | 1222.49362201 | 10755.88 | 294.5 s |
| Uranus | 428.48202785 | 30687.40 | 840 s |
| Neptune | 218.45945325 | 60189.66 | 1648 s |

(The orbit distances in AU used for the spacing are still from NASA's Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/.)

All of them keep moving the whole time, silhouettes included. Unlocking only swaps the dark silhouette for the real picture; it never starts, stops or changes the orbit. Pause and reduced motion hold the planets still, and a loud room slows them.

**Spacing.** The real distances (semi-major axes, in AU, from the same fact sheet: Mercury 0.387, Venus 0.723, Earth 1.000, Mars 1.524, Jupiter 5.20, Saturn 9.58, Uranus 19.2, Neptune 30.1) are far too spread out to draw to scale, so the gap between neighbouring orbits is in proportion to the difference of **AU^0.6** (`GAP_EXP`). The inner planets bunch up and the outer gaps grow. Venus and Earth (real gap 0.28 AU) are noticeably closer than Earth and Mars (0.52 AU), and every outer gap is bigger than every inner one. An exponent of 1 would be the true proportions; 0.65 to 0.5 squishes them just enough to keep Neptune on the screen.

The orbits are ovals, stretched at most 16:9: wider than tall on a laptop (1366 x 800), taller than wide on a phone (390 wide). Mercury's orbit always stays clear of the Sun's edge. With real-looking spacing and big bodies, the inner planets can pass close to each other, or over a neighbour's orbit line, when they line up.

**Body sizes (bigger planets).** The display size of a planet is `sqrt(ratio^2 + 0.8^2)` (ratio = size relative to Earth from `assets/solar-system/sizes.json`; the lift keeps Mercury from being a speck), times one common factor. The factor makes **Earth exactly as big on screen as Jupiter used to be**: sqrt(2.6^2 + 0.8^2) / sqrt(1^2 + 0.8^2) = 2.720 / 1.281 = **2.12**. Every planet gets the same factor, so their relative sizes are unchanged (Jupiter and Saturn are also about 2.1 times their old size). The Sun grows less, **x1.67** (display ratio 4.5 -> 7.5), so its disc stays about 1.3 times Jupiter's and it is still clearly the biggest body. At 1366 x 800 the discs are: Sun 153 px (was 92), Jupiter 118 (was 55), Saturn 101 (was 47), Uranus 77 (was 36), Neptune 76 (was 36), Earth 55 (was 26), Venus 54 (was 25), Mars 43 (was 20), Mercury 40 (was 19). At 390 x 844: Earth 29 px (was 13.5). The size unit `u` and `FIT_K` (17.3) are unchanged, so every orbit and body still ends inside the screen; what changed is the room between orbits: with bodies this large the inner orbits (Mercury to Mars) sit only about 5 to 10 px apart at 1366 x 800, so planets and orbit lines overlap there, and a conjunction hides a neighbour for a moment. Outer planets (Jupiter and beyond) keep gaps of 35 to 60 px; Saturn's rings are wider than the gap to its neighbours' orbit lines and cross them. An exponent of 0.5 instead of 0.6 only gains about 30% on the inner gaps, so the true-ish spacing was kept.

**Where they start.** Each visit starts from where the planets really are today: the J2000 mean longitude (Standish / JPL, `L0` in `solar-system.js`) plus the mean motion for the days since 1 Jan 2000 12:00 UTC. That angle is worked out first, and only then stretched into the oval (x = cx + rx cos(angle), y = cy - ry sin(angle)), so a planet is at the right angle around the Sun whatever shape the oval is. Coming back to the scene after a pause of more than 5 s starts from today again.
