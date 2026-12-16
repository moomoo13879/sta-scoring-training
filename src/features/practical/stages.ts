// Sleep stage labels used throughout the practical exercises.
export const STAGES = ["W", "N1", "N2", "N3", "R"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_NAMES: Record<Stage, string> = {
  W: "Wake",
  N1: "N1",
  N2: "N2",
  N3: "N3",
  R: "REM",
};

export const EPOCH_SECONDS = 30;

export function isStage(v: unknown): v is Stage {
  return typeof v === "string" && (STAGES as readonly string[]).includes(v);
}
