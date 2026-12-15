# State flags (States & Capitals bar)

**What is in this folder:** 50 small WebP thumbnails, 240 px wide (`alabama.webp`, `new-hampshire.webp`, ...; about 330 KB in all), named by state-name slug. They are **resized copies** of the Wikimedia Commons SVG flags listed in the table below (the file in the "Commons file" column is the source of each one). `js/state-symbols.js` points at them (`flagExt: "webp"`); the unit loads a flag only when its state shows (plus the next three), and they are not in the service worker's precache list.

The sections below are Bug Guy's licence check of the Commons originals (4 December 2026). 49 originals are public domain; **Mississippi is "copyrighted free use"** granted by the State of Mississippi, not public domain. The "Saved as" and "Bytes" columns describe his full-size reference SVGs, which are not in the repo.

---


Licenses were read from the Wikimedia Commons API (`LicenseShortName`, `Copyrighted`) the same day. 49 files are marked Public domain. Mississippi is marked **Copyrighted free use**, not public domain (see the note below).

| Postal | State | Saved as | Commons file | Commons page | License | Copyrighted | Bytes |
|---|---|---|---|---|---|---|---:|
| AL | Alabama | `alabama.svg` | `Flag_of_Alabama.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Alabama.svg | Public domain | False | 181 |
| AK | Alaska | `alaska.svg` | `Flag_of_Alaska.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Alaska.svg | Public domain | False | 1,233 |
| AZ | Arizona | `arizona.svg` | `Flag_of_Arizona.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Arizona.svg | Public domain | False | 443 |
| AR | Arkansas | `arkansas.svg` | `Flag_of_Arkansas.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Arkansas.svg | Public domain | False | 6,549 |
| CA | California | `california.svg` | `Flag_of_California.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_California.svg | Public domain | False | 165,633 |
| CO | Colorado | `colorado.svg` | `Flag_of_Colorado.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Colorado.svg | Public domain | False | 344 |
| CT | Connecticut | `connecticut.svg` | `Flag_of_Connecticut.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Connecticut.svg | Public domain | False | 82,193 |
| DE | Delaware | `delaware.svg` | `Flag_of_Delaware.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Delaware.svg | Public domain | False | 107,207 |
| FL | Florida | `florida.svg` | `Flag_of_Florida.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Florida.svg | Public domain | False | 215,729 |
| GA | Georgia | `georgia.svg` | `Flag_of_the_State_of_Georgia.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_the_State_of_Georgia.svg | Public domain | False | 46,749 |
| HI | Hawaii | `hawaii.svg` | `Flag_of_Hawaii.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Hawaii.svg | Public domain | False | 701 |
| ID | Idaho | `idaho.svg` | `Flag_of_Idaho.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Idaho.svg | Public domain | False | 635,725 |
| IL | Illinois | `illinois.svg` | `Flag_of_Illinois.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Illinois.svg | Public domain | False | 103,521 |
| IN | Indiana | `indiana.svg` | `Flag_of_Indiana.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Indiana.svg | Public domain | False | 6,764 |
| IA | Iowa | `iowa.svg` | `Flag_of_Iowa.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Iowa.svg | Public domain | False | 131,634 |
| KS | Kansas | `kansas.svg` | `Flag_of_Kansas.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Kansas.svg | Public domain | False | 246,258 |
| KY | Kentucky | `kentucky.svg` | `Flag_of_Kentucky.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Kentucky.svg | Public domain | False | 135,074 |
| LA | Louisiana | `louisiana.svg` | `Flag_of_Louisiana.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Louisiana.svg | Public domain | False | 644,360 |
| ME | Maine | `maine.svg` | `Flag_of_Maine.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Maine.svg | Public domain | False | 235,299 |
| MD | Maryland | `maryland.svg` | `Flag_of_Maryland.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Maryland.svg | Public domain | False | 880 |
| MA | Massachusetts | `massachusetts.svg` | `Flag_of_Massachusetts.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Massachusetts.svg | Public domain | False | 127,961 |
| MI | Michigan | `michigan.svg` | `Flag_of_Michigan.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Michigan.svg | Public domain | False | 249,626 |
| MN | Minnesota | `minnesota.svg` | `Flag_of_Minnesota.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Minnesota.svg | Public domain | False | 539 |
| MS | Mississippi | `mississippi.svg` | `Flag_of_Mississippi.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Mississippi.svg | Copyrighted free use | True | 29,037 |
| MO | Missouri | `missouri.svg` | `Flag_of_Missouri.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Missouri.svg | Public domain | False | 181,345 |
| MT | Montana | `montana.svg` | `Flag_of_Montana.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Montana.svg | Public domain | False | 100,982 |
| NE | Nebraska | `nebraska.svg` | `Flag_of_Nebraska.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Nebraska.svg | Public domain | False | 337,407 |
| NV | Nevada | `nevada.svg` | `Flag_of_Nevada.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Nevada.svg | Public domain | False | 131,649 |
| NH | New Hampshire | `new-hampshire.svg` | `Flag_of_New_Hampshire.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_New_Hampshire.svg | Public domain | False | 105,444 |
| NJ | New Jersey | `new-jersey.svg` | `Flag_of_New_Jersey.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_New_Jersey.svg | Public domain | False | 207,219 |
| NM | New Mexico | `new-mexico.svg` | `Flag_of_New_Mexico.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_New_Mexico.svg | Public domain | False | 441 |
| NY | New York | `new-york.svg` | `Flag_of_New_York.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_New_York.svg | Public domain | False | 602,215 |
| NC | North Carolina | `north-carolina.svg` | `Flag_of_North_Carolina.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_North_Carolina.svg | Public domain | False | 15,524 |
| ND | North Dakota | `north-dakota.svg` | `Flag_of_North_Dakota.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_North_Dakota.svg | Public domain | False | 226,892 |
| OH | Ohio | `ohio.svg` | `Flag_of_Ohio.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Ohio.svg | Public domain | False | 1,715 |
| OK | Oklahoma | `oklahoma.svg` | `Flag_of_Oklahoma.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Oklahoma.svg | Public domain | False | 98,310 |
| OR | Oregon | `oregon.svg` | `Flag_of_Oregon.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Oregon.svg | Public domain | False | 169,678 |
| PA | Pennsylvania | `pennsylvania.svg` | `Flag_of_Pennsylvania.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Pennsylvania.svg | Public domain | False | 480,411 |
| RI | Rhode Island | `rhode-island.svg` | `Flag_of_Rhode_Island.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Rhode_Island.svg | Public domain | False | 6,031 |
| SC | South Carolina | `south-carolina.svg` | `Flag_of_South_Carolina.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_South_Carolina.svg | Public domain | False | 30,844 |
| SD | South Dakota | `south-dakota.svg` | `Flag_of_South_Dakota.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_South_Dakota.svg | Public domain | False | 210,716 |
| TN | Tennessee | `tennessee.svg` | `Flag_of_Tennessee.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Tennessee.svg | Public domain | False | 871 |
| TX | Texas | `texas.svg` | `Flag_of_Texas.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Texas.svg | Public domain | False | 594 |
| UT | Utah | `utah.svg` | `Flag_of_Utah.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Utah.svg | Public domain | False | 2,118 |
| VT | Vermont | `vermont.svg` | `Flag_of_Vermont.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Vermont.svg | Public domain | False | 366,151 |
| VA | Virginia | `virginia.svg` | `Flag_of_Virginia.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Virginia.svg | Public domain | False | 396,007 |
| WA | Washington | `washington.svg` | `Flag_of_Washington.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Washington.svg | Public domain | False | 265,320 |
| WV | West Virginia | `west-virginia.svg` | `Flag_of_West_Virginia.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_West_Virginia.svg | Public domain | False | 581,809 |
| WI | Wisconsin | `wisconsin.svg` | `Flag_of_Wisconsin.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Wisconsin.svg | Public domain | False | 205,787 |
| WY | Wyoming | `wyoming.svg` | `Flag_of_Wyoming.svg` | https://commons.wikimedia.org/wiki/File:Flag_of_Wyoming.svg | Public domain | False | 187,330 |

## Mississippi

`File:Flag_of_Mississippi.svg` is the current 2021 Magnolia Flag. Commons marks it **Copyrighted free use** (`copyrighted=True`), not public domain. Designers listed on Commons include Rocky Vaughn, Sue Anna Joe, Dominique Pugh, Clay Moss, Kara Giles, Micah Whitson, and the Mississippi Department of Archives and History. MDAH has said the design is owned by the state of Mississippi and can be freely used by members of the public. That is a free-use grant, not a public-domain dedication. Do not treat this file as PD without legal review.

## Filename notes

- Georgia uses `Flag_of_the_State_of_Georgia.svg` (the U.S. state). `Flag_of_Georgia.svg` is the country of Georgia and was not used.
- Maine uses `Flag_of_Maine.svg`, which Commons marks public domain (current 1909 coat-of-arms flag). The later redraw `Flag_of_the_State_of_Maine.svg` is CC BY-SA 4.0 and was not used.
- Minnesota, Utah, and Mississippi use the current titles `Flag_of_Minnesota.svg` (flag since 11 May 2024), `Flag_of_Utah.svg` (2024–present beehive flag), and `Flag_of_Mississippi.svg` (2021 Magnolia). No year-range historic files were used.

