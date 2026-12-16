import { STAGES, type Stage } from "./stages";

// Compares a learner's epoch-by-epoch staging with the consensus answer key.
// Pure and unit-tested. Runs on the server when a comparison is saved.

export type AnswerKey = {
  /** One label per 30 s epoch from recording start; null = excluded (e.g. outside lights off). */
  labels: (Stage | null)[];
  /** Epoch indexes where the expert scorers disagreed. */
  ambiguous: number[];
};

export type Discordance = { epoch: number; learner: Stage | null; key: Stage; ambiguous: boolean };

export type Comparison = {
  epochsCompared: number;
  agreed: number;
  agreementPercent: number;
  kappa: number | null;
  /** confusion[keyStage][learnerStage] = count; learner "U" = left unscored. */
  confusion: Record<Stage, Record<Stage | "U", number>>;
  discordant: Discordance[];
  /** Agreement leaving out epochs the experts themselves disagreed on. */
  agreementExcludingAmbiguousPercent: number;
};

export function compareStaging(learner: (Stage | null)[], key: AnswerKey): Comparison {
  const ambiguous = new Set(key.ambiguous);
  const confusion = Object.fromEntries(
    STAGES.map((k) => [k, Object.fromEntries([...STAGES, "U"].map((l) => [l, 0]))]),
  ) as Comparison["confusion"];

  let compared = 0;
  let agreed = 0;
  let clearCompared = 0;
  let clearAgreed = 0;
  const discordant: Discordance[] = [];

  key.labels.forEach((k, i) => {
    if (k === null) return;
    const l = learner[i] ?? null;
    compared++;
    confusion[k][l ?? "U"]++;
    const ok = l === k;
    if (ok) agreed++;
    else discordant.push({ epoch: i, learner: l, key: k, ambiguous: ambiguous.has(i) });
    if (!ambiguous.has(i)) {
      clearCompared++;
      if (ok) clearAgreed++;
    }
  });

  return {
    epochsCompared: compared,
    agreed,
    agreementPercent: compared ? round1((agreed / compared) * 100) : 0,
    kappa: cohensKappa(confusion, compared),
    confusion,
    discordant,
    agreementExcludingAmbiguousPercent: clearCompared ? round1((clearAgreed / clearCompared) * 100) : 0,
  };
}

/**
 * Cohen's kappa: agreement corrected for the agreement expected by chance.
 * Unscored learner epochs count as disagreement (their own category).
 */
export function cohensKappa(confusion: Comparison["confusion"], n: number): number | null {
  if (n === 0) return null;
  const learnerCats = [...STAGES, "U"] as const;
  let observed = 0;
  let expected = 0;
  for (const k of STAGES) {
    observed += confusion[k][k];
    const rowTotal = learnerCats.reduce((s, l) => s + confusion[k][l], 0);
    const colTotal = STAGES.reduce((s, kk) => s + confusion[kk][k], 0);
    expected += (rowTotal / n) * (colTotal / n);
  }
  const po = observed / n;
  if (expected === 1) return po === 1 ? 1 : 0;
  return Math.round(((po - expected) / (1 - expected)) * 1000) / 1000;
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}
