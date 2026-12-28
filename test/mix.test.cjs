"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../assets/mix.js");
const D = require("../assets/mixdata.js");

/* The worked example printed on the page and in the README:
   slab 5.000 m × 4.000 m × 125 mm, one slab, M20 nominal (1 : 1.5 : 3),
   dry-volume factor 1.54, wastage 5%, 50 kg bags, cement 1440 kg/m³,
   sand 1600 kg/m³, aggregate 1500 kg/m³, water-cement ratio 0.50. */
function rawExample(over) {
  return Object.assign({
    element: "slab",
    dims: { length: "5", width: "4", thickness: "125" },
    count: "1",
    mixId: "M20",
    customParts: "",
    dryFactor: "1.54",
    wastage: "5",
    bagKg: "50",
    cementDensity: "1440",
    sandDensity: "1600",
    aggDensity: "1500",
    wc: "0.5",
    exposureMaxWC: "",
    exposureLabel: ""
  }, over || {});
}
function run(over) {
  const v = M.validate(rawExample(over));
  assert.deepEqual(v.errors, [], "unexpected validation errors: " + v.errors.join(" | "));
  return { input: v.input, warnings: v.warnings, res: M.compute(v.input) };
}
const byKey = (res, k) => res.materials.find((m) => m.key === k);

// ---------------------------------------------------------------- parsing
test("parseScaled is exact, blank is blank, garbage is garbage", () => {
  assert.equal(M.parseScaled("1.54", 4), 15400n);
  assert.equal(M.parseScaled("0.125", 3), 125n);
  assert.equal(M.parseScaled("1,250", 0), 1250n);
  assert.equal(M.parseScaled("", 3), null);          // blank: caller decides
  assert.equal(M.parseScaled("abc", 3), undefined);  // malformed: never a quantity
  assert.equal(M.parseScaled("-5", 3), undefined);
  assert.equal(M.parseScaled("1.2.3", 3), undefined);
  assert.equal(M.parseScaled("0.0005", 3), 1n);      // half-up on the first dropped digit
  assert.equal(M.parseScaled("0.0004", 3), 0n);
});

test("lengths carry their unit: 0.125 m and 125 mm are the same millimetres", () => {
  assert.equal(M.parseLength("0.125", "m"), 125n);
  assert.equal(M.parseLength("125", "mm"), 125n);
  assert.equal(M.parseLength("5", "m"), 5000n);
});

test("every element dimension declares a unit the model understands", () => {
  for (const el of M.ELEMENTS) {
    assert.ok(el.dims.length >= 2, el.id + " needs dimensions");
    for (const d of el.dims) {
      assert.ok(d.unit === "m" || d.unit === "mm", el.id + "." + d.k + " has unit " + d.unit);
      assert.ok(d.label && d.label.length, el.id + "." + d.k + " needs a label for the UI");
    }
    assert.ok(el.countLabel, el.id + " needs a count label");
  }
});

// ------------------------------------------------------- element volumes
test("slab volume = length × width × thickness", () => {
  const v = M.elementVolume("slab", { length: 5000n, width: 4000n, thickness: 125n }, 1n);
  assert.equal(v.ok, true);
  assert.equal(v.cm3, 2500000n);                       // 2.500 m³
  assert.equal(M.m3(v.cm3), "2.500");
  assert.match(v.working[0], /5\.000 m × 4\.000 m × 125 mm/);
});

test("footing volume = length × width × depth × count", () => {
  const v = M.elementVolume("footing", { length: 1500n, width: 1500n, depth: 300n }, 6n);
  assert.equal(v.oneCm3, 675000n);                     // 0.675 m³ each
  assert.equal(v.cm3, 4050000n);                       // 4.050 m³ for six
  assert.equal(M.m3(v.cm3), "4.050");
});

test("column volume = width × depth × height × count (mm × mm × m)", () => {
  const v = M.elementVolume("column", { width: 230n, depth: 300n, height: 3000n }, 8n);
  assert.equal(v.oneCm3, 207000n);                     // 0.207 m³ each
  assert.equal(v.cm3, 1656000n);                       // 1.656 m³ for eight
});

test("beam volume = width × depth × length × count", () => {
  const v = M.elementVolume("beam", { width: 230n, depth: 450n, length: 4000n }, 3n);
  assert.equal(v.oneCm3, 414000n);
  assert.equal(v.cm3, 1242000n);                       // 1.242 m³
});

test("plaster volume = area × thickness, and the area is shown as its own step", () => {
  const v = M.elementVolume("plaster", { length: 10000n, height: 3000n, thickness: 12n }, 2n);
  assert.equal(v.oneCm3, 360000n);                     // 30 m² × 12 mm = 0.360 m³
  assert.equal(v.cm3, 720000n);                        // two faces
  assert.match(v.working[0], /Area = 10\.000 m × 3\.000 m = 30\.000 m²/);
  assert.match(v.working[1], /30\.000 m² × 12 mm thickness/);
});

test("a missing or zero dimension is an error, never a zero volume", () => {
  const miss = M.elementVolume("slab", { length: 5000n, width: 4000n }, 1n);
  assert.equal(miss.ok, false);
  assert.match(miss.error, /Thickness is missing/);
  const zero = M.elementVolume("slab", { length: 5000n, width: 0n, thickness: 125n }, 1n);
  assert.equal(zero.ok, false);
  assert.match(zero.error, /Width must be greater than zero/);
  assert.equal(M.elementVolume("wall", { length: 1n }, 1n).ok, false);
  assert.equal(M.elementVolume("slab", { length: 5000n, width: 4000n, thickness: 125n }, 0n).ok, false);
});

// ------------------------------------------------------- ratio handling
test("ratio parsing accepts the forms sites write and normalises them", () => {
  const a = M.parseRatio("1:1.5:3");
  assert.equal(a.ok, true);
  assert.deepEqual(a.parts.map((p) => p.p1000), [1000n, 1500n, 3000n]);
  assert.equal(a.sum, 5500n);
  assert.equal(a.text, "1 : 1.5 : 3");
  assert.deepEqual(M.parseRatio("1 : 2 : 4").parts.map((p) => p.p1000), [1000n, 2000n, 4000n]);
  assert.deepEqual(M.parseRatio("1-2-4").parts.map((p) => p.p1000), [1000n, 2000n, 4000n]);
  const mortar = M.parseRatio("1:6");
  assert.equal(mortar.parts.length, 2);
  assert.deepEqual(mortar.parts.map((p) => p.key), ["cement", "sand"]);
  assert.equal(mortar.sum, 7000n);
});

test("normalisation gives each part's share of the dry volume", () => {
  const n = M.normaliseRatio(M.parseRatio("1:1.5:3"));
  assert.deepEqual(n.map((p) => p.bp), [1818n, 2727n, 5455n]);   // 18.18% / 27.27% / 54.55%
  assert.equal(n.reduce((a, p) => a + p.bp, 0n) >= 9999n, true);  // ≈ 100%, rounding aside
  assert.deepEqual(M.normaliseRatio(M.parseRatio("1:2:4")).map((p) => p.bp), [1429n, 2857n, 5714n]);
});

test("a bad ratio is an error, never 1:1:1 and never zero parts", () => {
  for (const bad of ["", "1", "1:2:3:4", "1:x:3", "0:2:4", "1:0"]) {
    const r = M.parseRatio(bad);
    assert.equal(r.ok, false, "expected “" + bad + "” to be rejected");
    assert.ok(r.error.length > 10, "the error must say what is wrong");
    assert.equal(r.parts, undefined);
  }
});

// ------------------------------------ dry volume, wastage, order of work
test("dry volume = wet × factor, then wastage on the DRY volume, then the split", () => {
  const { res } = run();
  assert.equal(res.ok, true);
  assert.equal(res.wetCm3, 2500000n);                  // 2.500 m³ finished
  assert.equal(res.dryCm3, 3850000n);                  // × 1.54 = 3.850 m³
  assert.equal(res.orderCm3, 4042500n);                // + 5%  = 4.0425 m³
  // the factor multiplies, it does not add
  assert.notEqual(res.dryCm3, res.wetCm3 + 15400n);
  // wastage sits on the dry volume: 2.5 × 1.05 × 1.54 is the same product, but
  // 2.5 + 5% alone (2.625) must never be what gets split
  assert.equal(res.orderCm3, M.divRound(M.divRound(2500000n * 15400n, 10000n) * 10500n, 10000n));
  // the split happens on the ORDER volume — every material adds back up to it
  assert.equal(res.materials.reduce((a, m) => a + m.cm3, 0n), res.orderCm3);
  // ... not on the wet volume
  assert.notEqual(byKey(res, "cement").cm3, M.divRound(2500000n * 1000n, 5500n));
});

test("zero wastage leaves the dry volume untouched", () => {
  const { res } = run({ wastage: "0" });
  assert.equal(res.orderCm3, res.dryCm3);
  assert.equal(res.orderCm3, 3850000n);
});

test("the dry-volume factor is adjustable and the range is only a warning", () => {
  assert.equal(run({ dryFactor: "1.52" }).warnings.length, 0);
  assert.equal(run({ dryFactor: "1.57" }).warnings.length, 0);
  const wide = run({ dryFactor: "1.65" });
  assert.match(wide.warnings.join(" "), /outside the commonly used/);
  assert.equal(wide.res.dryCm3, 4125000n);             // still computed, 2.5 × 1.65
  assert.match(M.validate(rawExample({ dryFactor: "2.5" })).errors.join(" "), /between 1\.00 and 2\.00/);
  assert.match(M.validate(rawExample({ dryFactor: "" })).errors.join(" "), /required/);
});

// --------------------------------------------------- materials and bags
test("the worked example gives the quantities printed on the page", () => {
  const { res } = run();
  const c = byKey(res, "cement"), s = byKey(res, "sand"), g = byKey(res, "agg");
  assert.equal(c.cm3, 735000n);   assert.equal(M.m3(c.cm3), "0.735");
  assert.equal(s.cm3, 1102500n);  assert.equal(M.m3(s.cm3), "1.103");   // display rounds half up
  assert.equal(g.cm3, 2205000n);  assert.equal(M.m3(g.cm3), "2.205");
  assert.equal(c.grams, 1058400n);                     // 0.735 m³ × 1440 kg/m³
  assert.equal(M.kg(c.grams), "1,058.4");
  assert.equal(c.bags, 22n);
  assert.equal(res.water.ok, true);
  assert.equal(res.water.mL, 529200n);                 // 1058.4 kg × 0.50
  assert.equal(M.litres(res.water.mL), "529.2");
  assert.equal(M.cft(g.cm3), "77.87");                 // 2.205 m³ in cubic feet
});

test("cement bags are ALWAYS rounded up — you cannot buy part of a bag", () => {
  assert.equal(M.ceilDiv(1058400n, 50000n), 22n);      // 21.168 bags -> 22
  assert.equal(M.ceilDiv(50000n, 50000n), 1n);         // exactly one bag stays one
  assert.equal(M.ceilDiv(50001n, 50000n), 2n);         // one gram over costs a bag
  assert.equal(M.ceilDiv(1n, 50000n), 1n);
  assert.equal(M.ceilDiv(0n, 50000n), 0n);
  const { res } = run();
  const c = byKey(res, "cement");
  assert.equal(c.bags, 22n);
  assert.equal(c.bags_exact, "21.17");
  assert.match(c.derivation.join(" "), /rounded UP/);
  // 40 kg Philippine bags of the same mass of cement
  assert.equal(byKey(run({ bagKg: "40" }).res, "cement").bags, 27n);   // 26.46 -> 27
});

test("display rounding is half away from zero at the stated decimal place", () => {
  assert.equal(M.fmt(1500n, 3, 0), "2");
  assert.equal(M.fmt(2500n, 3, 0), "3");
  assert.equal(M.fmt(1234567n, 6, 3), "1.235");
  assert.equal(M.fmt(1000000n, 6, 3), "1.000");
  assert.equal(M.m3(1102500n), "1.103");
  assert.equal(M.fmt(null, 3), "—");                   // no value is a dash, not a zero
});

test("mortar gives two materials, not a zero row for aggregate", () => {
  const { res } = run({ element: "plaster", dims: { length: "10", height: "3", thickness: "12" }, count: "2", mixId: "MT-1-4" });
  assert.equal(res.ok, true);
  assert.equal(res.materials.length, 2);
  assert.deepEqual(res.materials.map((m) => m.key), ["cement", "sand"]);
  assert.equal(res.wetCm3, 720000n);
  assert.equal(res.orderCm3, 1164240n);                // 0.72 × 1.54 × 1.05
  assert.equal(byKey(res, "cement").cm3, 232848n);
  assert.equal(byKey(res, "cement").grams, 335301n);
  assert.equal(byKey(res, "cement").bags, 7n);         // 6.71 -> 7
});

test("a missing bulk density or bag mass is reported, not treated as zero", () => {
  assert.match(M.validate(rawExample({ bagKg: "" })).errors.join(" "), /bag mass is required/i);
  assert.match(M.validate(rawExample({ cementDensity: "" })).errors.join(" "), /Cement bulk density is required/);
  // sand and aggregate density are optional: the volume still stands, the mass does not
  const { res } = run({ sandDensity: "", aggDensity: "" });
  assert.equal(byKey(res, "sand").cm3, 1102500n);
  assert.equal(byKey(res, "sand").grams, null);
  assert.equal(byKey(res, "agg").grams, null);
});

// ------------------------------------------------------------ the water
test("water needs a ratio the user gives — the tool never assumes one", () => {
  const { res } = run({ wc: "" });
  assert.equal(res.ok, true);
  assert.equal(res.water.ok, false);
  assert.equal(res.water.reason, "no-wc");
  assert.equal(res.water.mL, undefined);               // not 0 litres
  assert.match(res.water.message, /does not assume one/);
});

test("the water-cement check names its rule and never passes on an empty limit", () => {
  const none = run().res.wcCheck;
  assert.equal(none.state, "no-limit");
  assert.match(none.message, /has not been checked/);
  const unloaded = run({ exposureLabel: "Severe" }).res.wcCheck;
  assert.equal(unloaded.state, "no-limit");
  assert.match(unloaded.message, /NOT checked/);
  assert.match(unloaded.message, /IS 456/);
  const over = run({ exposureLabel: "Severe", exposureMaxWC: "0.45" }).res.wcCheck;
  assert.equal(over.state, "over");
  assert.match(over.message, /EXCEEDS the maximum 0\.45/);
  const within = run({ wc: "0.40", exposureLabel: "Severe", exposureMaxWC: "0.45" }).res.wcCheck;
  assert.equal(within.state, "within");
  assert.match(within.message, /your figure, from IS 456/);
});

test("this tool ships no water-cement limits of its own", () => {
  for (const e of D.exposures) {
    assert.equal(e.maxWC, "", "exposure " + e.id + " must ship with an empty limit — guessing one is the trap");
  }
  assert.match(D.exposureNote, /EMPTY on purpose/);
});

// --------------------------------- the safety trap: nominal vs design mix
test("grades above the nominal range refuse to emit proportions", () => {
  for (const id of ["M25", "M30", "M35", "M40"]) {
    const m = D.find(id);
    assert.equal(m.designMix, true, id + " must be flagged as a designed mix");
    assert.equal(m.parts, null, id + " must hold NO proportion — site talk like “M25 = 1:1:2” is not an IS nominal mix");
    const v = M.validate(rawExample({ mixId: id }));
    assert.deepEqual(v.errors, []);
    const res = M.compute(v.input);
    assert.equal(res.ok, false);
    assert.equal(res.reason, "design-mix-required");
    assert.equal(res.materials, undefined, "a designed mix must yield no material quantities at all");
    assert.match(res.message, /DESIGNED mix/);
    assert.match(m.source + " " + m.sourceRef, /IS 10262/);
  }
});

test("the nominal range stops where IS 456 stops", () => {
  const nominal = D.mixes.filter((m) => m.family === "in-nominal");
  assert.deepEqual(nominal.map((m) => m.label), ["M5", "M7.5", "M10", "M15", "M20"]);
  for (const m of nominal) {
    assert.ok(M.parseRatio(m.parts).ok, m.label + " must hold a usable proportion");
    assert.equal(m.verified, false, m.label + " proportions are not attributable to a quoted table value");
  }
  assert.equal(D.mixes.some((m) => m.designMix && m.parts), false, "no designed-mix grade may carry a ratio");
});

// --------------------------------------- trap 11: a miss must look like a miss
test("a mix with no data reports “no mix data”, not zero materials", () => {
  const v = M.validate(rawExample({ mixId: "M22" }));
  assert.match(v.errors.join(" "), /No mix data/);
  assert.equal(v.input, undefined);
  // and the engine itself, called with nothing loaded
  const direct = M.compute({ element: "slab", dims: { length: 5000n, width: 4000n, thickness: 125n }, count: 1n, mix: null });
  assert.equal(direct.ok, false);
  assert.equal(direct.reason, "no-mix-data");
  assert.equal(direct.materials, undefined);
  assert.match(direct.message, /No mix data/);
  assert.equal(D.find("M22"), null);
  // a mix entry present but with an unusable ratio
  const broken = M.compute({ element: "slab", dims: { length: 5000n, width: 4000n, thickness: 125n }, count: 1n,
    mix: { id: "x", label: "x", parts: "oops", designMix: false }, ratio: M.parseRatio("oops") });
  assert.equal(broken.ok, false);
  assert.equal(broken.reason, "bad-ratio");
  assert.equal(broken.materials, undefined);
});

test("bad dimensions stop the estimate instead of producing one", () => {
  const v = M.validate(rawExample({ dims: { length: "5", width: "abc", thickness: "125" } }));
  assert.equal(v.input, undefined);
  assert.match(v.errors.join(" "), /Width: “abc” is not a number/);
  assert.match(M.validate(rawExample({ dims: { length: "", width: "4", thickness: "125" } })).errors.join(" "), /Length is required \(in m\)/);
  assert.match(M.validate(rawExample({ count: "2.5" })).errors.join(" "), /whole number/);
});

// ------------------------------------------- derivation shown, every time
test("every quantity carries its derivation", () => {
  const { res } = run();
  assert.match(res.working.join("\n"), /5\.000 m × 4\.000 m × 125 mm/);
  assert.match(res.working.join("\n"), /× 1\.54 dry-volume factor = 3\.850 m³/);
  assert.match(res.working.join("\n"), /\+ 5\.00% wastage = 4\.043 m³/);
  assert.match(res.working.join("\n"), /Split in 1 : 1\.5 : 3 \(total 5\.5 parts\)/);
  for (const m of res.materials) {
    assert.ok(m.derivation.length >= 1, m.key + " must show its working");
    assert.match(m.derivation[0], /m³ to order × /);
  }
  const slip = M.orderText(res);
  assert.match(slip, /Not a mix design/);
  assert.match(slip, /22 bags/);
  assert.match(slip, /rounded UP/);
  assert.match(slip, /site convention, not a standard/);
  assert.match(slip, /DRAFT: PROPORTIONS UNVERIFIED/);
  assert.match(M.orderText({ ok: false, message: "No mix data: nothing loaded." }), /^NO ESTIMATE/);
});

test("an unverified proportion stamps the result DRAFT", () => {
  assert.equal(run().res.draft, true);                               // M20, unverified source
  assert.equal(run({ mixId: "custom", customParts: "1:2:4" }).res.draft, true);
  const custom = run({ mixId: "custom", customParts: "1:2:4" }).res;
  assert.equal(custom.ratio.sum, 7000n);
  assert.equal(custom.mix.label, "Your own proportion");
  assert.match(M.validate(rawExample({ mixId: "custom", customParts: "1:2" })).errors.join(" "), /^$/);
  assert.match(M.validate(rawExample({ mixId: "custom", customParts: "junk" })).errors.join(" "), /needs 2 parts .* or 3 parts/);
  assert.match(M.validate(rawExample({ mixId: "custom", customParts: "1:junk:3" })).errors.join(" "), /is not a number/);
  assert.match(M.validate(rawExample({ mixId: "custom", customParts: "" })).errors.join(" "), /No mix proportion given/);
});

test("every mix entry is attributable, or is marked unverified", () => {
  for (const m of D.mixes) {
    assert.ok(m.source && m.source.length > 20, m.id + " needs a source note");
    assert.ok(m.sourceRef && m.sourceRef.length > 10, m.id + " needs a named reference");
    assert.equal(typeof m.verified, "boolean");
    assert.ok(["code", "convention"].includes(m.kind), m.id + " needs a kind");
  }
  // the conventions are labelled as conventions, with their range
  assert.equal(D.conventions.dryVolumeFactor.kind, "convention");
  assert.match(D.conventions.dryVolumeFactor.source, /NOT A REQUIREMENT OF ANY STANDARD/);
  assert.equal(D.conventions.dryVolumeFactor.lo, "1.52");
  assert.equal(D.conventions.dryVolumeFactor.hi, "1.57");
  // Philippine site mix letters must not be attributed to NSCP, nor to DPWH Item 405
  for (const m of D.mixes.filter((x) => x.family === "ph-class")) {
    assert.match(m.source + m.sourceRef, /not an NSCP|NOT by a volumetric/i);
    assert.match(m.label, /not DPWH Class/);
    assert.ok(!/associated with the DPWH/i.test(m.source + m.sourceRef), m.id + " must not tie the site letter to DPWH Item 405");
    assert.match(m.source, /DPWH Class C needs MORE cement than Class A/);
  }
});

test("DPWH Item 405 classes are designed mixes: no ratio, no quantities, a named refusal", () => {
  const ids = ["DPWH-A", "DPWH-B", "DPWH-C", "DPWH-P", "DPWH-SEAL"];
  for (const id of ids) {
    const m = D.find(id);
    assert.ok(m, id + " is offered");
    assert.equal(m.designMix, true);
    assert.equal(m.parts, null);
    assert.match(m.sourceRef, /Department Order 32 s\.2025/);
    assert.match(m.source, /could not be read/, id + " must not present the older cement figure as current");
    const r = M.compute({ element: "slab", dims: { length: 5000n, width: 4000n, thickness: 125n }, count: 1n, mix: m });
    assert.equal(r.ok, false, id + " must not produce quantities");
    assert.equal(r.reason, "design-mix-required");
    assert.match(r.message, /approved mix design/);
  }
  const c = M.compute({ element: "slab", dims: { length: 5000n, width: 4000n, thickness: 125n }, count: 1n, mix: D.find("DPWH-C") });
  assert.match(c.message, /MORE cement than Class A/, "DPWH Class C is richer than Class A, not the lean site mix C");
});
