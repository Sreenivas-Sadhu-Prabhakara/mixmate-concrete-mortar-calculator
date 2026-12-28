/* MixMate — pure logic. No DOM, no network, no floats.
   =========================================================================
   UNITS IN THE DATA MODEL (every stored number is a BigInt of a named unit):
     length / thickness .... mm            (millimetres)
     area .................. mm2           (square millimetres)
     volume ................ cm3           (cubic centimetres = 1e-6 m3)
     mass .................. g             (grams)
     water ................. mL            (millilitres)
     ratio part ............ p1000         (thousandths: 1.5 -> 1500n)
     percent ............... bp            (hundredths of a percent: 5% -> 500n)
     dry-volume factor ..... f10000        (ten-thousandths: 1.54 -> 15400n)
     water-cement ratio .... wc10000       (ten-thousandths: 0.50 -> 5000n)

   ROUNDING
     - Every division rounds half away from zero (divRound). Multiplication
       of BigInts is exact, so intermediate values lose nothing.
     - Volumes are exact to 1 cm3 and DISPLAYED at a stated decimal place.
     - Cement bags are rounded UP to a whole bag, always: you cannot buy part
       of a bag. This is the one asymmetric rounding rule in the tool.
     - Sand and aggregate are NOT rounded up — they are bought by volume or
       load, so the figure is left as calculated.

   Works as a browser global (window.Mix) and as a CommonJS module.
   ========================================================================= */
(function (root) {
  "use strict";

  var Data = (typeof module === "object" && module.exports)
    ? require("./mixdata.js")
    : root.MixData;

  var MM3_PER_CM3 = 1000n;              // 1 cm3 = 1000 mm3
  var CM3_X1E8_PER_CFT = 28316846592n;  // 1 cubic foot = 0.028316846592 m3 exactly

  // ---------- exact parsing ----------
  // Non-negative decimal string -> BigInt scaled by 10^dp. "" -> null (blank,
  // the caller decides if that is an error). Anything malformed -> undefined
  // so a typo can never silently become a quantity.
  var BLANK = null;
  function parseScaled(text, dp) {
    var t = String(text == null ? "" : text).trim().replace(/,/g, "");
    if (t === "") return BLANK;
    var m = /^(\d*)(?:\.(\d*))?$/.exec(t);
    if (!m || (m[1] === "" && !m[2])) return undefined;
    var frac = m[2] || "";
    var v = BigInt((m[1] || "0") + (frac + "0".repeat(dp)).slice(0, dp));
    if (frac.length > dp && frac.charCodeAt(dp) >= 53) v += 1n; // half-up on first dropped digit
    return v;
  }
  function parseCount(text) {
    var s = String(text == null ? "" : text).trim();
    if (s === "") return BLANK;
    return /^\d+$/.test(s) ? BigInt(s) : undefined;
  }
  // metres (3 dp) -> mm ; millimetres (1 dp -> rounded to mm)
  function parseLength(text, unit) {
    var v = unit === "mm" ? parseScaled(text, 0) : parseScaled(text, 3);
    return v;
  }
  function divRound(n, d) { // half away from zero, d > 0
    if (d <= 0n) throw new RangeError("divRound: divisor must be positive");
    if (n < 0n) return -divRound(-n, d);
    return (n * 2n + d) / (2n * d);
  }
  function ceilDiv(n, d) {
    if (d <= 0n) throw new RangeError("ceilDiv: divisor must be positive");
    if (n <= 0n) return 0n;
    return (n + d - 1n) / d;
  }

  // ---------- formatting ----------
  function fmt(scaled, dp, outDp) {
    if (scaled === null || scaled === undefined) return "—";
    var neg = scaled < 0n; if (neg) scaled = -scaled;
    if (outDp === undefined) outDp = dp;
    if (outDp < dp) scaled = divRound(scaled, 10n ** BigInt(dp - outDp));
    else if (outDp > dp) scaled = scaled * 10n ** BigInt(outDp - dp);
    var s = scaled.toString().padStart(outDp + 1, "0");
    var whole = s.slice(0, s.length - outDp) || "0";
    var frac = outDp ? "." + s.slice(s.length - outDp) : "";
    return (neg ? "-" : "") + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + frac;
  }
  function trimNum(s) { return s.indexOf(".") < 0 ? s : s.replace(/0+$/, "").replace(/\.$/, ""); }
  function part(p1000) { return trimNum(fmt(p1000, 3, 3)); }
  function m3(cm3, dp) { return fmt(cm3, 6, dp === undefined ? 3 : dp); }
  function cft(cm3) { return fmt(divRound(cm3 * 100000000n, CM3_X1E8_PER_CFT), 2); }
  function kg(g, dp) { return fmt(g, 3, dp === undefined ? 1 : dp); }
  function litres(mL) { return fmt(mL, 3, 1); }
  function pct(bp) { return fmt(bp, 2, 2); }
  function factor(f) { return fmt(f, 4, 2); }
  function ratioStr(parts) {
    return parts.map(function (p) { return part(p.p1000); }).join(" : ");
  }

  // ---------- elements ----------
  // Each dimension declares its unit; the unit travels with the value into
  // the working shown on screen, so nobody has to guess mm from m.
  var ELEMENTS = [
    { id: "slab", label: "Slab / raft / PCC bed", work: "concrete",
      dims: [{ k: "length", label: "Length", unit: "m" }, { k: "width", label: "Width", unit: "m" }, { k: "thickness", label: "Thickness", unit: "mm" }],
      countLabel: "Number of slabs" },
    { id: "footing", label: "Footing (rectangular pad)", work: "concrete",
      dims: [{ k: "length", label: "Length", unit: "m" }, { k: "width", label: "Width", unit: "m" }, { k: "depth", label: "Depth", unit: "m" }],
      countLabel: "Number of footings" },
    { id: "column", label: "Column (rectangular)", work: "concrete",
      dims: [{ k: "width", label: "Width", unit: "mm" }, { k: "depth", label: "Depth", unit: "mm" }, { k: "height", label: "Height", unit: "m" }],
      countLabel: "Number of columns" },
    { id: "beam", label: "Beam / plinth beam / lintel", work: "concrete",
      dims: [{ k: "width", label: "Width", unit: "mm" }, { k: "depth", label: "Depth", unit: "mm" }, { k: "length", label: "Length", unit: "m" }],
      countLabel: "Number of beams" },
    { id: "plaster", label: "Plaster / screed (area × thickness)", work: "mortar",
      dims: [{ k: "length", label: "Length", unit: "m" }, { k: "height", label: "Height", unit: "m" }, { k: "thickness", label: "Thickness", unit: "mm" }],
      countLabel: "Number of faces" }
  ];
  function element(id) {
    for (var i = 0; i < ELEMENTS.length; i++) if (ELEMENTS[i].id === id) return ELEMENTS[i];
    return null;
  }

  /* Volume of one element type from its dimensions, in cm3, with the working.
     dims values are BigInt in the unit each dimension declares.
     Returns {ok:false, error} for an unknown element or a missing dimension —
     never 0. */
  function elementVolume(id, dims, count) {
    var el = element(id);
    if (!el) return { ok: false, error: "Unknown element type “" + id + "” — this tool has no volume formula for it." };
    var n = (count === undefined || count === null) ? 1n : count;
    if (n <= 0n) return { ok: false, error: "Number of " + id + "s must be at least 1." };
    var v = [], i, d;
    for (i = 0; i < el.dims.length; i++) {
      d = el.dims[i];
      var x = dims[d.k];
      if (x === undefined || x === null) return { ok: false, error: d.label + " is missing." };
      if (x <= 0n) return { ok: false, error: d.label + " must be greater than zero." };
      v.push(x);
    }
    var mm3, working;
    if (id === "plaster") {
      // area × thickness, with the area shown as its own step
      var areaMm2 = v[0] * v[1];                       // mm × mm
      mm3 = areaMm2 * v[2];                            // mm2 × mm
      working = [
        "Area = " + fmt(v[0], 3) + " m × " + fmt(v[1], 3) + " m = " + fmt(divRound(areaMm2, 1000n), 3) + " m²",
        "Volume = " + fmt(divRound(areaMm2, 1000n), 3) + " m² × " + fmt(v[2], 0) + " mm thickness = " + m3(divRound(mm3, MM3_PER_CM3), 4) + " m³"
      ];
    } else {
      mm3 = v[0] * v[1] * v[2];
      working = ["Volume = " + el.dims.map(function (dd, j) {
        return fmt(v[j], dd.unit === "mm" ? 0 : 3) + " " + dd.unit;
      }).join(" × ") + " = " + m3(divRound(mm3, MM3_PER_CM3), 4) + " m³ each"];
    }
    var oneCm3 = divRound(mm3, MM3_PER_CM3);
    var totalCm3 = oneCm3 * n;
    if (n > 1n) working.push("× " + n.toString() + " = " + m3(totalCm3, 3) + " m³ wet (finished) volume");
    else working.push("Wet (finished) volume = " + m3(totalCm3, 3) + " m³");
    return { ok: true, cm3: totalCm3, oneCm3: oneCm3, count: n, working: working, element: el };
  }

  /* Parse "1:1.5:3" / "1 : 2 : 4" / "1-2-4" into ratio parts.
     2 parts = cement:sand (mortar). 3 parts = cement:fine:coarse.
     Anything else is an error, NEVER a silent fallback. */
  var PART_LABELS = {
    2: [{ key: "cement", label: "Cement" }, { key: "sand", label: "Sand (fine aggregate)" }],
    3: [{ key: "cement", label: "Cement" }, { key: "sand", label: "Sand (fine aggregate)" }, { key: "agg", label: "Coarse aggregate" }]
  };
  function parseRatio(text) {
    var t = String(text == null ? "" : text).trim();
    if (t === "") return { ok: false, error: "No mix proportion given." };
    var raw = t.split(/[:\-\/–∶]/);
    if (raw.length < 2 || raw.length > 3) {
      return { ok: false, error: "A mix proportion needs 2 parts (cement : sand) or 3 parts (cement : sand : aggregate) — got " + raw.length + " in “" + t + "”." };
    }
    var parts = [], i, v;
    for (i = 0; i < raw.length; i++) {
      v = parseScaled(raw[i], 3);
      if (v === undefined || v === BLANK) return { ok: false, error: "“" + raw[i].trim() + "” in “" + t + "” is not a number." };
      if (v === 0n) return { ok: false, error: "A mix proportion cannot have a zero part (“" + t + "”)." };
      parts.push({ key: PART_LABELS[raw.length][i].key, label: PART_LABELS[raw.length][i].label, p1000: v });
    }
    var sum = parts.reduce(function (a, p) { return a + p.p1000; }, 0n);
    return { ok: true, parts: parts, sum: sum, text: ratioStr(parts) };
  }

  /* Normalise to the fraction of total dry volume each part takes.
     Returned as basis points (1e4) for display only — the quantities below
     divide by `sum` directly so no precision is lost. */
  function normaliseRatio(r) {
    return r.parts.map(function (p) {
      return { key: p.key, label: p.label, p1000: p.p1000, bp: divRound(p.p1000 * 10000n, r.sum) };
    });
  }

  // ---------- the calculation ----------
  /* Order matters and is fixed:
       wet volume  (from dimensions)
         × dry-volume factor      -> dry volume
         × (1 + wastage)          -> volume to order
         ÷ ratio                  -> each material
     Wastage is applied to the DRY volume, i.e. after the factor, because what
     is wasted is the dry material you bought, not the finished concrete. */
  function compute(input) {
    var vol = elementVolume(input.element, input.dims, input.count);
    if (!vol.ok) return { ok: false, reason: "dimensions", message: vol.error };

    var mix = input.mix;
    if (!mix) return { ok: false, reason: "no-mix-data", message: "No mix data: this tool holds no proportion for the mix selected. Nothing can be estimated from it — pick another mix or enter the proportion from your specification.", volume: vol };
    if (mix.designMix) {
      return {
        ok: false, reason: "design-mix-required", mix: mix, volume: vol,
        message: mix.refusal || ("Grade " + mix.label + " needs a DESIGNED mix, not a nominal one. This tool will not invent proportions for it.")
      };
    }
    var r = input.ratio;
    if (!r || !r.ok) return { ok: false, reason: "bad-ratio", message: (r && r.error) || "No mix proportion given.", volume: vol, mix: mix };

    var dryCm3 = divRound(vol.cm3 * input.dryFactor, 10000n);
    var orderCm3 = divRound(dryCm3 * (10000n + input.wastage), 10000n);

    var shares = normaliseRatio(r);
    var materials = shares.map(function (s) {
      var cm3 = divRound(orderCm3 * s.p1000, r.sum);
      var dens = s.key === "cement" ? input.cementDensity : (s.key === "sand" ? input.sandDensity : input.aggDensity);
      var grams = dens === null ? null : divRound(cm3 * dens, 1000n);
      var out = {
        key: s.key, label: s.label, p1000: s.p1000, bp: s.bp, cm3: cm3, grams: grams,
        densityKgM3: dens,
        derivation: [
          m3(orderCm3, 3) + " m³ to order × " + part(s.p1000) + "/" + part(r.sum) + " = " + m3(cm3, 3) + " m³"
        ]
      };
      if (grams !== null) {
        out.derivation.push(m3(cm3, 3) + " m³ × " + fmt(dens, 0) + " kg/m³ = " + kg(grams) + " kg");
      }
      if (s.key === "cement") {
        if (grams === null) {
          out.bags = null;
          out.bagNote = "Cement bulk density missing — mass and bags cannot be worked out.";
        } else if (input.bagG === null || input.bagG === undefined || input.bagG <= 0n) {
          out.bags = null;
          out.bagNote = "Bag mass missing — bags cannot be counted.";
        } else {
          out.bags = ceilDiv(grams, input.bagG);
          var exact = fmt(divRound(grams * 100n, input.bagG), 2);
          out.bags_exact = exact;
          out.derivation.push(kg(grams) + " kg ÷ " + kg(input.bagG, 0) + " kg per bag = " + exact + " bags → " + out.bags.toString() + " bags (rounded UP — part bags are not sold)");
        }
      }
      return out;
    });

    // Water: cement mass × water-cement ratio. 1 kg of water = 1 litre.
    var cementMat = materials[0];
    var water;
    if (input.wc === null) {
      water = { ok: false, reason: "no-wc", message: "Enter a water-cement ratio to get the water quantity. This tool does not assume one — it depends on exposure and workability, and the mix design or specification sets it." };
    } else if (cementMat.grams === null) {
      water = { ok: false, reason: "no-cement-mass", message: "Cement mass unknown, so water cannot be worked out." };
    } else {
      var mL = divRound(cementMat.grams * input.wc, 10000n);
      water = {
        ok: true, mL: mL,
        derivation: [kg(cementMat.grams) + " kg cement × " + fmt(input.wc, 4, 2) + " water-cement ratio = " + litres(mL) + " litres (1 kg of water = 1 litre)"]
      };
    }

    // Water-cement check against the limit the operator loaded. Never a bare
    // pass: the rule and its source travel with the verdict, and an empty
    // limit is reported as "not in this tool's data", not as "within limit".
    var wcCheck = null;
    if (input.wc !== null) {
      if (input.exposureMaxWC === null) {
        wcCheck = {
          state: "no-limit",
          message: input.exposureLabel
            ? "No maximum water-cement ratio loaded for exposure “" + input.exposureLabel + "”. This tool does not hold IS 456's limits — type the figure from your own copy of the standard. NOT checked."
            : "No exposure condition stated, so the water-cement ratio has not been checked against any limit."
        };
      } else if (input.wc > input.exposureMaxWC) {
        wcCheck = { state: "over", message: "Water-cement ratio " + fmt(input.wc, 4, 2) + " EXCEEDS the maximum " + fmt(input.exposureMaxWC, 4, 2) + " you entered for exposure “" + input.exposureLabel + "” (your figure, from IS 456)." };
      } else {
        wcCheck = { state: "within", message: "Water-cement ratio " + fmt(input.wc, 4, 2) + " is within the maximum " + fmt(input.exposureMaxWC, 4, 2) + " you entered for exposure “" + input.exposureLabel + "” (your figure, from IS 456). The limit was typed in by you — this tool holds no copy of the table." };
      }
    }

    return {
      ok: true,
      mix: mix,
      volume: vol,
      ratio: r,
      wetCm3: vol.cm3,
      dryCm3: dryCm3,
      orderCm3: orderCm3,
      materials: materials,
      water: water,
      wcCheck: wcCheck,
      draft: !!input.draft,
      working: vol.working.concat([
        "Dry volume = " + m3(vol.cm3, 3) + " m³ × " + factor(input.dryFactor) + " dry-volume factor = " + m3(dryCm3, 3) + " m³",
        "To order = " + m3(dryCm3, 3) + " m³ + " + pct(input.wastage) + "% wastage = " + m3(orderCm3, 3) + " m³",
        "Split in " + r.text + " (total " + part(r.sum) + " parts)"
      ])
    };
  }

  // ---------- validation of raw (string) form input ----------
  function validate(raw) {
    var errors = [], warnings = [];
    var el = element(raw.element);
    if (!el) { errors.push("Pick an element type."); return { errors: errors, warnings: warnings }; }

    var dims = {};
    el.dims.forEach(function (d) {
      var v = parseLength(raw.dims ? raw.dims[d.k] : "", d.unit);
      if (v === undefined) errors.push(d.label + ": “" + String((raw.dims || {})[d.k]).trim() + "” is not a number.");
      else if (v === BLANK) errors.push(d.label + " is required (in " + d.unit + ").");
      else if (v <= 0n) errors.push(d.label + " must be greater than zero.");
      else dims[d.k] = v;
    });

    var count = parseCount(raw.count);
    if (count === undefined) errors.push("Number of items must be a whole number.");
    else if (count === BLANK) count = 1n;
    else if (count === 0n) errors.push("Number of items must be at least 1.");

    // mix
    var mix = null, ratio = null, draft = false;
    if (raw.mixId === "custom") {
      mix = { id: "custom", label: "Your own proportion", parts: raw.customParts, designMix: false, kind: "convention", verified: false,
        source: "Entered by you. Check it against the structural drawing or specification.", sourceRef: "Your specification." };
      ratio = parseRatio(raw.customParts);
      if (!ratio.ok) errors.push(ratio.error);
      draft = true;
    } else {
      mix = Data.find(raw.mixId);
      if (!mix) {
        errors.push("No mix data: “" + String(raw.mixId) + "” is not in assets/mixdata.js.");
      } else if (mix.designMix) {
        // not an error — compute() reports it loudly as its own outcome
      } else if (!mix.parts) {
        errors.push("No mix data: " + mix.label + " has no proportion in assets/mixdata.js.");
      } else {
        ratio = parseRatio(mix.parts);
        if (!ratio.ok) errors.push("Mix data for " + mix.label + " is unusable: " + ratio.error);
        draft = !mix.verified;
      }
    }

    // dry-volume factor
    var dryFactor = parseScaled(raw.dryFactor, 4);
    if (dryFactor === undefined) errors.push("Dry-volume factor is not a number.");
    else if (dryFactor === BLANK) errors.push("Dry-volume factor is required.");
    else if (dryFactor < 10000n || dryFactor > 20000n) errors.push("Dry-volume factor must be between 1.00 and 2.00.");
    else {
      var lo = parseScaled(Data.conventions.dryVolumeFactor.lo, 4), hi = parseScaled(Data.conventions.dryVolumeFactor.hi, 4);
      if (dryFactor < lo || dryFactor > hi) {
        warnings.push("Dry-volume factor " + factor(dryFactor) + " is outside the commonly used " + Data.conventions.dryVolumeFactor.lo + "–" + Data.conventions.dryVolumeFactor.hi + " range. It is a convention, not a standard's requirement — but say why you changed it.");
      }
    }

    var wastage = parseScaled(raw.wastage, 2);
    if (wastage === undefined) errors.push("Wastage % is not a number.");
    else if (wastage === BLANK) wastage = 0n;
    else if (wastage > 10000n) errors.push("Wastage % must be 100 or less.");
    else if (wastage > 2500n) warnings.push("Wastage of " + pct(wastage) + "% is unusually high — check it.");

    var bagG = parseScaled(raw.bagKg, 3);
    if (bagG === undefined) errors.push("Cement bag mass is not a number.");
    else if (bagG === BLANK) errors.push("Cement bag mass is required to count bags.");
    else if (bagG === 0n) errors.push("Cement bag mass must be greater than zero.");

    function dens(v, label, required) {
      var d = parseScaled(v, 0);
      if (d === undefined) { errors.push(label + " is not a number."); return null; }
      if (d === BLANK) { if (required) errors.push(label + " is required."); return null; }
      if (d === 0n) { errors.push(label + " must be greater than zero."); return null; }
      return d;
    }
    var cementDensity = dens(raw.cementDensity, "Cement bulk density", true);
    var sandDensity = dens(raw.sandDensity, "Sand bulk density", false);
    var aggDensity = dens(raw.aggDensity, "Aggregate bulk density", false);

    var wc = parseScaled(raw.wc, 4);
    if (wc === undefined) { errors.push("Water-cement ratio is not a number."); wc = null; }
    else if (wc === BLANK) wc = null;
    else if (wc === 0n) { errors.push("Water-cement ratio must be greater than zero."); wc = null; }
    else if (wc > 15000n) warnings.push("A water-cement ratio above 1.5 is outside anything normally used — check it.");

    var exMax = parseScaled(raw.exposureMaxWC, 4);
    if (exMax === undefined) { errors.push("Maximum water-cement ratio is not a number."); exMax = null; }
    else if (exMax === BLANK) exMax = null;
    else if (exMax === 0n) { errors.push("Maximum water-cement ratio must be greater than zero."); exMax = null; }

    if (errors.length) return { errors: errors, warnings: warnings };

    return {
      errors: [], warnings: warnings,
      input: {
        element: raw.element, dims: dims, count: count,
        mix: mix, ratio: ratio, draft: draft,
        dryFactor: dryFactor, wastage: wastage, bagG: bagG,
        cementDensity: cementDensity, sandDensity: sandDensity, aggDensity: aggDensity,
        wc: wc, exposureMaxWC: exMax, exposureLabel: raw.exposureLabel || ""
      }
    };
  }

  /* Plain-text order slip — the same numbers with their derivation, so a
     mason or a supplier can check the arithmetic by hand. */
  function orderText(res) {
    if (!res.ok) return "NO ESTIMATE — " + res.message;
    var L = [];
    L.push("MIXMATE — MATERIAL ESTIMATE" + (res.draft ? "   *** DRAFT: PROPORTIONS UNVERIFIED ***" : ""));
    L.push("Estimate of quantities only. Not a mix design. The structural engineer's specification governs.");
    L.push("");
    L.push("Element : " + res.volume.element.label + " × " + res.volume.count.toString());
    L.push("Mix     : " + res.mix.label + "  (" + res.ratio.text + ")");
    L.push("");
    res.working.forEach(function (w) { L.push("  " + w); });
    L.push("");
    res.materials.forEach(function (m) {
      var line = "  " + m.label + ": " + m3(m.cm3, 3) + " m³ (" + cft(m.cm3) + " cft)";
      if (m.key === "cement" && m.bags !== null && m.bags !== undefined) line += "  =  " + m.bags.toString() + " bags";
      else if (m.grams !== null) line += "  ≈ " + kg(m.grams) + " kg";
      L.push(line);
      m.derivation.forEach(function (d) { L.push("      " + d); });
    });
    L.push("");
    L.push("  Water: " + (res.water.ok ? litres(res.water.mL) + " litres" : "not calculated — " + res.water.message));
    if (res.water.ok) res.water.derivation.forEach(function (d) { L.push("      " + d); });
    if (res.wcCheck) L.push("  w/c check: " + res.wcCheck.message);
    L.push("");
    L.push("Mix proportion source: " + res.mix.source);
    L.push("                       " + res.mix.sourceRef);
    L.push("Dry-volume factor is a site convention, not a standard's requirement.");
    return L.join("\n");
  }

  var api = {
    parseScaled: parseScaled, parseCount: parseCount, parseLength: parseLength,
    divRound: divRound, ceilDiv: ceilDiv,
    fmt: fmt, trimNum: trimNum, part: part, m3: m3, cft: cft, kg: kg, litres: litres, pct: pct, factor: factor, ratioStr: ratioStr,
    ELEMENTS: ELEMENTS, element: element, elementVolume: elementVolume,
    parseRatio: parseRatio, normaliseRatio: normaliseRatio,
    validate: validate, compute: compute, orderText: orderText,
    data: Data
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Mix = api;
})(typeof window !== "undefined" ? window : this);
