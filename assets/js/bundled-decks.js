/* QandA — bundled decks, embedded for file:// use.
 * GENERATED from data/*.json by tests/make_bundled.mjs — do not edit by hand;
 * re-run the generator after editing a deck, and `node tests/smoke.mjs`
 * fails if this file drifts from data/.
 * On http(s) the app fetches data/*.json directly; this copy is the fallback
 * when fetch is blocked (file://).
 */
globalThis.BUNDLED_DECKS = {
 "data/sample-questions.json": {
  "deck": {
   "title": "MedPrep Clinical Sample Deck",
   "description": "Sample questions exercising every schema field: multiple choice, free text, markdown, unicode, long rationales.",
   "questions": [
    {
     "id": "cardiology-001",
     "topic": "Cardiology",
     "prompt": "A 62-year-old man presents with **crushing central chest pain** radiating to his left arm, diaphoresis, and ST elevation in V2–V4. What is the most likely diagnosis?",
     "options": [
      {
       "label": "A",
       "text": "Acute anterior STEMI"
      },
      {
       "label": "B",
       "text": "Pulmonary embolism",
       "note": "Pulmonary embolism would more classically present with pleuritic pain, hypoxia and sinus tachycardia rather than localised ST elevation."
      },
      {
       "label": "C",
       "text": "Acute aortic dissection",
       "note": "Tearing pain radiating to the back, often with asymmetric pulses — though a dissection *can* involve the RCA and mimic an inferior STEMI."
      },
      {
       "label": "D",
       "text": "Acute pericarditis",
       "note": "Positional pain (worse lying flat, better sitting forward) with diffuse concave ST elevation and PR depression."
      }
     ],
     "answer": "A",
     "rationale": "Anterior lead changes (V2–V4) plus a typical ischaemic pain pattern localise the infarct to the LAD territory.\n\nPulmonary embolism would more classically present with pleuritic pain, hypoxia and a sinus tachycardia rather than localised ST elevation. Dissection pain is tearing, may radiate to the back, and classically with asymmetric pulses — though a dissection *can* involve the RCA and mimic an inferior STEMI. Pericarditis pain is positional (worse lying flat, better sitting forward) and shows diffuse concave ST elevation with PR depression.\n\n*Key teaching point:* ST elevation in contiguous anterior leads with a typical history is an anterior STEMI until proven otherwise — activate the cath lab.",
     "difficulty": "easy",
     "tags": [
      "ACS",
      "ECG",
      "chest pain"
     ],
     "source": "MedPrep-style clinical vignette"
    },
    {
     "id": "endocrine-002",
     "topic": "Endocrinology",
     "prompt": "A 45-year-old woman with Hashimoto's thyroiditis has fatigue, weight gain, cold intolerance and a TSH of 22 mIU/L (ref 0.4–4.0) with a free T4 of 6 pmol/L (ref 10–22).\n\nWhich investigation confirms the diagnosis, and what is first-line treatment?",
     "options": [
      {
       "label": "A",
       "text": "Repeat TFTs in 6 weeks — no treatment yet",
       "note": "Overt hypothyroidism with symptoms and a markedly raised TSH does not need repeat testing — treatment is indicated now."
      },
      {
       "label": "B",
       "text": "TPO antibodies — start levothyroxine 1.6 µg/kg/day"
      },
      {
       "label": "C",
       "text": "Triiodothyronine (T3) level — start liothyronine",
       "note": "Liothyronine monotherapy is not first-line: short half-life and supraphysiological T3 peaks."
      },
      {
       "label": "D",
       "text": "Thyroid ultrasound — start carbimazole",
       "note": "Carbimazole treats *hyper*thyroidism — a classic distractor direction error."
      }
     ],
     "answer": "B",
     "rationale": "Overt primary hypothyroidism (TSH ↑, free T4 ↓) with symptoms and a known autoimmune cause does not need repeat testing — treatment is indicated.\n\nLevothyroxine at roughly 1.6 µg/kg/day (using ideal body weight in patients over ~50 or with cardiac disease, dosing conservatively lower and titrating) is first-line. TPO antibodies confirm the autoimmune aetiology but are not required once the diagnosis is established.\n\nLiothyronine monotherapy is not first-line (short half-life, supraphysiological T3 peaks). Carbimazole treats *hyper*thyroidism — a classic distractor direction error.",
     "difficulty": "medium",
     "tags": [
      "thyroid",
      "hypothyroidism"
     ],
     "source": "MedPrep-style clinical vignette"
    },
    {
     "id": "nephrology-003",
     "topic": "Nephrology",
     "prompt": "A 70-year-old man with metastatic prostate cancer has a creatinine rising from 95 to 310 µmol/L over 48 hours, urine output < 0.2 mL/kg/h despite a fluid bolus, and bilateral hydronephrosis on ultrasound.\n\nWhat is the *single most appropriate next step*?",
     "options": [
      {
       "label": "A",
       "text": "Furosemide infusion",
       "note": "May increase urine output but does not relieve the obstruction and can worsen the pre-renal insult."
      },
      {
       "label": "B",
       "text": "Ureteric stents (or percutaneous nephrostomies)"
      },
      {
       "label": "C",
       "text": "Renal-dose dopamine",
       "note": "No proven renal benefit in trials of AKI."
      },
      {
       "label": "D",
       "text": "Emergency haemodialysis via temporary line",
       "note": "Dialysis treats the *consequences* of AKI, but the reversible cause here is mechanical — decompression often restores function within days."
      }
     ],
     "answer": "B",
     "rationale": "This is post-renal AKI from bilateral pelvic nodal/structural obstruction — decompress the collecting system. Cystoscopy with retrograde ureteric stents is first-line; percutaneous nephrostomy if stenting fails or the obstruction is tight.\n\nFurosemide may increase urine output but does not relieve obstruction and can worsen pre-renal insult. Dopamine has no proven renal benefit in trials. Dialysis treats the *consequences* of AKI (hyperkalaemia, acidosis, uraemia) but here the reversible cause is mechanical — decompression often restores function within days.",
     "difficulty": "medium",
     "tags": [
      "AKI",
      "obstruction",
      "oncology"
     ],
     "source": "MedPrep-style clinical vignette"
    },
    {
     "id": "pharmacology-004",
     "topic": "Pharmacology",
     "prompt": "Match the drug to its mechanism: which agent inhibits the **Na⁺–K⁺–2Cl⁻ cotransporter** in the thick ascending limb?",
     "options": [
      {
       "label": "A",
       "text": "Hydrochlorothiazide",
       "note": "Thiazides act on the Na⁺–Cl⁻ cotransporter in the distal convoluted tubule."
      },
      {
       "label": "B",
       "text": "Spironolactone",
       "note": "Antagonises the aldosterone receptor in the collecting duct."
      },
      {
       "label": "C",
       "text": "Furosemide"
      },
      {
       "label": "D",
       "text": "Acetazolamide",
       "note": "Inhibits carbonic anhydrase in the proximal tubule."
      }
     ],
     "answer": "C",
     "rationale": "Loop diuretics (furosemide, bumetanide, torasemide) block NKCC2 in the thick ascending limb — the site of ~25% filtered Na⁺ reabsorption, hence their potency and the classic electrolyte losses (hypokalaemia, hypomagnesaemia, metabolic alkalosis, hypercalciuria).\n\nThiazides act on the Na⁺–Cl⁻ cotransporter in the DCT; spironolactone antagonises the aldosterone receptor in the collecting duct; acetazolamide inhibits carbonic anhydrase in the proximal tubule.",
     "difficulty": "easy",
     "tags": [
      "diuretics",
      "renal"
     ],
     "source": "MedPrep-style pharmacology item"
    },
    {
     "id": "neurology-005",
     "topic": "Neurology",
     "prompt": "A 58-year-old woman presents with sudden-wave onset of *worst headache of her life*, neck stiffness, and a CT showing blood in the basal cisterns. The classic aneurysm site implicated is the bifurcation of which artery?",
     "options": [
      {
       "label": "A",
       "text": "Middle cerebral artery",
       "note": "A common aneurysm site, but the anterior communicating artery complex is the most common (~85% of SAH is aneurysmal)."
      },
      {
       "label": "B",
       "text": "Anterior communicating artery"
      },
      {
       "label": "C",
       "text": "Vertebral artery",
       "note": "Vertebral artery aneurysms typically present with posterior-circulation symptoms."
      },
      {
       "label": "D",
       "text": "Posterior communicating artery",
       "note": "The posterior communicating artery is the second most common site, after the anterior communicating complex."
      }
     ],
     "answer": "B",
     "rationale": "Thunderclap headache + subarachnoid blood = aneurysmal SAH until proven otherwise (~85% aneurysmal). The anterior communicating artery complex is the most common site, followed by the posterior communicating and MCA bifurcations.\n\nCT sensitivity is highest within 6 hours of onset and falls thereafter — if CT is negative but suspicion remains, lumbar puncture (xanthochromia) or CT angiography is the next step. Vasospasm risk peaks days 4–14; nimodipine improves outcomes.",
     "difficulty": "medium",
     "tags": [
      "SAH",
      "headache",
      "stroke"
     ],
     "source": "MedPrep-style clinical vignette"
    },
    {
     "id": "emergency-006",
     "topic": "Emergency Medicine",
     "prompt": "A 24-year-old man with anaphylaxis after wasp stings has BP 70/40, HR 130, stridor and widespread urticaria despite two doses of IM adrenaline 5 minutes apart.\n\nWhat is the appropriate next intervention, and at what approximate concentration?",
     "options": [
      {
       "label": "A",
       "text": "IV adrenaline infusion — 0.1 µg/kg/min, titrated"
      },
      {
       "label": "B",
       "text": "IV hydrocortisone 200 mg stat",
       "note": "An adjunct with slow, unproven effect on the acute airway–circulation collapse — it does not replace adrenaline."
      },
      {
       "label": "C",
       "text": "Nebulised salbutamol only",
       "note": "Can help persistent stridor, but this patient is also in shock — the titrated infusion addresses both."
      },
      {
       "label": "D",
       "text": "IM chlorphenamine 10 mg",
       "note": "Slow-onset adjunct; it does not replace adrenaline in refractory anaphylaxis."
      }
     ],
     "answer": "A",
     "rationale": "Refractory anaphylaxis after 2 IM adrenaline doses calls for a titrated IV adrenaline infusion (commonly 0.05–0.2 µg/kg/min via infusion pump, with continuous monitoring).\n\nSteroids and antihistamines are adjuncts with slow/unproven effect on the acute airway-circle collapse — they do not replace adrenaline. Nebulised adrenaline/salbutamol can help persistent stridor but this patient is in shock as well, so the infusion addresses both. Always check the infusion is *diluted and pumped* — bolus undiluted adrenaline infusions have caused iatrogenic hypertensive crises.",
     "difficulty": "hard",
     "tags": [
      "anaphylaxis",
      "resuscitation"
     ],
     "source": "MedPrep-style resuscitation item"
    },
    {
     "id": "haematology-007",
     "topic": "Haematology",
     "prompt": "A 30-year-old woman with iron-deficiency anaemia (ferritin 6 µg/L, Hb 88 g/L) is started on oral iron. Her haemoglobin should rise by at least **how many g/L per week**, and what is the earliest reticulocyte sign of response?",
     "options": [
      {
       "label": "A",
       "text": "~5 g/L/week; reticulocytosis within 3–5 days"
      },
      {
       "label": "B",
       "text": "~20 g/L/week; reticulocytosis within 24 hours",
       "note": "Overstates both the expected rise and the timing — response is ~5 g/L/week with reticulocytosis at day 3–5."
      },
      {
       "label": "C",
       "text": "~50 g/L/week; no reticulocyte change expected",
       "note": "Far above the expected rise, and reticulocytosis does occur (day 3–5, peaking day 7–10)."
      },
      {
       "label": "D",
       "text": "~1 g/L/month; MCV falls first",
       "note": "Too slow — MCV normalises late; the earliest sign of response is reticulocytosis."
      }
     ],
     "answer": "A",
     "rationale": "Adequate response to iron is a Hb rise of roughly 10 g/L over 2–4 weeks (~5 g/L/week), with a reticulocyte response appearing at day 3–5 (peaking around day 7–10). If there is no response by 4 weeks, check adherence, dose timing, ongoing blood loss, or malabsorption (coeliac screen) before escalating to IV iron.\n\nDosing note: current evidence favours *once-daily or alternate-day* dosing — hepcidin rebounds for ~24 h after a dose and blocks further absorption from divided doses.",
     "difficulty": "medium",
     "tags": [
      "anaemia",
      "iron"
     ],
     "source": "MedPrep-style clinical vignette"
    },
    {
     "id": "respiratory-008",
     "topic": "Respiratory",
     "prompt": "ABG of a 66-year-old smoker with worsening breathlessness: pH 7.32, PaCO₂ 68 mmHg, PaO₂ 58 mmHg on 28% Venturi, HCO₃⁻ 33 mmol/L.\n\nInterpret the acid–base disturbance (free text — e.g. \"partially compensated respiratory acidosis\").",
     "answer": "partially compensated respiratory acidosis",
     "rationale": "pH < 7.35 with a high PaCO₂ = respiratory acidosis. The HCO₃⁻ of 33 is *above* the acute expected value (≈24 + 3–4 per 10 mmHg CO₂ rise → ~28), indicating renal compensation is under way but pH is still acidic — hence *partially compensated*. In a known CO₂ retainer this may be chronic-at-baseline with an acute exacerbation; treat the exacerbation (target SpO₂ 88–92%, bronchodilators, steroids ± NIV if pH < 7.35 persists).\n\n*Unicode note:* mmHg, ±, µg and → render fine — the deck is UTF-8.",
     "difficulty": "hard",
     "tags": [
      "ABG",
      "COPD",
      "acid-base"
     ],
     "source": "MedPrep-style ABG item"
    },
    {
     "id": "infectious-009",
     "topic": "Infectious Disease",
     "prompt": "A 52-year-old immunocompromised man with HIV (CD4 40) presents with 2 weeks of progressive dyspnoea, dry cough, fever and bilateral perihilar interstitial infiltrates. A-a gradient is widened. The organism most likely to be found on bronchoalveolar lavage?",
     "options": [
      {
       "label": "A",
       "text": "Pneumocystis jirovecii"
      },
      {
       "label": "B",
       "text": "Streptococcus pneumoniae",
       "note": "More acute and lobar, usually with neutrophilia — not a subacute interstitial picture."
      },
      {
       "label": "C",
       "text": "Mycobacterium tuberculosis",
       "note": "On the differential in high-prevalence settings, but apical/cavitary change is less common at this CD4 range."
      },
      {
       "label": "D",
       "text": "CMV pneumonitis",
       "note": "Usually occurs at CD4 < 50 but is a diagnosis of exclusion after PJP is ruled out."
      }
     ],
     "answer": "A",
     "rationale": "Subacute dyspnoea + dry cough + CD4 < 200 (here 40) + perihilar interstitial infiltrates + widened A–a gradient is textbook *Pneumocystis jirovecii* pneumonia (PJP). Confirm with induced sputum/BAL immunofluorescence or PCR; start high-dose co-trimoxazole **plus prednisone** when PaO₂ < 70 mmHg or A–a gradient > 35.\n\nBacterial pneumonia is more acute and lobar; TB is on the differential in high-prevalence settings (often apical, with cavitation at this CD4 range is less common); CMV pneumonitis usually occurs at CD4 < 50 but is a diagnosis of exclusion after PJP is ruled out. Prophylactic co-trimoxazole stops when CD4 > 200 on ART.",
     "difficulty": "medium",
     "tags": [
      "HIV",
      "pneumonia",
      "opportunistic"
     ],
     "source": "MedPrep-style clinical vignette"
    }
   ]
  }
 },
 "data/stress-deck.json": {
  "deck": {
   "title": "Stress Deck (integration test)",
   "description": "Extreme-length content: very long rationale, one-word question, table + image in a prompt.",
   "questions": [
    {
     "id": "stress-long-001",
     "topic": "Stress Testing",
     "prompt": "A patient presents with an extremely long rationale requirement. **This question exists to prove** the answer pane scrolls internally while the question pane stays at 50dvh. *Italic text*, `inline code`, and a lot more prose follow to make the rationale genuinely long.\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\n\nExcepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.\n\nInteger in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula. Donec lobortis risus a elit. Etiam tempor. Ut ullamcorper, ligula ut dictum pharetra, nisi eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida.\n\nFusce commodo ullamcorper a lacus. Vestibulum ac lacinia quam. Nunc vitae orci ultricies auctor nibh. Duis tempus-sagittis congue. Vestibulum sed magna at nunc commodo placerat. Praesent blandit. Nulla nam. Integer ipsum mi, venenatis sed, laoreet ac, mollit sed, lectus. Proin quam nibh, sagittis in, eleifend ac, elmend ac, elmend.",
     "options": [
      {
       "label": "A",
       "text": "Long-form answer one"
      },
      {
       "label": "B",
       "text": "Long-form answer two"
      }
     ],
     "answer": "A",
     "rationale": "This rationale is deliberately enormous to prove internal scrolling.\n\n## Section one\n\nPellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Vestibulum tortor quam, feugiat vitae, ultricies eget, tempor sit amet, ante. Donec eu libero sit amet quam egestas semper. Aenean ultricies mi vitae est. Mauris placerat eleifend leo.\n\n## Section two\n\nQuisque sit amet est et sapien ullamcorper pharetra. Vestibulum erat wisi, condimentum sed, commodo vitae, ornare sit amet, wisi. Aenean fermentum, elit tincidunt condimentum imperdiet, luctus mauris nec nibh. Integer vitae urna.\n\n- List item one with a fair amount of text to wrap across lines\n- List item two\n- List item three\n\nPhasellus rhoncus. Aenean id metus id velit ullamcorper pulvinar. Vestibulum fermentum tortor id mi. Pellentesque porttitor, lacus in tempor condimentum, augue eros dictum tortor, nec ultrices eros tellus ac nibh.",
     "difficulty": "medium",
     "tags": [
      "stress",
      "long"
     ],
     "source": "Integration test deck"
    },
    {
     "id": "stress-short-002",
     "topic": "Stress Testing",
     "prompt": "OK?",
     "options": [
      {
       "label": "A",
       "text": "Yes"
      },
      {
       "label": "B",
       "text": "No"
      }
     ],
     "answer": "A",
     "rationale": "Short.",
     "difficulty": "easy",
     "source": "Integration test deck"
    },
    {
     "id": "stress-table-003",
     "topic": "Stress Testing",
     "prompt": "Interpret this table and image:\n\n| Finding | Value | Ref |\n|---|---|---|\n| Haemoglobin | 78 g/L | 130–170 |\n| MCV | 72 fL | 80–100 |\n| Ferritin | 6 µg/L | 30–400 |\n\n![Anaemic blood film placeholder](data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60'%3E%3Crect width='120' height='60' fill='%23cde'/%3E%3Ctext x='10' y='35' font-size='14'%3Eblood film%3C/text%3E%3C/svg%3E)\n\nWhat is the most likely diagnosis?",
     "options": [
      {
       "label": "A",
       "text": "Iron-deficiency anaemia"
      },
      {
       "label": "B",
       "text": "Anaemia of chronic disease"
      },
      {
       "label": "C",
       "text": "B12 deficiency"
      }
     ],
     "answer": "A",
     "rationale": "Microcytic, low ferritin → iron deficiency. (Table and inline-SVG image render inside the prompt.)",
     "difficulty": "easy",
     "source": "Integration test deck"
    }
   ]
  }
 },
 "data/slides-demo.json": {
  "deck": {
   "title": "Slides demo",
   "description": "Teaching slides: written-content pages, with and without pictures — mixed with a question.",
   "questions": [
    {
     "id": "slide-001",
     "type": "slide",
     "topic": "Study skills",
     "title": "How to use this deck",
     "content": "Slides are **written-content pages** — no question, no options, nothing to check.\n\n- Navigate with the arrow keys or Enter, exactly like the question pages.\n- A slide *with* a picture splits into two columns: text on the left, picture on the right.\n- A slide *without* a picture stays single column, like the question pages.\n\nEverything scales to fit the screen, just like the question cards."
    },
    {
     "id": "slide-002",
     "type": "slide",
     "topic": "Study skills",
     "title": "Spaced repetition",
     "image": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 480 270' width='480' height='270'><rect width='480' height='270' rx='12' fill='%23E6EEFF'/><text x='20' y='32' font-family='sans-serif' font-size='17' font-weight='bold' fill='%23101C2D'>Retention after learning</text><path d='M20 70 C 70 70 80 190 140 200' fill='none' stroke='%23BA1A1A' stroke-width='3'/><path d='M140 200 C 170 160 180 110 230 100 C 265 93 275 150 320 158 C 355 164 365 125 440 112' fill='none' stroke='%23003CB3' stroke-width='3'/><text x='110' y='232' font-family='sans-serif' font-size='13' fill='%23434653'>review 1</text><text x='240' y='232' font-family='sans-serif' font-size='13' fill='%23434653'>review 2</text><text x='360' y='232' font-family='sans-serif' font-size='13' fill='%23434653'>review 3</text><text x='20' y='256' font-family='sans-serif' font-size='13' fill='%23434653'>red: no review · blue: spaced reviews</text></svg>",
     "content": "Review material at *increasing intervals*: shortly after first learning it, then days, then weeks.\n\nEach successful recall flattens the forgetting curve, so fewer reviews are needed to retain the same knowledge.\n\nThe **R** key resets a question, and the *Reset saved answers* checkbox on the deck picker restarts a deck fresh — both are how spaced practice begins again.",
     "source": "Cepeda et al. 2006, Psychological Science"
    },
    {
     "id": "cardiology-q-1",
     "topic": "Cardiology",
     "prompt": "A 62-year-old man presents with **crushing central chest pain** radiating to his left arm, diaphoresis, and ECG changes in V2–V4. What is the most likely diagnosis?",
     "options": [
      {
       "label": "A",
       "text": "Acute anterior STEMI"
      },
      {
       "label": "B",
       "text": "Pulmonary embolism",
       "note": "More classically pleuritic pain with hypoxia and sinus tachycardia rather than localised ST elevation."
      },
      {
       "label": "C",
       "text": "Aortic dissection",
       "note": "Tearing pain radiating to the back, often with asymmetric pulses."
      },
      {
       "label": "D",
       "text": "Pericarditis",
       "note": "Positional pain (worse lying flat, better sitting forward) with diffuse concave ST elevation and PR depression."
      }
     ],
     "answer": "A",
     "rationale": "Slides and questions live in the same deck — the flow is continuous.\n\nAnterior lead changes (V2–V4) plus a typical ischaemic pain pattern localise to the LAD territory.",
     "difficulty": "easy"
    },
    {
     "id": "slide-003",
     "type": "slide",
     "topic": "Study skills",
     "title": "Summary",
     "content": "- **Slides** carry written content; a picture splits the card into two columns.\n- **Questions** carry options, checking, and the two-column answer review.\n- Both share the same capsule, shortcuts (`←`/`→`, `Enter`, `T`, `R`) and fit-to-page scaling."
    }
   ]
  }
 },
 "data/broken-deck.json": {
  "deck": {
   "title": "Broken deck (test fixture)",
   "questions": [
    {
     "id": "good-one",
     "topic": "Cardiology",
     "prompt": "This one is fine.",
     "answer": "A",
     "options": [
      {
       "label": "A",
       "text": "Fine"
      },
      {
       "label": "B",
       "text": "Also fine"
      }
     ]
    },
    {
     "id": "Bad_Id",
     "topic": "",
     "prompt": "Missing an answer field.",
     "answer": 42,
     "difficulty": "extreme",
     "bogus_field": true
    }
   ]
  }
 }
};
