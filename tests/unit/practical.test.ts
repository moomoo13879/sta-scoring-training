import { describe, expect, it } from "vitest";
import { RmlError, parseUserStaging, transitionsToEpochs } from "@/features/practical/rml";
import { compareStaging, cohensKappa } from "@/features/practical/compare";

const rml = `<?xml version="1.0"?>
<PatientStudy>
  <ScoringData>
    <StagingData>
      <MachineStaging><NeuroAdultAASMStaging><Stage Type="REM" Start="0" /></NeuroAdultAASMStaging></MachineStaging>
      <UserStaging>
        <NeuroAdultAASMStaging>
          <Stage Type="Wake" Start="0" />
          <Stage Start="60" Type="NonREM1" />
          <Stage Type="NonREM2" Start="90" />
          <Stage Type="REM" Start="150" />
          <Stage Type="NotScored" Start="180" />
        </NeuroAdultAASMStaging>
      </UserStaging>
    </StagingData>
  </ScoringData>
</PatientStudy>`;

describe("parseUserStaging", () => {
  it("reads user staging, ignores machine staging, any attribute order", () => {
    const t = parseUserStaging(rml);
    expect(t.map((x) => x.stage)).toEqual(["W", "N1", "N2", "R", null]);
    expect(t[1].start).toBe(60);
  });
  it("expands transitions into 30 s epochs", () => {
    expect(transitionsToEpochs(parseUserStaging(rml), 8)).toEqual(["W", "W", "N1", "N2", "N2", "R", null, null]);
  });
  it("explains a file without user staging", () => {
    expect(() => parseUserStaging("<PatientStudy></PatientStudy>")).toThrow(RmlError);
  });
  it("rejects unknown stage names rather than guessing", () => {
    expect(() => parseUserStaging(`<UserStaging><Stage Type="Stage9" Start="0"/></UserStaging>`)).toThrow(/Unrecognised/);
  });
});

describe("compareStaging", () => {
  it("computes agreement, discordant epochs and ignores excluded epochs", () => {
    const key = { labels: [null, "W", "N1", "N2", "N2", "R"] as const, ambiguous: [2] };
    const learner = ["N3", "W", "N2", "N2", "N2", null] as const;
    const c = compareStaging([...learner], { labels: [...key.labels], ambiguous: key.ambiguous });
    expect(c.epochsCompared).toBe(5);
    expect(c.agreed).toBe(3);
    expect(c.agreementPercent).toBe(60);
    expect(c.discordant).toEqual([
      { epoch: 2, learner: "N2", key: "N1", ambiguous: true },
      { epoch: 5, learner: null, key: "R", ambiguous: false },
    ]);
    expect(c.agreementExcludingAmbiguousPercent).toBe(75);
    expect(c.confusion.R.U).toBe(1);
  });
  it("kappa is 1 for perfect agreement and 0 for chance-level", () => {
    const perfect = compareStaging(["W", "N2", "R", "N2"], { labels: ["W", "N2", "R", "N2"], ambiguous: [] });
    expect(perfect.kappa).toBe(1);
    // key half W / half N2, learner says W for everything: po = 0.5, pe = 0.5
    const chance = compareStaging(["W", "W", "W", "W"], { labels: ["W", "W", "N2", "N2"], ambiguous: [] });
    expect(chance.kappa).toBe(0);
  });
  it("matches a hand-worked kappa", () => {
    // 10 epochs: key W×5, N2×5. Learner gets 4 W right, 1 W→N2, 3 N2 right, 2 N2→W.
    const conf = compareStaging(
      ["W", "W", "W", "W", "N2", "N2", "N2", "N2", "W", "W"],
      { labels: ["W", "W", "W", "W", "W", "N2", "N2", "N2", "N2", "N2"], ambiguous: [] },
    );
    // po = 0.7; learner W=6, N2=4; key W=5, N2=5; pe = 0.5*0.6 + 0.5*0.4 = 0.5; kappa = 0.4
    expect(conf.kappa).toBe(0.4);
    expect(cohensKappa(conf.confusion, 0)).toBeNull();
  });
});

describe("demo exercise and fixture", () => {
  it("the synthetic fixture compares as expected against the demo key", async () => {
    const { readFile } = await import("node:fs/promises");
    const { getExercise, answerKeyOf } = await import("@/features/practical/load");
    const { exercise } = await getExercise("demo-synthetic-staging");
    if (exercise.kind !== "g3_compare") throw new Error("expected g3_compare");
    const xml = await readFile("tests/fixtures/demo-synthetic-staging.rml.xml", "utf8");
    const learner = transitionsToEpochs(parseUserStaging(xml), exercise.epochCount);
    const c = compareStaging(learner, answerKeyOf(exercise));
    expect(c.epochsCompared).toBe(112);
    expect(c.discordant.map((d) => d.epoch)).toEqual([13, 14, 40, 60, 61, 80]);
    expect(c.agreementPercent).toBe(94.6);
  });
});

describe("study 85069 content", () => {
  it("G3 key covers the lights-off period and the drill has every stage", async () => {
    const { getExercise } = await import("@/features/practical/load");
    const g3 = (await getExercise("staging-85069")).exercise;
    if (g3.kind !== "g3_compare") throw new Error("expected g3_compare");
    expect(g3.epochCount).toBe(1080);
    expect(g3.key.filter((k) => k !== "-").length).toBe(759);
    const drill = (await getExercise("drill-85069")).exercise;
    if (drill.kind !== "epoch_drill") throw new Error("expected epoch_drill");
    expect(new Set(drill.items.map((i) => i.answer))).toEqual(new Set(["W", "N1", "N2", "N3", "R"]));
    // the drill answers agree with the whole-night key
    for (const i of drill.items) expect(g3.key[i.epoch]).toBe(i.answer);
  });
});
