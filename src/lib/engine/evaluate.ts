/**
 * The rule engine. Pure: (pack, profile, extractions, today, slotFilter) -> Report.
 * The model reads, the code decides: verdicts come only from here.
 */
import type { Extraction, Pack, Profile, Report, RuleMessages, RuleResult, Verdict } from "../contracts";
import { evalCondition } from "../condition";
import { runCheck } from "./checks";

export function requiredSlots(pack: Pack, profile: Partial<Profile>, slotFilter?: string[]) {
  return pack.slots.filter((s) => evalCondition(s.requiredIf, profile) && (!slotFilter || slotFilter.includes(s.id)));
}

export function evaluate(
  pack: Pack,
  profile: Partial<Profile>,
  extractions: Record<string, Extraction | undefined>,
  today: string,
  messages: RuleMessages,
  slotFilter?: string[],
): Report {
  const slots = requiredSlots(pack, profile, slotFilter);
  const slotIds = new Set(slots.map((s) => s.id));
  const results: RuleResult[] = [];
  const msg = (key: string) => messages[key] ?? { pass: "", fail: key, fix: "" };

  for (const slot of slots) {
    if (!extractions[slot.id]) {
      const m = msg("_missing");
      const first = pack.rules.find((r) => r.slot === slot.id);
      results.push({
        ruleId: `missing:${slot.id}`,
        label: `${slot.label} is missing`,
        slot: slot.id,
        verdict: "RED",
        message: m.fail,
        howToFix: m.fix,
        evidence: [],
        sourceUrl: first?.sourceUrl ?? pack.rules[0].sourceUrl,
        sourceLabel: first?.sourceLabel,
        checkedOn: first?.checkedOn ?? pack.rules[0].checkedOn,
        ruleVersion: pack.version,
        jurisdiction: pack.jurisdiction,
        appliesTo: pack.appliesTo,
      });
    }
  }

  for (const rule of pack.rules) {
    if (!slotIds.has(rule.slot)) continue;
    const ex = extractions[rule.slot];
    const base = {
      ruleId: rule.id,
      label: rule.label,
      slot: rule.slot,
      sourceUrl: rule.sourceUrl,
      sourceLabel: rule.sourceLabel,
      checkedOn: rule.checkedOn,
      quote: rule.quote,
      toReverify: rule.toReverify,
      ruleVersion: rule.version,
      jurisdiction: rule.jurisdiction,
      appliesTo: rule.appliesTo,
    };
    const m = msg(rule.messageKey);

    if (rule.check === "manualReview") {
      results.push({ ...base, verdict: "AMBER", message: m.fail, howToFix: m.fix, evidence: [] });
      continue;
    }
    if (!ex) continue; // already reported as missing

    const compare = rule.compareSlot ? extractions[rule.compareSlot] : undefined;
    const { outcome, evidence } = runCheck(rule, ex, compare, today);
    let verdict: Verdict;
    let message: string;
    let howToFix: string | undefined;
    switch (outcome) {
      case "pass":
        verdict = "GREEN";
        message = m.pass;
        break;
      case "close": {
        verdict = "AMBER";
        const c = msg("_close");
        message = c.fail;
        howToFix = c.fix;
        break;
      }
      case "unreadable": {
        verdict = "GREY";
        const g = msg("_grey");
        message = g.fail;
        howToFix = g.fix;
        break;
      }
      case "review":
        verdict = "AMBER";
        message = m.fail;
        howToFix = m.fix;
        break;
      default:
        verdict = rule.severity === "warn" ? "AMBER" : "RED";
        message = m.fail;
        howToFix = m.fix;
    }
    results.push({ ...base, verdict, message, howToFix, evidence });
  }

  const counts = { GREEN: 0, AMBER: 0, RED: 0, GREY: 0 };
  for (const r of results) counts[r.verdict]++;
  return {
    packId: pack.id,
    createdOn: today,
    results,
    counts,
    noBlockingIssues: counts.RED === 0 && counts.GREY === 0,
    reviewCount: counts.AMBER,
    notChecked: pack.notChecked,
    packVersion: pack.version,
    jurisdiction: pack.jurisdiction,
    authority: pack.authority,
  };
}
