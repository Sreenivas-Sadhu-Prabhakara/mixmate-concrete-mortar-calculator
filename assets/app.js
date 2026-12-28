/* MixMate — UI wiring. All arithmetic lives in assets/mix.js, all code and
   convention values in assets/mixdata.js. Nothing here computes a quantity.
   Text from the user (a typed ratio) only ever reaches the DOM through
   textContent, never innerHTML. */
(function () {
  "use strict";

  var M = window.Mix, D = window.MixData;
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function opt(value, label) {
    var o = document.createElement("option");
    o.value = value; o.textContent = label;
    return o;
  }

  // ---------- element + its dimension fields ----------
  var elementSel = $("element"), dimsBox = $("dims");
  M.ELEMENTS.forEach(function (e) { elementSel.appendChild(opt(e.id, e.label)); });

  var DEFAULTS = {
    slab:    { length: "5", width: "4", thickness: "125" },
    footing: { length: "1.5", width: "1.5", depth: "0.3" },
    column:  { width: "230", depth: "300", height: "3" },
    beam:    { width: "230", depth: "450", length: "4" },
    plaster: { length: "10", height: "3", thickness: "12" }
  };
  var dimVals = {};

  function buildDims() {
    var e = M.element(elementSel.value);
    dimsBox.textContent = "";
    dimVals = {};
    e.dims.forEach(function (d) {
      var f = el("div", "field");
      var lab = el("label", null, d.label + " ");
      lab.htmlFor = "dim-" + d.k;
      lab.appendChild(el("span", "hint", d.unit === "mm" ? "mm" : "metres"));
      var wrap = el("div", "inp has-suf");
      var inp = document.createElement("input");
      inp.type = "number"; inp.id = "dim-" + d.k; inp.min = "0";
      inp.step = d.unit === "mm" ? "1" : "0.001";
      inp.inputMode = "decimal";
      inp.value = (DEFAULTS[e.id] && DEFAULTS[e.id][d.k]) || "";
      inp.addEventListener("input", render);
      wrap.appendChild(inp);
      wrap.appendChild(el("span", "suf", d.unit));
      f.appendChild(lab); f.appendChild(wrap);
      dimsBox.appendChild(f);
      dimVals[d.k] = inp;
    });
    $("count-label").textContent = e.countLabel;
    $("element-note").textContent = e.id === "plaster"
      ? "Area × thickness, per face. Have an area from a bill of quantities? Enter it as the length with a height of 1."
      : "Finished (wet) volume = " + e.dims.map(function (d) { return d.label.toLowerCase(); }).join(" × ") + ", × the number of items.";
    if (e.work === "mortar" && family !== "mortar") setFamily("mortar");
    if (e.work === "concrete" && family === "mortar") setFamily("in-nominal");
  }

  // ---------- mix family + mix ----------
  var family = "in-nominal";
  var famBox = $("families"), mixSel = $("mix");
  var FAM_EXTRA = [{ id: "custom", label: "Your own proportion", note: "Typed by you, from the drawing or specification." }];
  var allFams = D.families.concat(FAM_EXTRA);

  allFams.forEach(function (f) {
    var b = el("button", null, f.label.replace(/^India — /, "IN ").replace(/^Philippines — /, "PH "));
    b.type = "button";
    b.setAttribute("data-fam", f.id);
    b.addEventListener("click", function () { setFamily(f.id); render(); });
    famBox.appendChild(b);
  });

  function famOf(id) {
    for (var i = 0; i < allFams.length; i++) if (allFams[i].id === id) return allFams[i];
    return null;
  }
  function setFamily(id) {
    family = id;
    Array.prototype.forEach.call(famBox.children, function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-fam") === id ? "true" : "false");
    });
    var custom = id === "custom";
    $("custom-field").hidden = !custom;
    $("mix-field").hidden = custom;
    if (!custom) {
      var keep = mixSel.value;
      mixSel.textContent = "";
      D.mixes.filter(function (m) { return m.family === id; })
        .forEach(function (m) { mixSel.appendChild(opt(m.id, m.label + (m.designMix ? " — designed mix required" : " (" + m.parts + ")"))); });
      if (keep && D.find(keep) && D.find(keep).family === id) mixSel.value = keep;
    }
  }

  function mixId() { return family === "custom" ? "custom" : mixSel.value; }

  function renderMixNote() {
    var note = $("mix-note");
    note.textContent = "";
    if (family === "custom") return;
    var m = D.find(mixSel.value);
    if (!m) { note.textContent = "No data in assets/mixdata.js for this entry."; return; }
    if (!m.verified) {
      note.appendChild(el("span", "unver", "unverified"));
      note.appendChild(document.createTextNode(" "));
    }
    note.appendChild(document.createTextNode(m.source));
    note.appendChild(el("br"));
    note.appendChild(el("strong", null, "Source: "));
    note.appendChild(document.createTextNode(m.sourceRef));
  }

  // ---------- bag sizes, exposure, static notes ----------
  var bagBox = $("bagsizes");
  D.bagSizes.forEach(function (b) {
    var btn = el("button", null, b.label);
    btn.type = "button"; btn.setAttribute("data-bag", b.kg);
    btn.addEventListener("click", function () {
      $("bag").value = b.kg;
      Array.prototype.forEach.call(bagBox.children, function (x) {
        x.setAttribute("aria-pressed", x.getAttribute("data-bag") === b.kg ? "true" : "false");
      });
      render();
    });
    bagBox.appendChild(btn);
  });
  bagBox.firstChild.setAttribute("aria-pressed", "true");
  Array.prototype.forEach.call(bagBox.children, function (x, i) { if (i) x.setAttribute("aria-pressed", "false"); });

  var expSel = $("exposure");
  D.exposures.forEach(function (e) { expSel.appendChild(opt(e.id, e.label)); });
  expSel.addEventListener("change", function () {
    var e = D.exposure(expSel.value);
    $("exmax").value = e ? e.maxWC : "";     // ships empty on purpose
    render();
  });
  $("exposure-note").textContent = D.exposureNote;
  $("dry-note").textContent = D.conventions.dryVolumeFactor.source;

  // ---------- read the form ----------
  function readRaw() {
    var dims = {};
    Object.keys(dimVals).forEach(function (k) { dims[k] = dimVals[k].value; });
    var e = D.exposure(expSel.value);
    return {
      element: elementSel.value,
      dims: dims,
      count: $("count").value,
      mixId: mixId(),
      customParts: $("custom").value,
      dryFactor: $("dry").value,
      wastage: $("wastage").value,
      bagKg: $("bag").value,
      cementDensity: $("dcement").value,
      sandDensity: $("dsand").value,
      aggDensity: $("dagg").value,
      wc: $("wc").value,
      exposureMaxWC: $("exmax").value,
      exposureLabel: e && e.id ? e.label : ""
    };
  }

  // ---------- render ----------
  var confirmed = false;
  var lastSlip = "";

  function blocked(title, paras) {
    var box = el("div", "blocked");
    box.appendChild(el("h3", null, title));
    paras.forEach(function (p) { box.appendChild(el("p", p.cls || null, p.text)); });
    return box;
  }

  function qtyRow(m) {
    var tr = el("tr", m.key === "cement" ? "cement" : null);
    tr.appendChild(el("td", null, m.label));
    tr.appendChild(el("td", "num", M.m3(m.cm3) + " m³"));
    tr.appendChild(el("td", "num", M.cft(m.cm3) + " cft"));
    if (m.key === "cement") {
      tr.appendChild(el("td", "num", m.bags === null || m.bags === undefined
        ? "—" : m.bags.toString() + (m.bags === 1n ? " bag" : " bags")));
    } else {
      tr.appendChild(el("td", m.grams === null ? "num miss" : "num",
        m.grams === null ? "no density" : "≈ " + M.kg(m.grams) + " kg"));
    }
    return tr;
  }

  function render() {
    renderMixNote();
    var out = $("result");
    out.textContent = "";
    var raw = readRaw();
    var v = M.validate(raw);

    if (v.errors.length) {
      var box = el("div", "blocked");
      box.appendChild(el("h3", null, "No estimate — " + v.errors.length + (v.errors.length === 1 ? " problem" : " problems") + " with the input"));
      var ul = el("ul");
      v.errors.forEach(function (e) { ul.appendChild(el("li", null, e)); });
      var errs = el("div", "errors"); errs.appendChild(ul);
      box.appendChild(errs);
      box.appendChild(el("p", null, "Nothing is estimated until these are fixed — a blank is never treated as zero."));
      out.appendChild(box);
      lastSlip = M.orderText({ ok: false, message: v.errors.join(" ") });
      $("slipwrap").hidden = true;
      return;
    }

    var res = M.compute(v.input);

    if (!res.ok) {
      if (res.reason === "design-mix-required") {
        out.appendChild(blocked("Designed mix required — no proportions given", [
          { text: res.message },
          { text: res.mix.family === "ph-dpwh"
            ? "A DPWH class is proportioned by an approved mix design for the actual cement, aggregates and water, and proven by trial mixes; the strength is stated in the plans. There is no site ratio to apply."
            : "Grades above the nominal-mix range must be proportioned for the actual cement, aggregates, water and workability by a qualified engineer, following IS 10262. There is no nominal ratio to apply." },
          { text: "Site talk quotes ratios for these grades. This tool will not: a plausible-looking proportion for a structural grade is how under-strength concrete gets poured. Get the mix design, then enter its proportion under “Your own proportion”." },
          { cls: "src", text: "Source: " + res.mix.sourceRef }
        ]));
      } else {
        out.appendChild(blocked(res.reason === "no-mix-data" ? "No mix data" : "No estimate", [
          { text: res.message },
          { cls: "src", text: "Mix proportions live in assets/mixdata.js. Nothing is assumed in their place." }
        ]));
      }
      lastSlip = M.orderText(res);
      $("slipwrap").hidden = true;
      return;
    }

    // stamp
    if (res.draft && !confirmed) {
      out.appendChild(el("div", "stamp draft", "Draft — proportions unverified"));
    } else if (res.draft) {
      out.appendChild(el("div", "stamp checked", "Proportion confirmed by you"));
    }
    if (res.draft) {
      var lab = el("label", "confirm");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = confirmed;
      cb.addEventListener("change", function () { confirmed = cb.checked; render(); });
      lab.appendChild(cb);
      lab.appendChild(el("span", null, "I have checked this proportion against the structural drawing or specification. (This tool cannot verify it — see the source below.)"));
      out.appendChild(lab);
    }

    // headline
    var cement = res.materials[0];
    var head = el("div", "result-primary");
    head.appendChild(el("div", "k", "Cement"));
    head.appendChild(el("div", "v", (cement.bags === null || cement.bags === undefined ? "—" : cement.bags.toString() + (cement.bags === 1n ? " bag" : " bags"))));
    head.appendChild(el("div", "sub", (cement.grams === null ? "bulk density missing" : M.kg(cement.grams) + " kg at " + M.fmt(cement.densityKgM3, 0) + " kg/m³, in " + M.kg(v.input.bagG, 0) + " kg bags — rounded up to whole bags")));
    out.appendChild(head);

    // table
    var wrap = el("div", "tablewrap");
    wrap.tabIndex = 0; // a scrolling box must be reachable by keyboard
    var t = el("table", "qty");
    var thead = el("thead"), hr = el("tr");
    ["Material", "Volume m\u00b3", "Volume cft", "Mass / bags"].forEach(function (h, i) { hr.appendChild(el("th", i ? "num" : null, h)); });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = el("tbody");
    res.materials.forEach(function (m) { tb.appendChild(qtyRow(m)); });
    var wr = el("tr");
    wr.appendChild(el("td", null, "Water"));
    if (res.water.ok) {
      wr.appendChild(el("td", "num", M.litres(res.water.mL) + " litres"));
      wr.appendChild(el("td", "num", ""));
      wr.appendChild(el("td", "num", "w/c " + M.fmt(v.input.wc, 4, 2)));
    } else {
      var td = el("td", "miss", res.water.message);
      td.colSpan = 3;
      wr.appendChild(td);
    }
    tb.appendChild(wr);
    t.appendChild(tb);
    wrap.appendChild(t);
    out.appendChild(wrap);
    out.appendChild(el("p", "fine", "Volume to order " + M.m3(res.orderCm3) + " m³ of dry material for " + M.m3(res.wetCm3) + " m³ of finished " + (res.ratio.parts.length === 2 ? "mortar" : "concrete") + ", split " + res.ratio.text + "."));

    if (res.wcCheck) {
      out.appendChild(el("div", "verdict st-" + res.wcCheck.state, res.wcCheck.message));
    }
    if (v.warnings.length) {
      var wl = el("ul", "warnings");
      v.warnings.forEach(function (w) { wl.appendChild(el("li", null, w)); });
      out.appendChild(wl);
    }

    // working
    var det = el("details", "working");
    det.open = true;
    det.appendChild(el("summary", null, "Show the working"));
    var ol = el("ol");
    res.working.forEach(function (w) { ol.appendChild(el("li", null, w)); });
    res.materials.forEach(function (m) {
      m.derivation.forEach(function (d) { ol.appendChild(el("li", null, m.label + ": " + d)); });
    });
    if (res.water.ok) res.water.derivation.forEach(function (d) { ol.appendChild(el("li", null, "Water: " + d)); });
    det.appendChild(ol);
    out.appendChild(det);

    // sources
    var src = el("div", "srcbox");
    var p1 = el("p");
    p1.appendChild(el("b", null, "Mix proportion: "));
    p1.appendChild(document.createTextNode(res.mix.source + " " + res.mix.sourceRef));
    src.appendChild(p1);
    var p2 = el("p");
    p2.appendChild(el("b", null, "Dry-volume factor " + M.factor(v.input.dryFactor) + ": "));
    p2.appendChild(document.createTextNode(D.conventions.dryVolumeFactor.source));
    src.appendChild(p2);
    src.appendChild(el("p", null, "Quantity estimate only — not a mix design. The structural engineer's specification governs."));
    out.appendChild(src);

    lastSlip = M.orderText(res);
    $("slip").value = lastSlip;
  }

  // ---------- buttons ----------
  $("print").addEventListener("click", function () { window.print(); });
  $("copy").addEventListener("click", function () {
    $("slip").value = lastSlip;
    $("slipwrap").hidden = false;
    $("slip").select();
    var done = function (ok) { $("copy").textContent = ok ? "Copied" : "Select and copy"; setTimeout(function () { $("copy").textContent = "Copy order slip"; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastSlip).then(function () { done(true); }, function () { done(false); });
    } else { done(false); }
  });
  $("reset").addEventListener("click", function () {
    confirmed = false;
    elementSel.value = "slab";
    setFamily("in-nominal");
    mixSel.value = "M20";
    $("count").value = "1";
    $("custom").value = "1:2:4";
    $("dry").value = D.conventions.dryVolumeFactor.value;
    $("wastage").value = "5";
    $("bag").value = "50";
    $("wc").value = "";
    expSel.value = "";
    $("exmax").value = "";
    $("dcement").value = D.conventions.cementDensity.value;
    $("dsand").value = D.conventions.sandDensity.value;
    $("dagg").value = D.conventions.aggDensity.value;
    $("slipwrap").hidden = true;
    buildDims();
    render();
  });

  ["count", "custom", "dry", "wastage", "bag", "wc", "exmax", "dcement", "dsand", "dagg"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });
  mixSel.addEventListener("change", function () { confirmed = false; render(); });
  elementSel.addEventListener("change", function () { buildDims(); render(); });

  setFamily("in-nominal");
  mixSel.value = "M20";
  buildDims();
  render();
})();
