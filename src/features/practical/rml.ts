import { EPOCH_SECONDS, type Stage } from "./stages";

// Reads the sleep staging out of a Sleepware G3 .rml file (XML).
//
// This runs IN THE BROWSER: the learner's .rml never leaves their computer.
// Only the resulting list of epoch stages is sent to the server.
//
// What we rely on in the .rml (confirmed against G3 exports; see
// docs/ASSESSMENT_FRAMEWORK.md, "G3 comparison"):
//   <UserStaging> ... <Stage Type="NonREM2" Start="1230" /> ...
// Each Stage marks a transition: the stage applies from Start (seconds from
// recording start) until the next transition. Machine staging is ignored.
//
// A plain-text scan is used rather than a full XML parser so the same code runs
// in the browser and in Node unit tests without extra libraries.

const G3_STAGE_MAP: Record<string, Stage | null> = {
  Wake: "W",
  NonREM1: "N1",
  NonREM2: "N2",
  NonREM3: "N3",
  NonREM4: "N3", // older R&K scorings; treated as N3
  REM: "R",
  NotScored: null,
};

export type StageTransition = { start: number; stage: Stage | null };

export class RmlError extends Error {}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`));
  return m ? m[1] : null;
}

export function parseUserStaging(xml: string): StageTransition[] {
  const block = xml.match(/<UserStaging\b[^>]*>([\s\S]*?)<\/UserStaging>/);
  if (!block) {
    throw new RmlError("No manual (user) staging found in this file. Save your scoring in G3 and export it again.");
  }
  const transitions: StageTransition[] = [];
  for (const m of block[1].matchAll(/<Stage\b[^>]*\/?>/g)) {
    const type = attr(m[0], "Type");
    const start = Number(attr(m[0], "Start"));
    if (type === null || !Number.isFinite(start) || start < 0) continue;
    if (!(type in G3_STAGE_MAP)) throw new RmlError(`Unrecognised stage type "${type}" in the file.`);
    transitions.push({ start, stage: G3_STAGE_MAP[type] });
  }
  if (transitions.length === 0) throw new RmlError("The file has no staged epochs.");
  return transitions.sort((a, b) => a.start - b.start);
}

/**
 * Expands transitions into one label per 30-second epoch, for epochCount
 * epochs. null = not scored. Each epoch takes the stage in force at its start.
 */
export function transitionsToEpochs(transitions: StageTransition[], epochCount: number): (Stage | null)[] {
  const epochs: (Stage | null)[] = new Array(epochCount).fill(null);
  let t = 0;
  let current: Stage | null = null;
  for (let i = 0; i < epochCount; i++) {
    const epochStart = i * EPOCH_SECONDS;
    while (t < transitions.length && transitions[t].start <= epochStart + 1e-6) {
      current = transitions[t].stage;
      t++;
    }
    epochs[i] = current;
  }
  return epochs;
}
