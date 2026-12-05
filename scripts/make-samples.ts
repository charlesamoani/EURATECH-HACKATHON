/**
 * Owner: P2 content and samples.
 * Generates FICTIONAL sample documents (SVG, diagonal SAMPLE watermark, no real
 * logos, stamps or signatures) into public/samples, and writes the cached
 * extractions into content/cache/demo.json keyed by the SHA-256 of each file.
 * Run: npx tsx scripts/make-samples.ts
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "samples");
mkdirSync(outDir, { recursive: true });

type Line = [label: string, value: string] | string;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function doc(title: string, subtitle: string, lines: Line[], opts: { tint?: string; blur?: number[]; footer?: string; signature?: boolean } = {}) {
  const tint = opts.tint ?? "#2B2FCC";
  const rows = lines
    .map((l, i) => {
      const y = 190 + i * 38;
      const blurred = opts.blur?.includes(i) ? ' filter="url(#blur)"' : "";
      if (typeof l === "string") return `<text x="60" y="${y}" font-size="17" fill="#2A2D45"${blurred}>${esc(l)}</text>`;
      return `<text x="60" y="${y}" font-size="14" fill="#5B607A">${esc(l[0])}</text><text x="300" y="${y}" font-size="18" font-weight="700" fill="#0E1033"${blurred}>${esc(l[1])}</text>`;
    })
    .join("\n");
  const sig = opts.signature
    ? `<path d="M380 ${170 + lines.length * 38 + 40} c 20 -30, 40 30, 60 0 s 40 -20, 60 10 s 30 -25, 50 -5" stroke="#0E1033" stroke-width="2.5" fill="none"/><text x="380" y="${170 + lines.length * 38 + 70}" font-size="12" fill="#5B607A">Signature (sample)</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000" font-family="Arial, Helvetica, sans-serif">
<defs><filter id="blur"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
<rect width="800" height="1000" fill="#FFFFFF"/>
<rect x="24" y="24" width="752" height="952" fill="none" stroke="${tint}" stroke-width="2" rx="8"/>
<rect x="24" y="24" width="752" height="96" fill="${tint}" rx="8"/>
<text x="60" y="72" font-size="26" font-weight="700" fill="#FFFFFF">${esc(title)}</text>
<text x="60" y="102" font-size="14" fill="#FFFFFF" opacity="0.85">${esc(subtitle)}</text>
${rows}
${sig}
<text x="60" y="940" font-size="12" fill="#5B607A">${esc(opts.footer ?? "Fictional sample document for the Cachet demo. Not a real document.")}</text>
<g transform="rotate(-32 400 500)" opacity="0.13"><text x="400" y="540" text-anchor="middle" font-size="190" font-weight="900" fill="#B42318">SAMPLE</text></g>
</svg>
`;
}

type Sample = {
  fileName: string;
  svg: string;
  docType: string;
  slot: string;
  packId: string;
  sets: ("first" | "fixed")[];
  fields?: Record<string, [string | null, number]>;
  unreadable?: string[];
  letter?: unknown;
};

const RENEW = "student_permit_renewal_lille";
const VLS = "vlsts_validation";

const samples: Sample[] = [
  {
    fileName: "ama-passport.svg",
    svg: doc("PASSPORT (SAMPLE)", "Republic of Exampleland - fictional", [["Surname", "EXAMPLE"], ["Given names", "AMA"], ["Nationality", "GHANAIAN (sample)"], ["Date of birth", "2001-04-12"], ["Passport no.", "X0000001"], ["Date of expiry", "2030-04-01"]], { tint: "#0E1033" }),
    docType: "passport", slot: "passport", packId: RENEW, sets: ["first", "fixed"],
    fields: { holder_name: ["AMA EXAMPLE", 0.97], passport_number: ["X0000001", 0.95], nationality: ["GHA", 0.9], birth_date: ["2001-04-12", 0.95], expiry_date: ["2030-04-01", 0.96] },
  },
  {
    fileName: "ama-permit.svg",
    svg: doc("RESIDENCE DOCUMENT (SAMPLE)", "Student - fictional layout", [["Name", "AMA EXAMPLE"], ["Document no.", "SAMPLE-0042"], ["Category", "Student"], ["Valid until", "2027-03-10"]], { tint: "#2B2FCC" }),
    docType: "residence_permit", slot: "permit", packId: RENEW, sets: ["first", "fixed"],
    fields: { holder_name: ["AMA EXAMPLE", 0.96], permit_number: ["SAMPLE-0042", 0.93], expiry_date: ["2027-03-10", 0.95] },
  },
  {
    fileName: "ama-enrolment-2025.svg",
    svg: doc("CERTIFICATE OF ENROLMENT", "Université Fictive de Lille - sample", ["This certifies that", ["Student", "Ama Example"], ["Programme", "Master, Data for Good"], ["Academic year", "2025-2026"], ["Issued on", "2025-09-15"]], { tint: "#1B7A4B" }),
    docType: "enrolment_certificate", slot: "enrolment", packId: RENEW, sets: ["first"],
    fields: { student_name: ["Ama Example", 0.95], institution: ["Université Fictive de Lille", 0.9], academic_year: ["2025-2026", 0.94], issue_date: ["2025-09-15", 0.9] },
  },
  {
    fileName: "ama-enrolment-2026.svg",
    svg: doc("CERTIFICATE OF ENROLMENT", "Université Fictive de Lille - sample", ["This certifies that", ["Student", "Ama Example"], ["Programme", "Master, Data for Good"], ["Academic year", "2026-2027"], ["Issued on", "2026-09-14"]], { tint: "#1B7A4B" }),
    docType: "enrolment_certificate", slot: "enrolment", packId: RENEW, sets: ["fixed"],
    fields: { student_name: ["Ama Example", 0.95], institution: ["Université Fictive de Lille", 0.9], academic_year: ["2026-2027", 0.95], issue_date: ["2026-09-14", 0.92] },
  },
  {
    fileName: "ama-address-blurry.svg",
    svg: doc("ELECTRICITY BILL (SAMPLE)", "Fictional energy supplier", [["Account holder", "Kofi Mensah-Example"], ["Address", "12 rue Exemple, 59000 Lille"], ["Bill date", "2026-1?-0?"], ["Amount", "sample"]], { tint: "#8A5300", blur: [2] }),
    docType: "proof_of_address", slot: "address", packId: RENEW, sets: ["first"],
    fields: { holder_name: ["Kofi Mensah-Example", 0.92], address: ["12 rue Exemple, 59000 Lille", 0.9], issue_date: ["2026-11-0?", 0.4] },
  },
  {
    fileName: "ama-address-nov.svg",
    svg: doc("ELECTRICITY BILL (SAMPLE)", "Fictional energy supplier", [["Account holder", "Kofi Mensah-Example"], ["Address", "12 rue Exemple, 59000 Lille"], ["Bill date", "2026-11-02"], ["Amount", "sample"]], { tint: "#8A5300" }),
    docType: "proof_of_address", slot: "address", packId: RENEW, sets: ["fixed"],
    fields: { holder_name: ["Kofi Mensah-Example", 0.93], address: ["12 rue Exemple, 59000 Lille", 0.92], issue_date: ["2026-11-02", 0.95] },
  },
  {
    fileName: "ama-host-unsigned.svg",
    svg: doc("ATTESTATION D'HÉBERGEMENT", "Host attestation - sample", ["I, the undersigned,", ["Host", "Kwame Example"], ["Hosts", "Ama Example"], ["At", "12 rue Exemple, 59000 Lille"], ["Date", "2026-11-18"], "Signature: ____________"], { tint: "#5B607A" }),
    docType: "host_attestation", slot: "host", packId: RENEW, sets: ["first"],
    fields: { host_name: ["Kwame Example", 0.94], guest_name: ["Ama Example", 0.94], address: ["12 rue Exemple, 59000 Lille", 0.9], issue_date: ["2026-11-18", 0.93], signature_present: ["no", 0.9] },
  },
  {
    fileName: "ama-host-signed.svg",
    svg: doc("ATTESTATION D'HÉBERGEMENT", "Host attestation - sample", ["I, the undersigned,", ["Host", "Kofi Mensah-Example"], ["Hosts", "Ama Example"], ["At", "12 rue Exemple, 59000 Lille"], ["Date", "2026-11-25"]], { tint: "#5B607A", signature: true }),
    docType: "host_attestation", slot: "host", packId: RENEW, sets: ["fixed"],
    fields: { host_name: ["Kofi Mensah-Example", 0.94], guest_name: ["Ama Example", 0.94], address: ["12 rue Exemple, 59000 Lille", 0.9], issue_date: ["2026-11-25", 0.93], signature_present: ["yes", 0.88] },
  },
  {
    fileName: "ama-resources.svg",
    svg: doc("ATTESTATION BANCAIRE (SAMPLE)", "Banque Fictive - sample", [["Account holder", "Ama Example"], ["Currency", "EUR"], ["Statement", "monthly transfers (sample)"], ["Language", "fr"]], { tint: "#2A2D45" }),
    docType: "bank_certificate", slot: "resources", packId: RENEW, sets: ["first", "fixed"],
    fields: { holder_name: ["Ama Example", 0.93], currency: ["EUR", 0.96], language: ["fr", 0.9] },
  },
  {
    fileName: "ama-republic.svg",
    svg: doc("CONTRAT D'ENGAGEMENT (SAMPLE)", "Commitment to the Republic's principles - sample", [["Name", "Ama Example"], ["Date", "2026-11-19"]], { tint: "#0E1033", signature: true }),
    docType: "republic_commitment", slot: "republic", packId: RENEW, sets: ["first", "fixed"],
    fields: { holder_name: ["Ama Example", 0.94], signature_present: ["yes", 0.9], sign_date: ["2026-11-19", 0.92] },
  },
  {
    fileName: "ama-visa.svg",
    svg: doc("VISA D (SAMPLE)", "Long-stay visa - fictional layout", [["Name", "AMA EXAMPLE"], ["Visa no.", "SAMPLE-V-7781"], ["Type", "D - student (sample)"], ["Valid from", "2026-03-01"], ["Valid until", "2027-02-28"], ["Entry stamp", "2026-03-10"]], { tint: "#2B2FCC" }),
    docType: "vlsts_visa", slot: "visa", packId: VLS, sets: ["first", "fixed"],
    fields: { holder_name: ["AMA EXAMPLE", 0.95], visa_number: ["SAMPLE-V-7781", 0.92], validity_start: ["2026-03-01", 0.95], validity_end: ["2027-02-28", 0.95], entry_date: ["2026-03-10", 0.88] },
  },
];

const letters: { fileName: string; svg: string; analysis: unknown }[] = [
  {
    fileName: "letter-prefecture-sample.svg",
    svg: doc("PRÉFECTURE (SAMPLE LETTER)", "Fictional letter for the Cachet demo", [
      "Madame Ama Example,",
      "Après examen de votre demande, je vous informe",
      "d'une décision de refus de séjour.",
      "Vous disposez d'un délai de recours de 30 jours",
      "devant le tribunal administratif de Lille.",
      ["Date", "2026-12-01"],
    ], { tint: "#0E1033" }),
    analysis: {
      sender: "Préfecture du Nord (sample)",
      letterType: "Decision on a residence application",
      summary: "The prefecture says it refused your residence request. The letter says you can challenge the decision in court within a time limit.",
      actions: ["Contact a person who gives free legal help today", "Keep the letter and its envelope"],
      requestedDocuments: [],
      dates: [{ label: "Time limit to challenge, as printed", date: "2026-12-31", sourceSentence: "Vous disposez d'un délai de recours de 30 jours devant le tribunal administratif de Lille." }],
      containsLegalDecision: true,
      extractedText: "Madame Ama Example, Après examen de votre demande, je vous informe d'une décision de refus de séjour. Vous disposez d'un délai de recours de 30 jours devant le tribunal administratif de Lille. Date 2026-12-01",
    },
  },
  {
    fileName: "letter-ofii-sample.svg",
    svg: doc("OFII (SAMPLE LETTER)", "Fictional letter for the Cachet demo", [
      "Madame Ama Example,",
      "Vous êtes invitée à un rendez-vous d'accueil",
      "le 2027-01-14 à 9h30, 2 rue Exemple, Lille.",
      "Merci d'apporter votre passeport et une photo.",
      ["Date", "2026-12-02"],
    ], { tint: "#2B2FCC" }),
    analysis: {
      sender: "OFII Lille (sample)",
      letterType: "Appointment letter",
      summary: "OFII invites you to a welcome appointment. Bring your passport and a photo.",
      actions: ["Go to the appointment on the date printed", "Bring your passport and an ID photo"],
      requestedDocuments: [{ label: "Passport", docType: "passport" }, { label: "ID photo", docType: "other" }],
      dates: [{ label: "Appointment", date: "2027-01-14", sourceSentence: "Vous êtes invitée à un rendez-vous d'accueil le 2027-01-14 à 9h30." }],
      containsLegalDecision: false,
      extractedText: "Madame Ama Example, Vous êtes invitée à un rendez-vous d'accueil le 2027-01-14 à 9h30, 2 rue Exemple, Lille. Merci d'apporter votre passeport et une photo.",
    },
  },
];

const manifest: unknown[] = [];
const sha = (s: string) => createHash("sha256").update(Buffer.from(s, "utf8")).digest("hex");

for (const s of samples) {
  writeFileSync(path.join(outDir, s.fileName), s.svg);
  const hash = sha(s.svg);
  for (const set of s.sets) {
    manifest.push({
      fileName: s.fileName,
      hash,
      docType: s.docType,
      set,
      slot: s.slot,
      packId: s.packId,
      extraction: {
        docType: s.docType,
        fields: Object.fromEntries(Object.entries(s.fields ?? {}).map(([k, [value, confidence]]) => [k, { value, confidence }])),
        unreadableFields: s.unreadable ?? [],
        fileName: s.fileName,
        hash,
        corrected: [],
      },
    });
  }
  // The renewal passport is also the VLS-TS pack passport.
  if (s.slot === "passport") {
    const last = manifest[manifest.length - 1] as object;
    manifest.push({ ...last, set: "first", packId: VLS }, { ...last, set: "fixed", packId: VLS });
  }
}
for (const l of letters) {
  writeFileSync(path.join(outDir, l.fileName), l.svg);
  manifest.push({ fileName: l.fileName, hash: sha(l.svg), docType: "other", set: "letter", slot: "letter", packId: "letter", letter: l.analysis });
}

writeFileSync(path.join(root, "content", "cache", "demo.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Wrote ${samples.length + letters.length} sample files and ${manifest.length} manifest entries.`);
