# MixMate — concrete & mortar material calculator

A free, browser-only calculator that turns dimensions and a mix proportion into the
materials to order — **cement bags, sand, coarse aggregate and water** — for slabs,
footings, columns, beams and plaster, with every step of the arithmetic shown so a mason
or a supplier can check it by hand. Part of the **Open MSME** family of free tools for
micro and small businesses in **India and the Philippines**.

Live: <https://sreenivas-sadhu-prabhakara.github.io/mixmate-concrete-mortar-calculator/>

## What it does

- **Elements**: slab / raft / PCC bed, rectangular footing, rectangular column, beam /
  plinth beam / lintel, and plaster or screed (area × thickness), each with a count.
  Every dimension field states its unit — metres for lengths and heights, millimetres for
  slab and plaster thicknesses and for column and beam sections.
- **Mix**: pick an IS 456 nominal-range grade (M5–M20), a Philippine site mix letter (not a
  DPWH class; a DPWH Item 405 class is refused as a designed mix), a mortar proportion, or type your own from the drawing (`1:1.5:3`, `1 : 2 : 4`, `1-2-4`, or a
  two-part `1:4` for mortar).
- **Quantities**: wet volume → dry volume → volume to order → split by the ratio → cement
  mass → **bags, rounded up** → water from the water-cement ratio you give. Volumes are
  shown in m³ and cubic feet; sand and aggregate also in kilograms if you give a bulk
  density.
- **The working, always.** Every figure is listed with the numbers that produced it:
  `5.000 m × 4.000 m × 125 mm = 2.500 m³ → × 1.54 = 3.850 m³ → + 5% = 4.043 m³ →
  × 1 ÷ 5.5 = 0.735 m³ → × 1440 kg/m³ = 1058.4 kg → ÷ 50 = 21.17 → 22 bags`.
- **Order slip**: copy the whole estimate with its derivation as plain text, or print it.
- **Nothing leaves the browser.** No network calls, no uploads, no analytics, no storage
  of your figures. Only your light/dark preference is remembered.

## Who it's for

Small builders, masons and finishing contractors ordering material for a pour or a
plastering run, who are tired of guessing bags and ending up either stopped for want of
cement or with surplus cash sitting in a pile of sand.

## The rules and values it uses

| Rule / value | Kind | What the tool does |
|---|---|---|
| Element volumes from dimensions | **Derived** | Length × width × thickness, or area × thickness for plaster, × count. Shown step by step. |
| Split by ratio, cement mass, bag count, water | **Derived** | Plain arithmetic on the values above. Bags rounded **up**. |
| **IS 456** — Plain and Reinforced Concrete, Code of Practice | Code value, **unverified** | Nominal mixes are offered only for the grades inside the range IS 456 tabulates (M5–M20). The proportion strings (`1:2:4` and so on) are the traditional volumetric proportions in common use, **not figures quoted from the table** — IS 456 states nominal mixes as dry-aggregate mass per 50 kg of cement with a fine:coarse ratio. Check them against your own copy and edit `assets/mixdata.js`. |
| **IS 10262** — Concrete Mix Proportioning, Guidelines | Code value | Pick M25 or above and the tool gives **no proportions and no quantities** — only a statement that a designed mix per IS 10262 is required. See "the refusal" below. |
| **NSCP** — National Structural Code of the Philippines | Named, not quoted | NSCP is a structural design code and proportions concrete by mix design, **not** by a volumetric class mix. The tool does not attribute any ratio to it. |
| Philippine **site mix letters** A / B / C (1:2:4, 1:2.5:5, 1:3:6 by volume) | Convention, **unverified** | A site estimating habit, labelled "Site mix A — not DPWH Class A" and so on; C is the leanest. Seeded as starting values, marked unverified, your specification governs. Source: <https://aedoconstruction.com/blog/concrete-mix-ratio-philippines/> (checked 22 Dec 2026). |
| **DPWH Standard Specifications**, Item 405 Structural Concrete (Department Order 32 s.2025, 10 Feb 2025) | Designed mix — **no ratio shipped** | Classes A, B, C, P and Seal set the use and aggregate size; strength is stated in the plans and proven by trial mixes. DPWH Class C needs **more** cement than Class A. Pick one and the tool refuses a ratio, as it does for M25 and above: take the cement content from the approved mix design. The older Table 405.2 minimum cement contents (A 360, B 320, C 380, P 440, Seal 380 kg/m³) are shown as text only, unconfirmed for the 2025 order. Sources: <https://aedoconstruction.com/blog/concrete-mix-ratio-philippines/> (reports reading DO 32 s.2025; the order itself was not read), <https://dpwhaccreditedme.blogspot.com/2017/04/item-405-structural-concrete.html> (April 2017 copy of the older table). |
| Mortar 1:3 … 1:6 (cement : sand) | Convention, **unverified** | Common proportions. Your specification governs. |
| **1.54 dry-volume factor** | **Convention, not a standard** | Dry material bulks up, so you buy more than the finished volume. This is long-standing site practice and **values from about 1.52 to 1.57 are all in use**; no standard this tool can cite prescribes a single figure. It is the adjustable default, labelled as a convention, and a figure outside that range is flagged. |
| Bulk densities (cement 1440 kg/m³, sand, aggregate) | **Convention** | Only used to turn a volume into a mass. Editable; sand and aggregate are marked unverified because grading and moisture move them a long way. Clear a field and the mass is left blank, never guessed. |
| Maximum water-cement ratio by exposure | Code value, **deliberately not shipped** | IS 456 tabulates a maximum free water-cement ratio against each exposure class. The tool ships those limits **empty on purpose** and asks you to type yours in. Until you do it reports "NOT checked" — never a reassuring pass. The water-cement ratio itself is always your input; the tool never assumes one. |

Every one of these values lives in **one file**, [`assets/mixdata.js`](assets/mixdata.js).
Edit it once and the whole tool follows.

## The refusal (read this)

**IS 456 tabulates nominal mix proportions only for the lower grades.** Above that range,
concrete needs a **designed mix** — proportions worked out for the actual cement,
aggregates, water and workability by a qualified engineer, following IS 10262.

Site convention casually quotes things like "M25 = 1:1:2". **That is not an IS nominal
mix.** Select M25, M30, M35 or M40 in this tool and you get no ratio and no quantities,
only a statement that a designed mix is required. The data file keeps `parts: null` for
those grades and a test asserts that no designed-mix grade carries a ratio. Please do not
"fix" that by typing one in. A plausible-looking proportion for a structural grade is how
under-strength concrete gets poured.

## Install and run

Static page — no build step, no dependencies, no network calls:

```sh
git clone https://github.com/Sreenivas-Sadhu-Prabhakara/mixmate-concrete-mortar-calculator
cd mixmate-concrete-mortar-calculator
python3 -m http.server 8292
```

Then open <http://localhost:8292/>. You can also just open `index.html` from disk.

Run the tests of the core logic (Node 18+):

```sh
node --test
```

The arithmetic is in [`assets/mix.js`](assets/mix.js) (pure functions, no DOM), the code
and convention values in [`assets/mixdata.js`](assets/mixdata.js), the UI wiring in
[`assets/app.js`](assets/app.js). Nothing in `app.js` computes a quantity.

## Scope and accuracy

- **This is quantity estimating, not mix design.** The tool does not decide what mix your
  structure needs and does not check strength, durability, cover or reinforcement. The
  structural engineer's specification and the drawings govern. That statement is on the
  page itself, not only here.
- **Units are explicit** in the data model and in the UI. Internally every value is an
  exact integer of a named unit — millimetres, cubic centimetres, grams, millilitres,
  thousandths of a ratio part, hundredths of a percent — using `BigInt`. No binary
  floating-point arithmetic is used anywhere in the calculation.
- **Rounding.** Divisions round half away from zero. Volumes are exact to 1 cm³ and shown
  to three decimals of a cubic metre. **Cement bags are rounded UP to the whole bag,
  always** — one gram over costs a bag. Sand and aggregate are *not* rounded up; they are
  bought by volume or by load. Because these quantities become purchase orders, every
  rounding rule is covered by a test.
- **Order of operations is fixed and tested**: wet volume → × dry-volume factor → +
  wastage **on the dry volume** → split by the ratio. The materials always add back up to
  the volume to order.
- **Not included**: no deduction for reinforcement displacement, openings, jambs, drops,
  chamfers or haunches; no admixtures, fly ash or GGBS replacement; no aggregate grading;
  no bulking correction for damp sand; no formwork, labour or cost. Volumes are of the
  element exactly as you describe it. Circular columns, tapered footings and sloped slabs
  are not modelled — break them into boxes or use your own volume.
- **A two-part mortar proportion gives cement and sand only** — no coarse-aggregate row is
  shown at all, rather than a zero.
- **Failures are loud.** A missing dimension, an unparseable ratio, or a mix with no data
  in the file stops the estimate and says why. The tool never shows zero quantities, or an
  empty-looking "all clear", in place of an answer it does not have.
- **Unverified proportions stamp the result DRAFT** until you tick that you have checked
  them against the drawing or specification. The stamp appears on screen and on the copied
  order slip.
- No testimonials, no user counts, no claim that using this tool makes anything compliant
  or approved.

Taking off the steel for the same job? See
[RebarCalc — bar bending schedule & steel weight](https://sreenivas-sadhu-prabhakara.github.io/rebarcalc-bbs-steel-weight/).

MIT licensed. Part of Open MSME — <https://sreenivas-sadhu-prabhakara.github.io/openmsme/>.
