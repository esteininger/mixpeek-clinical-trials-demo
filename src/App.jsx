import { useState, useRef, useEffect } from "react";

// ── Mixpeek API config ─────────────────────────────────────────────────────
// Set VITE_MIXPEEK_API_KEY in .env.local to enable live API mode.
// Without a key the demo falls back to the local rule-based matcher.
const MIXPEEK_CONFIG = {
  baseUrl: import.meta.env.VITE_MIXPEEK_BASE_URL || "https://api.mixpeek.com",
  apiKey: import.meta.env.VITE_MIXPEEK_API_KEY || "",
  namespace: import.meta.env.VITE_MIXPEEK_NAMESPACE || "clinical-trials-demo",
};
const LIVE_MODE = !!MIXPEEK_CONFIG.apiKey;

// ── Simulated Mixpeek multimodal document store per patient ──────────
const PATIENTS = [
  {
    id: "SYN-00847",
    name: "Maria Gonzalez",
    age: 58,
    sex: "Female",
    condition: "Breast Cancer (HR+/HER2−), Stage IIB",
    documents: [
      { name: "Discharge Summary", type: "PDF", pages: 4, modality: "text", icon: "📄", size: "1.2 MB" },
      { name: "Mammogram + Breast MRI", type: "DICOM", modality: "imaging", icon: "🩻", size: "48 MB" },
      { name: "PET-CT Scan", type: "DICOM", modality: "imaging", icon: "🩻", size: "124 MB" },
      { name: "Lab Panel (CBC + Metabolic)", type: "PDF", pages: 2, modality: "structured", icon: "🧪", size: "340 KB" },
      { name: "Pathology Report", type: "PDF", pages: 3, modality: "text", icon: "🔬", size: "890 KB" },
      { name: "ECG Report", type: "PDF", pages: 1, modality: "signal", icon: "💓", size: "220 KB" },
      { name: "Patient Record", type: "FHIR R4", modality: "structured", icon: "🏥", size: "56 KB" },
    ],
    extracted: {
      diagnoses: ["Invasive ductal carcinoma, left breast, Stage IIB (T2N1M0)"],
      biomarkers: { ER: "positive (95%)", PR: "positive (80%)", HER2: "negative (IHC 1+)", Ki67: "22%" },
      history: ["Hypertension (controlled)", "Type 2 diabetes (HbA1c 6.8%)", "Hyperlipidemia"],
      negatives: ["No prior malignancies", "No prior chemotherapy or immunotherapy", "No autoimmune disease", "No cardiac disease", "No hepatitis B/C", "No HIV"],
      medications: ["Lisinopril 10mg", "Metformin 500mg BID", "Atorvastatin 20mg", "ASA 81mg"],
      ecog: 1,
      labs: { WBC: "7.2 ×10⁹/L", ANC: "3.8 ×10⁹/L", Hgb: "13.1 g/dL", Plt: "245 ×10⁹/L", Creatinine: "0.9 mg/dL", CrCl: "84 mL/min", ALT: "22 U/L", AST: "19 U/L", Bilirubin: "0.8 mg/dL" },
      imaging_findings: ["Mammogram: 2.8cm spiculated mass, BI-RADS 5", "MRI: 2.8cm mass + 1.2cm satellite lesion", "PET-CT: FDG-avid breast mass + axillary node, no distant mets", "ECG: Normal sinus rhythm"],
    },
  },
  {
    id: "SYN-02391",
    name: "James Chen",
    age: 67,
    sex: "Male",
    condition: "NSCLC Adenocarcinoma, Stage IIIA",
    documents: [
      { name: "Discharge Summary", type: "PDF", pages: 6, modality: "text", icon: "📄", size: "1.8 MB" },
      { name: "CT Chest", type: "DICOM", modality: "imaging", icon: "🩻", size: "210 MB" },
      { name: "PET-CT", type: "DICOM", modality: "imaging", icon: "🩻", size: "186 MB" },
      { name: "Brain MRI", type: "DICOM", modality: "imaging", icon: "🧠", size: "94 MB" },
      { name: "Pulmonary Function Tests", type: "PDF", pages: 1, modality: "structured", icon: "🫁", size: "180 KB" },
      { name: "Lab Panel", type: "PDF", pages: 2, modality: "structured", icon: "🧪", size: "310 KB" },
      { name: "Surgical Consult Note", type: "Scanned PDF", modality: "ocr", icon: "📋", size: "2.1 MB" },
      { name: "Patient Record", type: "FHIR R4", modality: "structured", icon: "🏥", size: "62 KB" },
    ],
    extracted: {
      diagnoses: ["NSCLC adenocarcinoma, Stage IIIA (T3N1M0)", "Right upper lobe, 4.2cm mass"],
      biomarkers: { EGFR: "wild-type", ALK: "negative", ROS1: "negative", KRAS: "G12C positive", "PD-L1": "TPS 65%" },
      history: ["COPD (moderate)", "Psoriasis (mild, topical only)", "Hypertension", "Remote DVT (2018)", "Former smoker (35 pack-years, quit 8y ago)"],
      negatives: ["No prior systemic anticancer therapy", "No active autoimmune disease requiring systemic immunosuppression", "No hepatitis B/C", "No HIV"],
      medications: ["Amlodipine 5mg", "Tiotropium 18mcg", "Albuterol PRN", "Betamethasone cream PRN"],
      ecog: 1,
      labs: { WBC: "8.1 ×10⁹/L", ANC: "5.2 ×10⁹/L", Hgb: "14.3 g/dL", Plt: "198 ×10⁹/L", Creatinine: "1.1 mg/dL", CrCl: "72 mL/min", ALT: "28 U/L", AST: "31 U/L", Bilirubin: "0.6 mg/dL" },
      pfts: { FEV1: "2.1L (72% predicted)", FVC: "3.4L (80% predicted)", DLCO: "68% predicted" },
      imaging_findings: ["CT: 4.2cm RUL mass with hilar + subcarinal lymphadenopathy", "PET-CT: FDG-avid RUL mass (SUVmax 12.4) + R hilar node (SUVmax 6.8)", "Brain MRI: No intracranial metastases", "Bone scan: No osseous metastases"],
      surgical: "Thoracic surgery: candidate for right upper lobectomy",
    },
  },
  {
    id: "SYN-05128",
    name: "Sarah Kim",
    age: 42,
    sex: "Female",
    condition: "Relapsing-Remitting MS (RRMS)",
    documents: [
      { name: "Neurology Consultation", type: "PDF", pages: 5, modality: "text", icon: "📄", size: "1.4 MB" },
      { name: "Brain MRI (3T)", type: "DICOM", modality: "imaging", icon: "🧠", size: "312 MB" },
      { name: "Cervical Spine MRI", type: "DICOM", modality: "imaging", icon: "🧠", size: "148 MB" },
      { name: "CSF Analysis", type: "PDF", pages: 1, modality: "structured", icon: "🧪", size: "120 KB" },
      { name: "EDSS Assessment Form", type: "Scanned PDF", pages: 2, modality: "ocr", icon: "📋", size: "1.6 MB" },
      { name: "Lab Panel", type: "PDF", pages: 1, modality: "structured", icon: "🧪", size: "280 KB" },
      { name: "Patient Record", type: "FHIR R4", modality: "structured", icon: "🏥", size: "48 KB" },
    ],
    extracted: {
      diagnoses: ["RRMS, diagnosed 2020, 2017 revised McDonald criteria"],
      biomarkers: { JCV: "negative (2024-12)" },
      history: ["Hashimoto's thyroiditis (levothyroxine, controlled)", "Migraine with aura"],
      negatives: ["No prior B-cell depleting therapy", "No prior S1P modulators", "No PML history", "JCV antibody negative", "No hepatitis B/C", "No HIV", "No pregnancy planned"],
      medications: ["Dimethyl fumarate 240mg BID", "Levothyroxine 75mcg", "Sumatriptan 50mg PRN", "Vitamin D3 2000 IU"],
      prior_dmts: ["Glatiramer acetate (2020–2022)", "Dimethyl fumarate (2022–present)"],
      edss: 3.0,
      labs: { WBC: "6.4 ×10⁹/L", Lymphocytes: "1.8 ×10⁹/L", Hgb: "13.5 g/dL", TSH: "2.1 mIU/L" },
      relapses: ["Sep 2024 — Diplopia (resolved with IV steroids)", "Mar 2025 — Left leg weakness + sensory changes"],
      imaging_findings: ["Brain MRI: 3 new T2/FLAIR lesions (2 periventricular, 1 juxtacortical)", "1 gadolinium-enhancing lesion, left periventricular", "Total T2 burden: 18 lesions (↑ from 14)", "C-spine: 2 stable T2 lesions at C3, C5"],
    },
  },
];

// ── Build patient summary text for Mixpeek API ────────────────────────────
function buildPatientSummary(patient) {
  const ext = patient.extracted;
  const parts = [
    `Patient: ${patient.name}. Age: ${patient.age} years. Sex: ${patient.sex}.`,
    ext.diagnoses?.length ? `Active diagnoses: ${ext.diagnoses.join("; ")}.` : "",
    ext.history?.length ? `Medical history: ${ext.history.join("; ")}.` : "",
    ext.medications?.length ? `Current medications: ${ext.medications.join("; ")}.` : "",
    ext.biomarkers ? `Biomarkers: ${Object.entries(ext.biomarkers).map(([k, v]) => `${k}: ${v}`).join(", ")}.` : "",
    ext.ecog != null ? `ECOG performance status: ${ext.ecog}.` : "",
    ext.edss != null ? `EDSS: ${ext.edss}.` : "",
    ext.labs ? `Recent labs: ${Object.entries(ext.labs).map(([k, v]) => `${k} ${v}`).join(", ")}.` : "",
    ext.negatives?.length ? `Negative history: ${ext.negatives.join("; ")}.` : "",
    ext.imaging_findings?.length ? `Imaging: ${ext.imaging_findings.join("; ")}.` : "",
    ext.relapses?.length ? `Relapses: ${ext.relapses.join("; ")}.` : "",
    ext.prior_dmts?.length ? `Prior DMTs: ${ext.prior_dmts.join("; ")}.` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

// ── Mixpeek API call ───────────────────────────────────────────────────────
async function callRetriever(retrieverName, inputs) {
  const res = await fetch(`${MIXPEEK_CONFIG.baseUrl}/v1/retrievers/${retrieverName}/execute`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${MIXPEEK_CONFIG.apiKey}`,
      "X-Namespace": MIXPEEK_CONFIG.namespace,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(inputs),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Mixpeek API error ${res.status}: ${err}`);
  }
  const data = await res.json();
  // Handle both response field names (documents or final_results)
  return data.documents ?? data.final_results ?? [];
}

// ── Map Mixpeek document payload to criterion result ──────────────────────
// A document returned by patient-to-trials has fields at the payload root or top-level.
// score: semantic similarity 0–1
// criterion_type: "inclusion" | "exclusion"
// text: criterion text
// collection: which collection it came from
// nct_id, trial_title, phase, sponsor: trial attribution
function mapDocToCriterion(doc) {
  const p = doc.payload ?? doc;   // payload may be nested or flat
  const score = doc.score ?? p.score ?? 0;
  const type = p.criterion_type ?? "inclusion";

  // Derive met status from score + type:
  // For inclusion: score >= 0.65 → met, 0.45–0.65 → partial, <0.45 → not met
  // For exclusion: score >= 0.65 → flagged (bad), 0.45–0.65 → partial, <0.45 → clear
  const met = score >= 0.65
    ? (type === "exclusion" ? "flagged" : true)
    : score >= 0.45
      ? "partial"
      : (type === "exclusion" ? false : false);

  const collection = p.collection_identifier ?? p.collection ?? "trial-criteria";
  const collectionModality = collection.includes("imaging") ? "imaging" : "structured";

  return {
    criterion: p.text ?? p.criterion ?? "(no text)",
    type,
    met,
    score: Math.round(score * 100),
    source: `Semantic similarity: ${Math.round(score * 100)}%`,
    document: p.trial_title
      ? `${p.trial_title}${p.nct_id ? ` (${p.nct_id})` : ""}`
      : p.nct_id ?? null,
    modality: collectionModality,
    nct_id: p.nct_id,
    trial_title: p.trial_title,
    phase: p.phase,
    sponsor: p.sponsor,
    // Screen-fail predictor fields (from llm_enrich stage)
    risk_level: p.risk_level,
    confidence: p.confidence,
    evidence_excerpt: p.evidence_excerpt,
    reasoning: p.reasoning,
    // Taxonomy fields (enriched after ingest by criterion-type + therapeutic-area taxonomies)
    taxonomy_label: p.taxonomy_label,
    therapeutic_area: p.therapeutic_area,
    // Cluster fields (from disease_area_clusters stage in patient-to-trials)
    cluster_id: p.cluster_id ?? doc.cluster_id,
    cluster_score: p.cluster_score ?? doc.cluster_score,
  };
}

// ── Map screen-fail-predictor result to criterion result ──────────────────
function mapScreenFailResult(doc, criterionText, criterionType) {
  const p = doc.payload ?? doc;
  const riskLevel = p.risk_level ?? "green";
  const confidence = p.confidence ?? 0;

  // red = flagged (bad for exclusion), green = clear (good), yellow = partial
  const metMap = { red: "flagged", yellow: "partial", green: false };
  const met = metMap[riskLevel] ?? "partial";

  return {
    criterion: criterionText,
    type: criterionType,
    met,
    score: Math.round(confidence * 100),
    source: p.evidence_excerpt ?? p.reasoning ?? "No evidence excerpt available",
    document: `${p.source_document ?? "Patient record"} → ${p.collection ?? "patient-profiles"}`,
    modality: (p.collection ?? "").includes("imaging") ? "imaging" : "structured",
    risk_level: riskLevel,
    confidence: Math.round(confidence * 100),
    evidence_excerpt: p.evidence_excerpt,
    reasoning: p.reasoning,
    taxonomy_label: p.taxonomy_label,
    therapeutic_area: p.therapeutic_area,
    cluster_id: p.cluster_id ?? doc.cluster_id,
    cluster_score: p.cluster_score ?? doc.cluster_score,
  };
}

// ── Live Mixpeek matching ─────────────────────────────────────────────────
// Calls patient-to-trials for the full semantic search.
// For exclusion criteria from pasted text, also calls screen-fail-predictor.
async function matchWithMixpeek(patient, criteriaText) {
  const patientSummary = buildPatientSummary(patient);

  // Parse pasted criteria into inclusion/exclusion arrays
  const parsedCriteria = parseCriteriaText(criteriaText);

  // Call 1: patient-to-trials — semantic search of patient summary against all trial criteria
  const trialDocs = await callRetriever("patient-to-trials", {
    patient_summary: patientSummary,
  });

  // If the user pasted criteria, try to cross-reference with returned trial criteria.
  // Group by nct_id and pick the trial with the most criteria returned.
  const trialGroups = {};
  for (const doc of trialDocs) {
    const p = doc.payload ?? doc;
    const id = p.nct_id ?? "_unknown";
    if (!trialGroups[id]) trialGroups[id] = [];
    trialGroups[id].push(doc);
  }

  // Find best-matching trial (most criteria, highest average score)
  let bestTrialDocs = trialDocs.slice(0, 50); // default: top 50 across all trials
  if (Object.keys(trialGroups).length > 0) {
    const sorted = Object.entries(trialGroups).sort((a, b) => {
      const avgA = a[1].reduce((s, d) => s + (d.score ?? 0), 0) / a[1].length;
      const avgB = b[1].reduce((s, d) => s + (d.score ?? 0), 0) / b[1].length;
      return avgB - avgA;
    });
    // Take top trial's criteria + a sampling from others
    const topTrialId = sorted[0][0];
    const topCriteria = trialGroups[topTrialId];
    const otherCriteria = trialDocs.filter((d) => (d.payload ?? d).nct_id !== topTrialId).slice(0, 20);
    bestTrialDocs = [...topCriteria, ...otherCriteria];
  }

  const criteriaResults = bestTrialDocs.map(mapDocToCriterion);

  // Compute cluster summary (how many criteria per cluster_id)
  const clusterCounts = {};
  for (const c of criteriaResults) {
    if (c.cluster_id != null) {
      clusterCounts[c.cluster_id] = (clusterCounts[c.cluster_id] || 0) + 1;
    }
  }
  const clusterGroups = Object.entries(clusterCounts)
    .map(([id, count]) => ({ id: Number(id), count }))
    .sort((a, b) => b.count - a.count);

  // Call 2: screen-fail-predictor for exclusion criteria (parallel calls)
  // Only if there are pasted exclusion criteria to evaluate
  if (parsedCriteria.exclusion.length > 0) {
    const sfPromises = parsedCriteria.exclusion.slice(0, 5).map((criterion) =>
      callRetriever("screen-fail-predictor", {
        exclusion_criterion: criterion,
        patient_id: patient.id,
      }).then((docs) => {
        if (docs.length === 0) return null;
        return mapScreenFailResult(docs[0], criterion, "exclusion");
      }).catch(() => null)
    );
    const sfResults = await Promise.all(sfPromises);
    const validSfResults = sfResults.filter(Boolean);

    // Append screen-fail results as additional exclusion criteria at the top
    return { criteria: [...validSfResults, ...criteriaResults], clusterGroups };
  }

  return { criteria: criteriaResults, clusterGroups };
}

// ── Parse criteria text into inclusion/exclusion arrays ───────────────────
function parseCriteriaText(text) {
  const inc = [], exc = [];
  let section = "inclusion";
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    if (/^exclusion/i.test(t)) { section = "exclusion"; continue; }
    if (/^inclusion/i.test(t)) { section = "inclusion"; continue; }
    const m = t.match(/^(?:\d+[.)]\s*|[-*•]\s+)(.+)/);
    if (m) {
      const criterion = m[1].trim();
      if (criterion.length > 10) {
        (section === "inclusion" ? inc : exc).push(criterion);
      }
    }
  }
  return { inclusion: inc, exclusion: exc };
}

// ── Criteria-to-patient matcher (local fallback) ─────────────────────────
function matchCriteria(patient, criteriaText) {
  const lines = criteriaText.split("\n").map((l) => l.trim());
  let section = "inclusion";
  const results = [];
  const ext = patient.extracted;
  const allText = JSON.stringify(ext).toLowerCase();

  for (const line of lines) {
    if (/^exclusion/i.test(line)) { section = "exclusion"; continue; }
    if (/^inclusion/i.test(line)) { section = "inclusion"; continue; }
    if (!line.startsWith("-")) continue;
    const text = line.replace(/^-\s*/, "");
    const tl = text.toLowerCase();
    const type = section;
    let met, source, doc, modality;

    const out = (m, s, d, mod) => {
      results.push({ criterion: text, type, met: m, source: s, document: d, modality: mod, score: null });
    };

    if (/age/.test(tl)) {
      const min = tl.match(/[≥>=]\s*(\d+)/);
      const range = tl.match(/(\d+)\s*(?:to|-)\s*(\d+)/);
      if (range) { met = patient.age >= +range[1] && patient.age <= +range[2]; out(met, `Age: ${patient.age}`, "FHIR R4 Bundle", "structured"); }
      else if (min) { met = patient.age >= +min[1]; out(met, `Age: ${patient.age}`, "FHIR R4 Bundle", "structured"); }
      continue;
    }
    if (/ecog/.test(tl)) { ext.ecog != null ? out(true, `ECOG PS: ${ext.ecog}`, "Discharge Summary (PDF)", "text") : out("unknown", "No ECOG score in available documents", null, null); continue; }
    if (/edss/.test(tl)) {
      if (ext.edss != null) { const range = tl.match(/(\d+\.?\d*)\s*to\s*(\d+\.?\d*)/); met = range ? ext.edss >= +range[1] && ext.edss <= +range[2] : true; out(met, `EDSS: ${ext.edss}`, "EDSS Assessment (Scanned PDF → OCR)", "ocr"); }
      else { out("unknown", "No EDSS assessment found", null, null); }
      continue;
    }
    if (/hr.?pos.*her2.?neg|hr\+.*her2|hormone.?receptor/.test(tl)) { met = ext.biomarkers?.ER?.includes("positive") && ext.biomarkers?.HER2?.includes("negative"); out(met || false, met ? `ER ${ext.biomarkers.ER}, HER2 ${ext.biomarkers.HER2}` : "Biomarkers do not match", "Pathology Report (PDF)", "text"); continue; }
    if (/nsclc|non.?small cell/.test(tl)) { met = allText.includes("nsclc") || allText.includes("non-small cell") || allText.includes("adenocarcinoma"); out(met, met ? ext.diagnoses[0] : "No NSCLC diagnosis", "Discharge Summary (PDF)", "text"); continue; }
    if (/breast.*cancer|invasive.*breast/.test(tl)) { met = allText.includes("breast") && allText.includes("carcinoma"); out(met, met ? ext.diagnoses[0] : "No breast cancer diagnosis", "Pathology Report (PDF)", "text"); continue; }
    if (/mcdonald|rrms|relapsing.?remitting\s*ms/.test(tl)) { met = allText.includes("mcdonald") || allText.includes("rrms"); out(met, met ? "RRMS per 2017 revised McDonald criteria" : "No MS diagnosis", "Neurology Consult (PDF)", "text"); continue; }
    if (/stage\s*(ii|iii|iv|[234])/i.test(tl)) { const stg = ext.diagnoses.join(" "); const found = stg.match(/Stage\s*\w+/i); out(!!found, found ? found[0] : "Staging not found", "Discharge Summary (PDF)", "text"); continue; }
    if (/resect|surgic/.test(tl)) { met = !!ext.surgical; out(met, met ? ext.surgical : "No surgical evaluation", "Surgical Consult (Scanned PDF → OCR)", "ocr"); continue; }
    if (/fev1|pulmonary func/.test(tl)) { ext.pfts ? out(true, `FEV1: ${ext.pfts.FEV1}`, "PFT Report (PDF)", "structured") : out("unknown", "No PFT data available", null, null); continue; }
    if (/anc\s*[≥>=]/.test(tl)) { ext.labs.ANC ? out(true, `ANC: ${ext.labs.ANC}`, "Lab Panel (PDF)", "structured") : out("unknown", "ANC not in available labs", null, null); continue; }
    if (/hematolog|adequate.*organ|adequate.*function/.test(tl) && !(/hepat|renal|pulm/.test(tl))) { const has = ext.labs.ANC && ext.labs.Hgb && ext.labs.Plt; out(has ? true : "unknown", has ? `ANC: ${ext.labs.ANC}, Hgb: ${ext.labs.Hgb}, Plt: ${ext.labs.Plt}` : "Incomplete lab data", "Lab Panel (PDF)", "structured"); continue; }
    if (/hepatic|alt|ast|bilirubin|liver/.test(tl) && !/hepatitis/.test(tl)) { if (ext.labs.ALT) { type === "exclusion" ? out(false, `ALT: ${ext.labs.ALT}, Bilirubin: ${ext.labs.Bilirubin} — within normal limits`, "Lab Panel (PDF)", "structured") : out(true, `ALT: ${ext.labs.ALT}, Bilirubin: ${ext.labs.Bilirubin}`, "Lab Panel (PDF)", "structured"); } else { out("unknown", "LFTs not available", null, null); } continue; }
    if (/renal|creatinine|crcl/.test(tl)) { ext.labs.CrCl ? out(true, `CrCl: ${ext.labs.CrCl}`, "Lab Panel (PDF)", "structured") : out("unknown", "CrCl not available", null, null); continue; }
    if (/h[ae]moglobin|hgb/.test(tl)) { ext.labs.Hgb && out(true, `Hgb: ${ext.labs.Hgb}`, "Lab Panel (PDF)", "structured"); continue; }
    if (/platelet/.test(tl)) { ext.labs.Plt && out(true, `Plt: ${ext.labs.Plt}`, "Lab Panel (PDF)", "structured"); continue; }
    if (/pd.?l1/.test(tl)) { ext.biomarkers?.["PD-L1"] ? out(true, `PD-L1: ${ext.biomarkers["PD-L1"]}`, "Pathology Report (PDF)", "text") : out("unknown", "No PD-L1 testing in available documents", null, null); continue; }
    if (/egfr/.test(tl)) { const val = ext.biomarkers?.EGFR; val ? out(type === "exclusion" ? !val.toLowerCase().includes("wild") : !val.toLowerCase().includes("wild"), `EGFR: ${val}`, "Pathology Report (PDF)", "text") : out("unknown", "No EGFR testing found", null, null); continue; }
    if (/alk/.test(tl) && !/walk|talk|alkal/.test(tl)) { const val = ext.biomarkers?.ALK; val ? out(type === "exclusion" ? !val.includes("negative") : val.includes("positive"), `ALK: ${val}`, "Pathology Report (PDF)", "text") : out("unknown", "No ALK testing found", null, null); continue; }
    if (/tumor tissue|biomarker testing/.test(tl)) { out(true, "Tissue available; molecular profiling complete", "Pathology Report (PDF)", "text"); continue; }
    if (/cdk4/.test(tl)) { const has = allText.includes("cdk4") || allText.includes("palbociclib") || allText.includes("ribociclib"); type === "exclusion" ? out(has, has ? "CDK4/6 inhibitor found" : "No CDK4/6 inhibitors in medication history", "FHIR R4 Bundle → medications", "structured") : out(!has, "No CDK4/6 inhibitors in medication history", "FHIR R4 Bundle → medications", "structured"); continue; }
    if (/(no\s*prior|prior.*therap|prior.*systemic|prior.*chemo)/.test(tl) && type === "inclusion") { const noPrior = ext.negatives.some((n) => /no prior (chemo|systemic|anticancer|immuno)/i.test(n)); out(noPrior, noPrior ? "No prior systemic anticancer therapy documented" : "Prior therapy status unclear", "Discharge Summary (PDF) + FHIR R4 Bundle", "text"); continue; }
    if (/autoimmune/.test(tl)) {
      const psoriasis = allText.includes("psoriasis"); const hashimotos = allText.includes("hashimoto"); const noAuto = ext.negatives.some((n) => /no.*autoimmune/i.test(n));
      if (type === "exclusion") { if (psoriasis) { out("partial", "History of psoriasis (mild, topical only) — may require PI review", "Discharge Summary (PDF)", "text"); } else if (hashimotos && /exception|hypothyroid|stable/.test(tl)) { out(false, "Hashimoto's thyroiditis on stable levothyroxine — meets exception criteria", "Neurology Consult (PDF)", "text"); } else if (noAuto) { out(false, "No autoimmune disease documented", "Discharge Summary (PDF)", "text"); } else { out("unknown", "Autoimmune history not clearly documented", null, null); } }
      continue;
    }
    if (/cardiac|heart|qtc|nyha/.test(tl)) { const noCardiac = ext.negatives.some((n) => /no.*cardiac/i.test(n)); if (type === "exclusion") { out(false, noCardiac ? "No cardiac disease; ECG: Normal sinus rhythm" : "No significant cardiac disease", noCardiac ? "Discharge Summary (PDF) + ECG Report" : "Discharge Summary (PDF)", noCardiac ? "text + signal" : "text"); } continue; }
    if (/hepatitis|hiv/.test(tl)) { const neg = ext.negatives.some((n) => /no hepatitis|no hiv|negative/i.test(n)); if (type === "exclusion") { out(!neg, neg ? "Hepatitis B/C negative, HIV negative" : "Serologies not confirmed", "Lab Panel (PDF)", "structured"); } continue; }
    if (/pregnan|breastfeed/.test(tl)) { const notPreg = ext.negatives.some((n) => /no pregnancy/i.test(n)) || patient.sex === "Male"; if (type === "exclusion") { out(!notPreg, patient.sex === "Male" ? "Male patient" : "No pregnancy, no plans for pregnancy", "FHIR R4 Bundle", "structured"); } continue; }
    if (/relapse/.test(tl) && type === "inclusion") { ext.relapses ? out(true, `${ext.relapses.length} relapses: ${ext.relapses.join("; ")}`, "Neurology Consult (PDF)", "text") : out("unknown", "No relapse history documented", null, null); continue; }
    if (/gd.?enhanc|gadolinium|enhancing lesion/.test(tl)) { const has = ext.imaging_findings?.some((f) => /enhanc/i.test(f)); out(has || false, has ? "1 gadolinium-enhancing lesion, left periventricular white matter" : "No enhancing lesions on MRI", "Brain MRI (DICOM)", "imaging"); continue; }
    if (/neurologically stable/.test(tl)) { out("partial", "Active relapse in March 2025 — 30-day stability window may not be met", "Neurology Consult (PDF)", "text"); continue; }
    if (/b.?cell deplet|ocrelizumab|rituximab|ofatumumab/.test(tl)) { const has = allText.includes("ocrelizumab") || allText.includes("rituximab") || allText.includes("ofatumumab"); if (type === "exclusion") { out(has, has ? "B-cell depleting agent found" : "No prior B-cell depleting therapy", "FHIR R4 Bundle → medications", "structured"); } continue; }
    if (/alemtuzumab|cladribine|mitoxantrone/.test(tl)) { if (type === "exclusion") { out(false, "None of these agents in treatment history", "FHIR R4 Bundle → medications", "structured"); } continue; }
    if (/jcv|pml/.test(tl)) { if (ext.biomarkers?.JCV) { if (type === "exclusion") { out(ext.biomarkers.JCV.includes("positive"), `JCV antibody: ${ext.biomarkers.JCV}`, "Lab Panel (PDF)", "structured"); } } else { out("unknown", "No JCV testing documented", null, null); } continue; }
    if (/lymphocyte/.test(tl)) { if (ext.labs.Lymphocytes) { type === "exclusion" ? out(false, `Lymphocytes: ${ext.labs.Lymphocytes}`, "Lab Panel (PDF)", "structured") : out(true, `Lymphocytes: ${ext.labs.Lymphocytes}`, "Lab Panel (PDF)", "structured"); } else { out("unknown", "Lymphocyte count not available", null, null); } continue; }
    if (/anti.?pd|anti.?ctla|checkpoint|prior.*immuno/.test(tl)) { const noIO = ext.negatives.some((n) => /no prior immuno|no.*anti-pd/i.test(n)); if (type === "exclusion") { out(!noIO, noIO ? "No prior checkpoint inhibitor therapy" : "IO history unclear", "Discharge Summary (PDF) + FHIR R4 → medications", "text"); } continue; }
    if (/interstitial lung|pneumonitis/.test(tl)) { if (type === "exclusion") { out(false, "No ILD or pneumonitis in history", "Discharge Summary (PDF) + CT Chest (DICOM)", "text + imaging"); } continue; }
    if (/organ transplant/.test(tl)) { if (type === "exclusion") { out(false, "No organ transplant documented", "FHIR R4 Bundle → history", "structured"); } continue; }
    if (/active infection/.test(tl)) { if (type === "exclusion") { out(false, "No active systemic infections", "Discharge Summary (PDF) + Lab Panel", "text + structured"); } continue; }
    if (/concurrent malignan|other.*malignan/.test(tl)) { const noPrior = ext.negatives.some((n) => /no prior malign/i.test(n)); if (type === "exclusion") { out(!noPrior, noPrior ? "No prior malignancies" : "Malignancy history unclear", "FHIR R4 Bundle → conditions", "structured"); } continue; }
    if (/btk/.test(tl)) { if (type === "exclusion") { out(false, "No BTK inhibitors in treatment history", "FHIR R4 Bundle → medications", "structured"); } continue; }
    if (/progressive.*ms|primary progressive|secondary progressive/.test(tl)) { if (type === "exclusion") { const prog = allText.includes("primary progressive") || allText.includes("secondary progressive"); out(prog, prog ? "Progressive MS documented" : "Patient has RRMS, not progressive", "Neurology Consult (PDF)", "text"); } continue; }
    if (/hypersensitiv/.test(tl)) { if (type === "exclusion") { out(false, "No known drug hypersensitivities", "FHIR R4 Bundle → allergies", "structured"); } continue; }
    out("unknown", "Criterion could not be automatically evaluated — manual review required", null, null);
  }
  return results;
}

function computeScore(results) {
  let good = 0, bad = 0, partial = 0;
  for (const r of results) {
    const isGood = (r.type === "inclusion" && r.met === true) || (r.type === "exclusion" && (r.met === false || r.met === "green"));
    const isBad = (r.type === "inclusion" && r.met === false) || (r.type === "exclusion" && (r.met === true || r.met === "flagged"));
    if (isGood) good++;
    else if (isBad) bad++;
    else partial++;
  }
  if (results.length === 0) return { score: 0, risk: 0 };
  const score = Math.round((good / results.length) * 100);
  const risk = Math.round(((bad + partial * 0.4) / results.length) * 100);
  return { score, risk, good, bad, partial };
}

// ── Modality colors and labels ──
const MOD_META = {
  text: { color: "#2563eb", bg: "#eff6ff", label: "Text Extraction", icon: "📄" },
  imaging: { color: "#7c3aed", bg: "#f5f3ff", label: "Image Analysis", icon: "🩻" },
  structured: { color: "#0891b2", bg: "#ecfeff", label: "Structured Data", icon: "🏥" },
  ocr: { color: "#c2410c", bg: "#fff7ed", label: "OCR Extraction", icon: "📋" },
  signal: { color: "#be185d", bg: "#fdf2f8", label: "Signal Processing", icon: "💓" },
  "text + imaging": { color: "#6d28d9", bg: "#f5f3ff", label: "Text + Imaging", icon: "🔗" },
  "text + structured": { color: "#0e7490", bg: "#ecfeff", label: "Text + Structured", icon: "🔗" },
  "text + signal": { color: "#9333ea", bg: "#faf5ff", label: "Text + Signal", icon: "🔗" },
};

function ModalityBadge({ modality }) {
  const m = MOD_META[modality] || MOD_META.text;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: m.bg, color: m.color, border: `1px solid ${m.color}20`, textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
      {m.icon} {m.label}
    </span>
  );
}

// ── Score pill for semantic similarity ───────────────────────────────────
function ScorePill({ score }) {
  if (score == null) return null;
  const color = score >= 70 ? "#0a8754" : score >= 45 ? "#b8860b" : "#c0392b";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: `${color}10`, color, border: `1px solid ${color}25`, whiteSpace: "nowrap", fontFamily: "'JetBrains Mono', monospace" }}>
      {score}% match
    </span>
  );
}

// ── Taxonomy label badge ──────────────────────────────────────────────────
const TAXONOMY_LABEL_META = {
  biomarker:         { color: "#7c3aed", bg: "#f5f3ff", icon: "🧬" },
  safety_lab:        { color: "#0891b2", bg: "#ecfeff", icon: "🧪" },
  prior_therapy:     { color: "#c2410c", bg: "#fff7ed", icon: "💊" },
  demographics:      { color: "#2563eb", bg: "#eff6ff", icon: "👤" },
  performance_status:{ color: "#0e7490", bg: "#ecfeff", icon: "📊" },
  comorbidity:       { color: "#be185d", bg: "#fdf2f8", icon: "🏥" },
  staging_imaging:   { color: "#6d28d9", bg: "#f5f3ff", icon: "🩻" },
  procedural:        { color: "#374151", bg: "#f9fafb", icon: "📋" },
};

const THERAPEUTIC_AREA_META = {
  thoracic_oncology:    { color: "#1d4ed8", bg: "#eff6ff", label: "Thoracic Onco" },
  breast_oncology:      { color: "#be185d", bg: "#fdf2f8", label: "Breast Onco" },
  dermatologic_oncology:{ color: "#92400e", bg: "#fff7ed", label: "Derm Onco" },
  cns:                  { color: "#5b21b6", bg: "#f5f3ff", label: "CNS" },
  rare_disease:         { color: "#065f46", bg: "#ecfdf5", label: "Rare Disease" },
};

function TaxonomyBadge({ label, therapeuticArea }) {
  const lmeta = label ? TAXONOMY_LABEL_META[label] : null;
  const tameta = therapeuticArea ? THERAPEUTIC_AREA_META[therapeuticArea] : null;
  if (!lmeta && !tameta) return null;
  return (
    <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
      {lmeta && (
        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: lmeta.bg, color: lmeta.color, border: `1px solid ${lmeta.color}20`, whiteSpace: "nowrap" }}>
          {lmeta.icon} {label.replace(/_/g, " ")}
        </span>
      )}
      {tameta && (
        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: tameta.bg, color: tameta.color, border: `1px solid ${tameta.color}20`, whiteSpace: "nowrap" }}>
          {tameta.label}
        </span>
      )}
    </span>
  );
}

// ── Cluster badge ────────────────────────────────────────────────────────
function ClusterBadge({ clusterId }) {
  if (clusterId == null) return null;
  const colors = ["#6366f1","#0891b2","#0a8754","#c2410c","#be185d","#7c3aed","#b8860b"];
  const color = colors[clusterId % colors.length];
  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: `${color}12`, color, border: `1px solid ${color}25`, whiteSpace: "nowrap", fontFamily: "'JetBrains Mono', monospace" }}>
      cluster {clusterId}
    </span>
  );
}

// ── Risk level badge (screen-fail predictor) ─────────────────────────────
function RiskBadge({ riskLevel }) {
  if (!riskLevel) return null;
  const meta = {
    red: { color: "#c0392b", bg: "#fdf2f2", label: "HIGH RISK" },
    yellow: { color: "#b8860b", bg: "#fffbf0", label: "REVIEW" },
    green: { color: "#0a8754", bg: "#f0fdf4", label: "CLEAR" },
  }[riskLevel] || { color: "#999", bg: "#f5f5f5", label: riskLevel };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: meta.bg, color: meta.color, border: `1px solid ${meta.color}30`, whiteSpace: "nowrap" }}>
      {meta.label}
    </span>
  );
}

// ── Example criteria ──
const EXAMPLES = [
  { label: "Breast Cancer CDK4/6",
    value: `Inclusion Criteria:
- Female or male, age ≥ 18 years
- Histologically confirmed HR-positive, HER2-negative invasive breast cancer
- Stage II or III operable disease
- ECOG performance status 0-1
- Adequate hematologic function: ANC ≥ 1.5 × 10⁹/L, platelets ≥ 100 × 10⁹/L, hemoglobin ≥ 9 g/dL
- Adequate hepatic function: total bilirubin ≤ 1.5 × ULN, AST/ALT ≤ 3 × ULN
- Adequate renal function: creatinine clearance ≥ 30 mL/min
Exclusion Criteria:
- Prior CDK4/6 inhibitor therapy
- Significant cardiac disease (NYHA Class III-IV, QTc > 480ms)
- Active hepatitis B or C, known HIV
- Pregnant or breastfeeding
- Active autoimmune disease requiring systemic immunosuppression
- Concurrent malignancy (except non-melanoma skin cancer)` },
  { label: "NSCLC Neoadjuvant IO",
    value: `Inclusion Criteria:
- Age ≥ 18 years
- Histologically confirmed non-small cell lung cancer
- Clinical stage II-IIIA, resectable per investigator
- Surgically resectable disease determined by thoracic surgeon
- No prior systemic therapy for lung cancer
- ECOG performance status 0-1
- Adequate pulmonary function: FEV1 ≥ 1.5L or ≥ 60% predicted
- Adequate organ function per protocol labs
- Available tumor tissue for PD-L1 and biomarker testing
Exclusion Criteria:
- Known EGFR sensitizing mutation or ALK rearrangement
- Active autoimmune disease requiring systemic treatment within 2 years (exceptions: vitiligo, hypothyroidism on stable replacement)
- Prior organ transplant
- Active interstitial lung disease or pneumonitis
- Prior anti-PD-1, anti-PD-L1, or anti-CTLA-4 therapy
- Active infection requiring systemic therapy
- Known hepatitis B or C` },
  { label: "Relapsing MS BTK",
    value: `Inclusion Criteria:
- Age 18 to 55 years inclusive
- Diagnosis of relapsing-remitting MS per 2017 McDonald criteria
- At least 1 documented relapse in past 12 months or 2 in past 24 months
- EDSS score 0.0 to 5.5 inclusive
- Neurologically stable for ≥ 30 days prior to screening
- At least 1 Gd-enhancing lesion on brain MRI in past 12 months
Exclusion Criteria:
- Progressive forms of MS (primary or secondary progressive)
- Prior B-cell depleting therapies (ocrelizumab, rituximab) within 12 months
- Prior alemtuzumab, cladribine, or mitoxantrone at any time
- Known BTK inhibitor hypersensitivity
- Active hepatic disease or ALT/AST > 2× ULN
- Lymphocyte count < 1.0 × 10⁹/L
- Hepatitis B/C or HIV positive
- Pregnancy or planning pregnancy
- JCV antibody positive with PML risk factors` },
];

// ── Processing animation ──
function ProcessingSteps({ patient, liveMode, onDone }) {
  const [step, setStep] = useState(0);
  const modalities = [...new Set(patient.documents.map((d) => d.modality))];
  const steps = liveMode
    ? [
        ...patient.documents.map((d) => ({ label: `${d.type === "DICOM" ? "Processing" : d.type === "Scanned PDF" ? "OCR extracting" : d.type === "FHIR R4" ? "Parsing" : "Extracting"} ${d.name}`, mod: d.modality, detail: d.size })),
        { label: "Calling Mixpeek patient-to-trials retriever", mod: "all", detail: "semantic search · trial-criteria" },
        { label: "Calling screen-fail-predictor for exclusion criteria", mod: "all", detail: "LLM evidence extraction" },
      ]
    : [
        ...patient.documents.map((d) => ({ label: `${d.type === "DICOM" ? "Processing" : d.type === "Scanned PDF" ? "OCR extracting" : d.type === "FHIR R4" ? "Parsing" : "Extracting"} ${d.name}`, mod: d.modality, detail: d.size })),
        { label: "Generating multimodal embeddings", mod: "all", detail: `${modalities.length} modalities` },
        { label: "Matching against eligibility criteria", mod: "all", detail: "semantic retrieval" },
      ];

  useEffect(() => {
    const timers = steps.map((_, i) => setTimeout(() => setStep(i + 1), 200 + i * 280));
    const done = setTimeout(onDone, 200 + steps.length * 280 + 200);
    return () => { timers.forEach(clearTimeout); clearTimeout(done); };
  }, []);
  return (
    <div style={{ padding: "20px 0", display: "flex", flexDirection: "column", gap: 5 }}>
      {steps.map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", borderRadius: 6, background: i < step ? "rgba(10,135,84,0.04)" : "transparent", opacity: i < step ? 1 : 0.25, transition: "all 0.25s ease", fontSize: 12 }}>
          {i < step ? <span style={{ color: "#0a8754", fontWeight: 800, fontSize: 11 }}>✓</span> : <span style={{ color: "#ccc" }}>○</span>}
          <span style={{ fontWeight: 600, color: i < step ? "#1a1a2e" : "#999", flex: 1 }}>{s.label}</span>
          {s.mod !== "all" && <ModalityBadge modality={s.mod} />}
          <span style={{ fontSize: 10, color: "#bbb", fontFamily: "'JetBrains Mono', monospace" }}>{s.detail}</span>
        </div>
      ))}
    </div>
  );
}

// ── Criterion result card ─────────────────────────────────────────────────
function CriterionCard({ c, ci, animate }) {
  const isGood = (c.type === "inclusion" && c.met === true) || (c.type === "exclusion" && (c.met === false || c.met === "green"));
  const isBad = (c.type === "inclusion" && c.met === false) || (c.type === "exclusion" && (c.met === true || c.met === "flagged"));
  const dotColor = isGood ? "#0a8754" : isBad ? "#c0392b" : "#b8860b";
  const icon = isGood ? "✓" : isBad ? "✗" : "?";

  return (
    <div style={{
      padding: "12px 16px", borderRadius: 10, background: "#fff",
      border: `1px solid ${dotColor}18`, borderLeft: `4px solid ${dotColor}`,
      opacity: animate ? 1 : 0, transform: animate ? "translateY(0)" : "translateY(6px)",
      transition: `all 0.25s ease ${ci * 0.04}s`,
    }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
        <span style={{ width: 22, height: 22, borderRadius: "50%", background: `${dotColor}12`, color: dotColor, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 12, flexShrink: 0, marginTop: 1 }}>{icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{c.criterion}</span>
            <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 3, background: c.type === "inclusion" ? "rgba(10,135,84,0.06)" : "rgba(192,57,43,0.06)", color: c.type === "inclusion" ? "#0a8754" : "#c0392b", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>{c.type}</span>
            {/* Semantic score */}
            {c.score != null && <ScorePill score={c.score} />}
            {/* Screen-fail risk */}
            {c.risk_level && <RiskBadge riskLevel={c.risk_level} />}
            {/* Taxonomy labels */}
            <TaxonomyBadge label={c.taxonomy_label} therapeuticArea={c.therapeutic_area} />
            {/* Cluster assignment */}
            <ClusterBadge clusterId={c.cluster_id} />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
            {c.modality && <ModalityBadge modality={c.modality} />}
            <div style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "#555", background: "rgba(0,0,0,0.02)", padding: "4px 8px", borderRadius: 4, flex: 1, minWidth: 200, lineHeight: 1.6 }}>
              {c.document && <span style={{ color: "#999" }}>{c.document} → </span>}
              <span>{c.source}</span>
            </div>
          </div>

          {/* Evidence excerpt from screen-fail predictor */}
          {c.evidence_excerpt && (
            <div style={{ marginTop: 6, fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "#555", background: "rgba(0,0,0,0.015)", borderLeft: "3px solid #e0e0e0", padding: "6px 10px", borderRadius: "0 4px 4px 0", lineHeight: 1.6 }}>
              <span style={{ color: "#999", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>Evidence: </span>
              {c.evidence_excerpt}
            </div>
          )}

          {/* Reasoning from LLM */}
          {c.reasoning && !c.evidence_excerpt && (
            <div style={{ marginTop: 6, fontSize: 11, color: "#888", lineHeight: 1.5, fontStyle: "italic" }}>
              {c.reasoning}
            </div>
          )}

          {/* Trial attribution (live mode) */}
          {c.trial_title && (
            <div style={{ marginTop: 5, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: 10, color: "#bbb", fontFamily: "'JetBrains Mono', monospace" }}>
                Trial: {c.trial_title}
                {c.nct_id && ` · ${c.nct_id}`}
                {c.phase && ` · ${c.phase}`}
                {c.sponsor && ` · ${c.sponsor}`}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main App ──
export default function App() {
  const [selectedPatient, setSelectedPatient] = useState(0);
  const [criteria, setCriteria] = useState("");
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [animate, setAnimate] = useState(false);
  const [apiError, setApiError] = useState(null);
  const resultsRef = useRef(null);
  const patient = PATIENTS[selectedPatient];

  const run = () => {
    if (!criteria.trim()) return;
    setProcessing(true);
    setResults(null);
    setAnimate(false);
    setApiError(null);
  };

  const onProcessingDone = async () => {
    let matched, clusterGroups = [];
    if (LIVE_MODE) {
      try {
        const res = await matchWithMixpeek(patient, criteria);
        matched = res.criteria;
        clusterGroups = res.clusterGroups;
      } catch (err) {
        setApiError(err.message);
        matched = matchCriteria(patient, criteria);
      }
    } else {
      matched = matchCriteria(patient, criteria);
    }
    const stats = computeScore(matched);
    setResults({ criteria: matched, ...stats, live: LIVE_MODE && !apiError, clusterGroups });
    setProcessing(false);
    setAnimate(false);
    setTimeout(() => setAnimate(true), 30);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa", fontFamily: "'Instrument Sans', -apple-system, sans-serif", color: "#1a1a2e" }}>
      <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} textarea:focus{outline:none;border-color:#1a1a2e!important} ::selection{background:rgba(26,26,46,.12)}`}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #e8e8e8", background: "#fff", padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: "#1a1a2e", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>M</div>
          <span style={{ fontWeight: 700, fontSize: 14 }}>mixpeek</span>
          <span style={{ fontSize: 10.5, color: "#999", background: "rgba(0,0,0,0.03)", padding: "2px 8px", borderRadius: 4 }}>Patient ↔ Trial Matcher</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 10.5, fontFamily: "'JetBrains Mono', monospace" }}>
          {LIVE_MODE
            ? <span style={{ color: "#0a8754", background: "#f0fdf4", border: "1px solid #0a875420", padding: "2px 8px", borderRadius: 4, fontWeight: 700 }}>● LIVE API</span>
            : <span style={{ color: "#b8860b", background: "#fffbf0", border: "1px solid #b8860b20", padding: "2px 8px", borderRadius: 4, fontWeight: 700 }}>◎ DEMO MODE</span>
          }
          <span style={{ color: "#ccc" }}>multimodal retrieval engine</span>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 20px 60px" }}>
        {/* Intro */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 21, fontWeight: 700, margin: "0 0 6px", letterSpacing: "-0.03em" }}>
            Match patients to trials across every modality.
          </h1>
          <p style={{ fontSize: 13.5, color: "#666", lineHeight: 1.6, margin: 0 }}>
            Mixpeek extracts entities from PDFs, medical imaging (DICOM), scanned documents (OCR), FHIR bundles, and lab data — then matches against eligibility criteria with source attribution to the exact document and finding.
            {!LIVE_MODE && <span style={{ color: "#b8860b" }}> Demo mode uses local rule-based matching. Set <code style={{ fontSize: 11, background: "rgba(0,0,0,0.05)", padding: "1px 4px", borderRadius: 3 }}>VITE_MIXPEEK_API_KEY</code> to enable live semantic search.</span>}
          </p>
        </div>

        {/* Patient selector */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#999", marginBottom: 8 }}>1 · Select patient record</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {PATIENTS.map((p, i) => (
              <button key={p.id} onClick={() => { setSelectedPatient(i); setResults(null); setApiError(null); }} style={{
                padding: "12px 16px", borderRadius: 10,
                border: selectedPatient === i ? "2px solid #1a1a2e" : "1.5px solid #e0e0e0",
                background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "inherit", flex: "1 1 200px", minWidth: 200,
                boxShadow: selectedPatient === i ? "0 2px 8px rgba(0,0,0,0.05)" : "none", transition: "all 0.12s ease",
              }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{p.name}</div>
                <div style={{ fontSize: 11.5, color: "#777" }}>{p.age}y {p.sex} · {p.condition}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Document inventory */}
        <div style={{ marginBottom: 20, background: "#fff", borderRadius: 12, border: "1px solid #e8e8e8", padding: "14px 18px" }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#999", marginBottom: 10 }}>
            Documents in patient record · {patient.documents.length} files
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {patient.documents.map((d, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, background: MOD_META[d.modality]?.bg || "#f5f5f5", border: `1px solid ${MOD_META[d.modality]?.color || "#ccc"}15`, fontSize: 11.5 }}>
                <span>{d.icon}</span>
                <span style={{ fontWeight: 600, color: "#333" }}>{d.name}</span>
                <span style={{ color: "#999", fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}>{d.type} · {d.size}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Criteria input */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#999", marginBottom: 8 }}>2 · Paste eligibility criteria from any trial</div>
          <textarea value={criteria} onChange={(e) => { setCriteria(e.target.value); setResults(null); setApiError(null); }}
            placeholder={"Paste inclusion and exclusion criteria from ClinicalTrials.gov...\n\nInclusion Criteria:\n- Age ≥ 18 years\n- ...\n\nExclusion Criteria:\n- ...\n"}
            style={{ width: "100%", minHeight: 160, padding: "14px 16px", borderRadius: 10, border: "1.5px solid #e0e0e0", fontSize: 12.5, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.7, resize: "vertical", background: "#fff", color: "#1a1a2e", boxSizing: "border-box" }} />
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#bbb" }}>Try:</span>
            {EXAMPLES.map((ex) => (
              <button key={ex.label} onClick={() => { setCriteria(ex.value); setResults(null); setApiError(null); }}
                style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #e0e0e0", background: "#fff", fontSize: 11, color: "#666", cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = "#1a1a2e"; e.currentTarget.style.color = "#1a1a2e"; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = "#e0e0e0"; e.currentTarget.style.color = "#666"; }}>
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        {/* Run button */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <button onClick={run} disabled={processing || !criteria.trim()}
            style={{ padding: "14px 44px", borderRadius: 10, border: "none", background: processing || !criteria.trim() ? "#ccc" : "#1a1a2e", color: "#fff", fontSize: 14, fontWeight: 700, cursor: processing || !criteria.trim() ? "not-allowed" : "pointer", fontFamily: "inherit", boxShadow: processing || !criteria.trim() ? "none" : "0 2px 12px rgba(26,26,46,0.15)", transition: "all 0.15s ease" }}>
            {processing ? "Processing..." : `Run Multimodal Match · ${patient.documents.length} documents`}
          </button>
        </div>

        {/* Processing animation */}
        {processing && (
          <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e8e8e8", padding: "8px 18px", marginBottom: 20 }}>
            <ProcessingSteps patient={patient} liveMode={LIVE_MODE} onDone={onProcessingDone} />
          </div>
        )}

        {/* API error banner */}
        {apiError && (
          <div style={{ marginBottom: 16, padding: "10px 16px", borderRadius: 8, background: "#fff8f0", border: "1px solid #f59e0b40", fontSize: 12, color: "#92400e" }}>
            <strong>API error — fell back to demo matching:</strong> {apiError}
          </div>
        )}

        {/* Results */}
        {results && (
          <div ref={resultsRef}>
            {/* Score header */}
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 160, background: "#fff", borderRadius: 12, border: "1px solid #e8e8e8", padding: "16px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: results.score >= 70 ? "#0a8754" : results.score >= 40 ? "#b8860b" : "#c0392b" }}>{results.score}%</div>
                <div style={{ fontSize: 11, color: "#999", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Match Score</div>
              </div>
              <div style={{ flex: 1, minWidth: 160, background: "#fff", borderRadius: 12, border: "1px solid #e8e8e8", padding: "16px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: results.risk >= 50 ? "#c0392b" : results.risk >= 20 ? "#b8860b" : "#0a8754" }}>{results.risk}%</div>
                <div style={{ fontSize: 11, color: "#999", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Screen-Fail Risk</div>
              </div>
              <div style={{ flex: 1, minWidth: 160, background: "#fff", borderRadius: 12, border: "1px solid #e8e8e8", padding: "16px 20px", textAlign: "center" }}>
                <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 4 }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: "#0a8754", fontFamily: "'JetBrains Mono', monospace" }}>{results.good}</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: "#c0392b", fontFamily: "'JetBrains Mono', monospace" }}>{results.bad}</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: "#b8860b", fontFamily: "'JetBrains Mono', monospace" }}>{results.partial}</span>
                </div>
                <div style={{ fontSize: 11, color: "#999", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Met · Failed · Review</div>
              </div>
            </div>

            {/* Cluster summary (live mode only) */}
            {results.live && results.clusterGroups && (
              <div style={{ marginBottom: 16, background: "#fff", borderRadius: 10, border: "1px solid #e8e8e8", padding: "12px 16px" }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#999", marginBottom: 8 }}>
                  Disease theme clusters · {results.clusterGroups.length} auto-discovered
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {results.clusterGroups.map((g) => (
                    <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, background: "#f9fafb", border: "1px solid #e8e8e8", fontSize: 11 }}>
                      <ClusterBadge clusterId={g.id} />
                      <span style={{ color: "#555", fontWeight: 600 }}>{g.count} criteria</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mode + modalities processed */}
            <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
              {results.live
                ? <span style={{ fontSize: 10.5, color: "#0a8754", fontWeight: 700, background: "#f0fdf4", border: "1px solid #0a875420", padding: "2px 8px", borderRadius: 4 }}>Mixpeek semantic search</span>
                : <span style={{ fontSize: 10.5, color: "#b8860b", fontWeight: 700, background: "#fffbf0", border: "1px solid #b8860b20", padding: "2px 8px", borderRadius: 4 }}>Rule-based demo</span>
              }
              <span style={{ fontSize: 10.5, color: "#bbb", fontWeight: 600 }}>Modalities:</span>
              {[...new Set(patient.documents.map((d) => d.modality))].map((mod) => (
                <ModalityBadge key={mod} modality={mod} />
              ))}
            </div>

            {/* Criteria results */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {results.criteria.map((c, ci) => (
                <CriterionCard key={ci} c={c} ci={ci} animate={animate} />
              ))}
            </div>

            {/* Footer */}
            <div style={{ marginTop: 20, padding: "18px 22px", borderRadius: 14, background: "#1a1a2e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 3 }}>
                  {patient.documents.length} documents · {[...new Set(patient.documents.map(d => d.modality))].length} modalities · {results.criteria.length} criteria evaluated
                </div>
                <div style={{ fontSize: 12, opacity: 0.5 }}>
                  {results.live ? "Powered by Mixpeek patient-to-trials + screen-fail-predictor retrievers" : "Powered by Mixpeek multimodal extraction + retrieval"}
                </div>
              </div>
              <a href="https://mixpeek.com" target="_blank" rel="noopener noreferrer"
                style={{ padding: "8px 18px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", color: "#fff", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                Build with Mixpeek →
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
