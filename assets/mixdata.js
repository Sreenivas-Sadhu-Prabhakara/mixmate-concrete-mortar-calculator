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
  var DPWH = "Philippine site convention. Class mixes of this form are associated with the DPWH Standard Specifications for Highways, Bridges and Airports (Item 405, Structural Concrete). Verify against the current issue and against your project specification.";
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
    { id: "PH-A", family: "ph-class", label: "Class A", parts: "1:2:4",   designMix: false, kind: "code", verified: false,
      source: "Philippine class mix as quoted on site. NSCP (National Structural Code of the Philippines) is a structural design code and proportions concrete by ACI-style mix design, NOT by a volumetric class mix — do not cite NSCP for this ratio.", sourceRef: DPWH },
    { id: "PH-B", family: "ph-class", label: "Class B", parts: "1:2.5:5", designMix: false, kind: "code", verified: false,
      source: "Philippine class mix as quoted on site. Not an NSCP proportion.", sourceRef: DPWH },
    { id: "PH-C", family: "ph-class", label: "Class C", parts: "1:3:6",   designMix: false, kind: "code", verified: false,
      source: "Philippine class mix as quoted on site. Not an NSCP proportion.", sourceRef: DPWH },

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
    { id: "ph-class",   label: "Philippines — class mix",          note: "Site convention, not an NSCP proportion." },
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
    refs: { IS456: IS456, IS10262: IS10262, DPWH: DPWH, SITE: SITE },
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
