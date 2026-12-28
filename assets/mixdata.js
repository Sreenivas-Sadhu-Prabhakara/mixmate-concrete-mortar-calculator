/* MixMate — THE data file.
   =========================================================================
   Every code/table/convention value this tool uses lives in THIS FILE and
   nowhere else. Edit it to match your copy of the standard or your project
   specification. Nothing here is fetched from a network.

   Each entry carries:
     source        where the value comes from, in words
     sourceRef     the named publication, as precisely as it can be stated
     verified      false = THIS TOOL CANNOT ATTRIBUTE THE EXACT PUBLISHED
                   VALUE. The UI stamps every result built on an unverified
                   entry as DRAFT until you confirm it against the document.
     kind          "code"       a value printed in a standard or specification
                   "convention" widely-used site practice, not a standard
                   "derived"    plain arithmetic, nothing to verify

   WHY SO MUCH IS MARKED UNVERIFIED
   IS 456 tabulates nominal mixes by MASS of dry aggregate per 50 kg of
   cement together with a fine:coarse ratio and a water limit — not as the
   "1 : 1.5 : 3" volumetric strings site practice quotes. The strings below
   are the traditional proportions that correspond to those grades in common
   use. They are seeded as a starting point only. Put your own copy of the
   table in here before anybody orders material against this tool.

   An authoritative-looking wrong proportion is far worse than a blank the
   operator has to fill in.
   ========================================================================= */
(function (root) {
  "use strict";

  var IS456 = "IS 456 — Plain and Reinforced Concrete, Code of Practice (Bureau of Indian Standards). Check the edition and table numbering in your own copy.";
  var IS10262 = "IS 10262 — Concrete Mix Proportioning, Guidelines (Bureau of Indian Standards).";
  /* Philippine site letters vs DPWH Item 405 classes are TWO DIFFERENT SYSTEMS.
     Checked 22 Dec 2026: https://aedoconstruction.com/blog/concrete-mix-ratio-philippines/ (reports reading DPWH Department Order 32 s.2025,
     10 Feb 2025); older Table 405.2 copy: https://dpwhaccreditedme.blogspot.com/2017/04/item-405-structural-concrete.html (April 2017). */
  var PH_SITE = "Philippine site estimating habit: letters for volumetric site mixes (AA 1:1.5:3, A 1:2:4, B 1:2.5:5, C 1:3:6; C is the leanest). These letters have nothing to do with DPWH Item 405 classes. Source: https://aedoconstruction.com/blog/concrete-mix-ratio-philippines/ (checked 22 Dec 2026). Your project specification governs.";
  var DPWH = "DPWH Standard Specifications, Item 405 Structural Concrete, current text Department Order 32 s.2025 (10 Feb 2025) as reported at https://aedoconstruction.com/blog/concrete-mix-ratio-philippines/ (checked 22 Dec 2026; the order itself was not read). The class letter sets the use and aggregate size; the strength is stated beside it in the plans and proven by trial mixes.";
  var DPWH_OLD = " Older Table 405.2 (https://dpwhaccreditedme.blogspot.com/2017/04/item-405-structural-concrete.html) gave a minimum cement content for this class of ";
  var DPWH_UNCONF = " — whether DO 32 s.2025 kept that figure could not be read, so this tool does not compute with it. Take the cement content from the approved mix design.";
  var NOT_DPWH = " If your plans say DPWH Class A, B or C, do not use these mixes: pick the DPWH class instead. DPWH Class C needs MORE cement than Class A.";
  var SITE = "Site practice / project specification. Not a value published in a standard.";

  /* ---- mixes -----------------------------------------------------------
     parts: "cement : fine : coarse" (3 parts) or "cement : fine" (2 parts,
            mortar). null = this tool holds NO proportion for the grade.
     designMix: true = the grade is outside the nominal-mix range; the tool
            must refuse to invent proportions and say a designed mix is
            required. Do not "fix" this by typing a ratio in here.
  -------------------------------------------------------------------- */
  var mixes = [
    /* India — nominal mix range */
    { id: "M5",   family: "in-nominal", label: "M5",   parts: "1:5:10", designMix: false, kind: "code", verified: false,
      source: "Nominal mix grade inside the range IS 456 tabulates. Proportion is the traditional volumetric string for this grade, not a figure quoted from the table.", sourceRef: IS456 },
    { id: "M7.5", family: "in-nominal", label: "M7.5", parts: "1:4:8",  designMix: false, kind: "code", verified: false,
      source: "Nominal mix grade inside the range IS 456 tabulates. Proportion is the traditional volumetric string for this grade, not a figure quoted from the table.", sourceRef: IS456 },
    { id: "M10",  family: "in-nominal", label: "M10",  parts: "1:3:6",  designMix: false, kind: "code", verified: false,
      source: "Nominal mix grade inside the range IS 456 tabulates. Proportion is the traditional volumetric string for this grade, not a figure quoted from the table.", sourceRef: IS456 },
    { id: "M15",  family: "in-nominal", label: "M15",  parts: "1:2:4",  designMix: false, kind: "code", verified: false,
      source: "Nominal mix grade inside the range IS 456 tabulates. Proportion is the traditional volumetric string for this grade, not a figure quoted from the table.", sourceRef: IS456 },
    { id: "M20",  family: "in-nominal", label: "M20",  parts: "1:1.5:3", designMix: false, kind: "code", verified: false,
      source: "Highest grade for which IS 456 tabulates a nominal mix. Proportion is the traditional volumetric string for this grade, not a figure quoted from the table.", sourceRef: IS456 },

    /* India — design mix only. parts MUST stay null. */
    { id: "M25", family: "in-design", label: "M25", parts: null, designMix: true, kind: "code", verified: true,
      source: "Above the nominal-mix range. IS 456 tabulates nominal mixes only for the lower grades; this grade needs a mix designed for the actual cement, aggregates and water by a qualified engineer. Site talk quotes \"M25 = 1:1:2\" — that is NOT an IS nominal mix and this tool will not emit it.", sourceRef: IS456 + " Design procedure: " + IS10262 },
    { id: "M30", family: "in-design", label: "M30", parts: null, designMix: true, kind: "code", verified: true,
      source: "Above the nominal-mix range — designed mix required.", sourceRef: IS456 + " Design procedure: " + IS10262 },
    { id: "M35", family: "in-design", label: "M35", parts: null, designMix: true, kind: "code", verified: true,
      source: "Above the nominal-mix range — designed mix required.", sourceRef: IS456 + " Design procedure: " + IS10262 },
    { id: "M40", family: "in-design", label: "M40", parts: null, designMix: true, kind: "code", verified: true,
      source: "Above the nominal-mix range — designed mix required.", sourceRef: IS456 + " Design procedure: " + IS10262 },

    /* Philippines — class mixes */
    /* Philippines — site mix letters. Ids kept so nothing that names them breaks. */
    { id: "PH-A", family: "ph-class", label: "Site mix A — not DPWH Class A", parts: "1:2:4",   designMix: false, kind: "convention", verified: false,
      source: "Philippine site mix letter, by volume. NSCP (National Structural Code of the Philippines) is a structural design code and proportions concrete by ACI-style mix design, NOT by a volumetric class mix — do not cite NSCP for this ratio." + NOT_DPWH, sourceRef: PH_SITE },
    { id: "PH-B", family: "ph-class", label: "Site mix B — not DPWH Class B", parts: "1:2.5:5", designMix: false, kind: "convention", verified: false,
      source: "Philippine site mix letter, by volume. Not an NSCP proportion." + NOT_DPWH, sourceRef: PH_SITE },
    { id: "PH-C", family: "ph-class", label: "Site mix C — not DPWH Class C", parts: "1:3:6",   designMix: false, kind: "convention", verified: false,
      source: "Philippine site mix letter, by volume, and the leanest of them. Not an NSCP proportion." + NOT_DPWH, sourceRef: PH_SITE },

    /* Philippines — DPWH Item 405 classes. Designed mixes: parts MUST stay null. */
    { id: "DPWH-A", family: "ph-dpwh", label: "DPWH Class A", parts: null, designMix: true, kind: "code", verified: false,
      refusal: "DPWH Class A is a designed mix (superstructures and heavily reinforced members). This tool will not turn it into a site ratio. Take the cement content from the approved mix design.",
      source: "DPWH Class A: superstructures and heavily reinforced parts." + DPWH_OLD + "360 kg/m³ (9 bags of 40 kg), max water/cement 0.53" + DPWH_UNCONF, sourceRef: DPWH },
    { id: "DPWH-B", family: "ph-dpwh", label: "DPWH Class B", parts: null, designMix: true, kind: "code", verified: false,
      refusal: "DPWH Class B is a designed mix (footings, gravity walls). This tool will not turn it into a site ratio. Take the cement content from the approved mix design.",
      source: "DPWH Class B: footings and gravity walls." + DPWH_OLD + "320 kg/m³ (8 bags of 40 kg), max water/cement 0.58" + DPWH_UNCONF, sourceRef: DPWH },
    { id: "DPWH-C", family: "ph-dpwh", label: "DPWH Class C", parts: null, designMix: true, kind: "code", verified: false,
      refusal: "DPWH Class C is a designed mix (thin reinforced sections, railings, precast piles) and needs MORE cement than Class A — not the lean site mix C. This tool will not turn it into a site ratio. Take the cement content from the approved mix design.",
      source: "DPWH Class C: thin reinforced sections, railings, precast piles." + DPWH_OLD + "380 kg/m³ (9.5 bags of 40 kg), max water/cement 0.55" + DPWH_UNCONF, sourceRef: DPWH },
    { id: "DPWH-P", family: "ph-dpwh", label: "DPWH Class P", parts: null, designMix: true, kind: "code", verified: false,
      refusal: "DPWH Class P is a designed mix. This tool will not turn it into a site ratio. Take the cement content from the approved mix design.",
      source: "DPWH Class P." + DPWH_OLD + "440 kg/m³ (11 bags of 40 kg), max water/cement 0.49" + DPWH_UNCONF, sourceRef: DPWH },
    { id: "DPWH-SEAL", family: "ph-dpwh", label: "DPWH Seal", parts: null, designMix: true, kind: "code", verified: false,
      refusal: "DPWH Seal concrete is a designed mix. This tool will not turn it into a site ratio. Take the cement content from the approved mix design.",
      source: "DPWH Seal concrete." + DPWH_OLD + "380 kg/m³ (9.5 bags of 40 kg), max water/cement 0.58" + DPWH_UNCONF, sourceRef: DPWH },

    /* Mortar / plaster — cement : sand */
    { id: "MT-1-3", family: "mortar", label: "1:3 cement mortar", parts: "1:3", designMix: false, kind: "convention", verified: false,
      source: "Common cement:sand mortar proportion. Your specification governs.", sourceRef: SITE },
    { id: "MT-1-4", family: "mortar", label: "1:4 cement mortar", parts: "1:4", designMix: false, kind: "convention", verified: false,
      source: "Common cement:sand mortar proportion. Your specification governs.", sourceRef: SITE },
    { id: "MT-1-5", family: "mortar", label: "1:5 cement mortar", parts: "1:5", designMix: false, kind: "convention", verified: false,
      source: "Common cement:sand mortar proportion. Your specification governs.", sourceRef: SITE },
    { id: "MT-1-6", family: "mortar", label: "1:6 cement mortar", parts: "1:6", designMix: false, kind: "convention", verified: false,
      source: "Common cement:sand mortar proportion. Your specification governs.", sourceRef: SITE }
  ];

  var families = [
    { id: "in-nominal", label: "India — IS 456 nominal mix range", note: "IS 456 tabulates nominal mixes only for the lower grades." },
    { id: "in-design",  label: "India — designed mix grades",      note: "No proportions. A designed mix per IS 10262 is required." },
    { id: "ph-class",   label: "Philippines — site mix letters",   note: "Site convention, not an NSCP proportion and not a DPWH class." },
    { id: "ph-dpwh",    label: "Philippines — DPWH Item 405 class", note: "No proportions. A designed (approved) mix is required." },
    { id: "mortar",     label: "Mortar / plaster (cement : sand)", note: "Proportion comes from your specification." }
  ];

  /* ---- conventions: adjustable, NOT requirements of any standard ------ */
  var conventions = {
    dryVolumeFactor: {
      value: "1.54", min: "1.00", max: "2.00", lo: "1.52", hi: "1.57", kind: "convention", verified: true,
      label: "Dry-volume factor",
      source: "A WIDELY-USED SITE CONVENTION, NOT A REQUIREMENT OF ANY STANDARD. Dry cement, sand and aggregate bulk up: the loose dry volume you must buy exceeds the finished wet volume. Values from about 1.52 to 1.57 are all in use (some sites use 1.50 or 1.65 for mortar). No standard this tool can cite prescribes a single figure.",
      sourceRef: SITE
    },
    cementDensity: { value: "1440", unit: "kg/m³", kind: "convention", verified: true,
      label: "Cement bulk density",
      source: "Loose bulk density of cement, conventionally taken as about 1440 kg/m³ (a 50 kg bag then occupies roughly 0.0347 m³). It varies with the cement and how it is packed; adjust it if you measure your own.",
      sourceRef: SITE },
    sandDensity: { value: "1600", unit: "kg/m³", kind: "convention", verified: false,
      label: "Sand bulk density",
      source: "Only used to show a mass alongside the volume. Sand bulk density varies widely with grading and moisture (bulking of damp sand is significant). Measure yours or leave the mass figure out of the order.",
      sourceRef: SITE },
    aggDensity: { value: "1500", unit: "kg/m³", kind: "convention", verified: false,
      label: "Coarse aggregate bulk density",
      source: "Only used to show a mass alongside the volume. Varies with the rock and the grading. Measure yours.",
      sourceRef: SITE }
  };

  var bagSizes = [
    { id: "50", kg: "50", label: "50 kg (India)" },
    { id: "40", kg: "40", label: "40 kg (Philippines)" }
  ];

  /* ---- water-cement ratio ---------------------------------------------
     DELIBERATELY UNSEEDED. IS 456 gives a MAXIMUM free water-cement ratio
     per exposure condition for reinforced concrete, and the workability and
     the mix design move the figure around inside that limit. Shipping one
     asserted number would be a guess dressed as a code value, so the limits
     start empty: type the figure from YOUR copy of the standard and it is
     used as a check on the ratio you enter. Until then the tool reports
     "no limit in this tool's data" — never a reassuring pass.
  -------------------------------------------------------------------- */
  var exposures = [
    { id: "", label: "— not stated —", maxWC: "" },
    { id: "mild",       label: "Mild",        maxWC: "" },
    { id: "moderate",   label: "Moderate",    maxWC: "" },
    { id: "severe",     label: "Severe",      maxWC: "" },
    { id: "very-severe", label: "Very severe", maxWC: "" },
    { id: "extreme",    label: "Extreme",     maxWC: "" }
  ];
  var exposureNote = "Exposure classes as named by IS 456, which tabulates a maximum free water-cement ratio against each for reinforced concrete. This tool ships the limits EMPTY on purpose — fill them in from your own copy (Settings below, or edit assets/mixdata.js). The tool never guesses one.";

  var api = {
    mixes: mixes,
    families: families,
    conventions: conventions,
    bagSizes: bagSizes,
    exposures: exposures,
    exposureNote: exposureNote,
    refs: { IS456: IS456, IS10262: IS10262, DPWH: DPWH, PH_SITE: PH_SITE, SITE: SITE },
    /* Returns the entry or null. Callers must treat null as "no mix data"
       and must NOT fall back to zero quantities. */
    find: function (id) {
      for (var i = 0; i < mixes.length; i++) if (mixes[i].id === id) return mixes[i];
      return null;
    },
    exposure: function (id) {
      for (var i = 0; i < exposures.length; i++) if (exposures[i].id === id) return exposures[i];
      return null;
    }
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MixData = api;
})(typeof window !== "undefined" ? window : this);
