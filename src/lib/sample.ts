/** Ama Example: fictional demo persona (Seed section E). */
import type { Profile, StepStatus } from "./contracts";

export const AMA_PROFILE: Profile = {
  journey: "student-arrival",
  nationality: "GH",
  euEeaCh: false,
  arrival: "arrived",
  arrivalDate: "2026-03-10",
  permitNow: "vlsts_student",
  permitExpiry: "2027-03-10",
  region: "lille",
  uiMode: "standard",
  largeText: false,
  readAloud: false,
  language: "en",
  explainLanguage: "en",
  housing: "hosted",
  isMeansTestedScholar: false,
  resources: "sponsor",
  filedRenewalOn: "2026-11-20",
};

export const AMA_STATUSES: Record<string, StepStatus> = {
  "s01-papers": "done",
  "s02-cvec": "done",
  "s03-birth": "done",
  "s04-enrol": "done",
  "s05-phone": "done",
  "s06-vlsts": "done",
  "s07-bank": "done",
  "s08-ameli": "done",
  "s09-transport": "done",
  "s10-housing-aid": "done",
  "s16-work-rules": "done",
  "s15-renew": "in_progress",
};
