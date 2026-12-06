/** Loads and validates every content JSON file once. Pure data, no side effects. */
import factsJson from "@content/facts.json";
import glossaryJson from "@content/glossary.json";
import pack_bd from "@content/equivalents/bd.json";
import pack_bf from "@content/equivalents/bf.json";
import pack_bj from "@content/equivalents/bj.json";
import pack_br from "@content/equivalents/br.json";
import pack_cd from "@content/equivalents/cd.json";
import pack_cg from "@content/equivalents/cg.json";
import pack_ci from "@content/equivalents/ci.json";
import pack_cm from "@content/equivalents/cm.json";
import pack_cn from "@content/equivalents/cn.json";
import pack_co from "@content/equivalents/co.json";
import pack_dz from "@content/equivalents/dz.json";
import pack_eg from "@content/equivalents/eg.json";
import pack_ga from "@content/equivalents/ga.json";
import pack_gb from "@content/equivalents/gb.json";
import pack_ghana from "@content/equivalents/ghana.json";
import pack_gn from "@content/equivalents/gn.json";
import pack_ht from "@content/equivalents/ht.json";
import pack_id from "@content/equivalents/id.json";
import pack_in from "@content/equivalents/in.json";
import pack_ke from "@content/equivalents/ke.json";
import pack_kr from "@content/equivalents/kr.json";
import pack_lb from "@content/equivalents/lb.json";
import pack_ma from "@content/equivalents/ma.json";
import pack_mg from "@content/equivalents/mg.json";
import pack_ml from "@content/equivalents/ml.json";
import pack_mx from "@content/equivalents/mx.json";
import pack_ne from "@content/equivalents/ne.json";
import pack_ng from "@content/equivalents/ng.json";
import pack_ph from "@content/equivalents/ph.json";
import pack_pk from "@content/equivalents/pk.json";
import pack_sn from "@content/equivalents/sn.json";
import pack_td from "@content/equivalents/td.json";
import pack_tg from "@content/equivalents/tg.json";
import pack_tn from "@content/equivalents/tn.json";
import pack_tr from "@content/equivalents/tr.json";
import pack_ua from "@content/equivalents/ua.json";
import pack_us from "@content/equivalents/us.json";
import pack_vn from "@content/equivalents/vn.json";
import studentArrival from "@content/journeys/student-arrival.json";
import studentToWork from "@content/journeys/student-to-work.json";
import shortToLong from "@content/journeys/short-to-long.json";
import refugee from "@content/journeys/refugee-first-steps.json";
import worker from "@content/journeys/worker.json";
import family from "@content/journeys/family.json";
import founder from "@content/journeys/founder.json";
import renewalPack from "@content/packs/student_permit_renewal_lille.json";
import vlstsPack from "@content/packs/vlsts_validation.json";
import messagesEn from "@content/messages/en.json";
import playbooksJson from "@content/playbooks.json";
import {
  CountryPack,
  FactsFile,
  GlossaryFile,
  Journey,
  Pack,
  PlaybooksFile,
  RuleMessages,
  type JourneyId,
} from "./contracts";

export const facts = FactsFile.parse(factsJson);
export const glossary = GlossaryFile.parse(glossaryJson);
/** One file per country in content/equivalents. Every entry is draft until a reviewer from that country checks it. */
export const countryPacks: Record<string, CountryPack> = Object.fromEntries(
  [
    pack_bd,
    pack_bf,
    pack_bj,
    pack_br,
    pack_cd,
    pack_cg,
    pack_ci,
    pack_cm,
    pack_cn,
    pack_co,
    pack_dz,
    pack_eg,
    pack_ga,
    pack_gb,
    pack_ghana,
    pack_gn,
    pack_ht,
    pack_id,
    pack_in,
    pack_ke,
    pack_kr,
    pack_lb,
    pack_ma,
    pack_mg,
    pack_ml,
    pack_mx,
    pack_ne,
    pack_ng,
    pack_ph,
    pack_pk,
    pack_sn,
    pack_td,
    pack_tg,
    pack_tn,
    pack_tr,
    pack_ua,
    pack_us,
    pack_vn,
  ].map((j) => {
    const pack = CountryPack.parse(j);
    return [pack.country, pack];
  }),
);
export const journeys: Record<JourneyId, Journey> = Object.fromEntries(
  [studentArrival, studentToWork, shortToLong, refugee, worker, family, founder].map((j) => {
    const parsed = Journey.parse(j);
    return [parsed.id, parsed];
  }),
) as Record<JourneyId, Journey>;
export const packs: Record<string, Pack> = Object.fromEntries(
  [renewalPack, vlstsPack].map((p) => {
    const parsed = Pack.parse(p);
    return [parsed.id, parsed];
  }),
);
export const ruleMessages = RuleMessages.parse(messagesEn);

export function allSteps() {
  return Object.values(journeys).flatMap((j) => j.steps);
}
export function findStep(id: string) {
  return allSteps().find((s) => s.id === id);
}

export const playbooks = PlaybooksFile.parse(playbooksJson).playbooks;
