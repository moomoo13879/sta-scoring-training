# Assessment framework

These are kept separate, and none of them implies competency:

| Record | Table | Meaning |
| --- | --- | --- |
| Lesson completed | `lesson_progress` | Learner marked the lesson done |
| Knowledge check | `quiz_attempts` | Score and pass/fail against the pass mark at that time |
| Practical result | `practical_attempts` | Agreement with an answer key |
| Competency sign-off | not built yet | Trainer/administrator decision, append-only |

## Knowledge checks

Server-side marking (`src/features/quiz/score.ts`). Multiple-answer questions need exactly the right set. Unanswered questions count as wrong. Retakes are unlimited in v0.1.

## G3 comparison

1. The learner saves their scoring in Sleepware G3 and selects the `.rml` file.
2. The browser reads `<UserStaging>` `<Stage Type="..." Start="seconds">` transitions. Machine staging is ignored. Each 30 s epoch takes the stage in force at its start. `NotScored` = unscored.
3. The server compares epochs where the key has a stage (lights off to lights on). It reports agreement %, Cohen's kappa (unscored counts as its own category), a confusion matrix, discordant epochs, and agreement excluding epochs where experts split.

G3 stage names: Wake→W, NonREM1→N1, NonREM2→N2, NonREM3 (and NonREM4)→N3, REM→R. Confirmed on study 85069: the study's own `.rml` agrees 100% with the key built by the pipeline.

## Staging drill

Single-epoch images (C3-A2, C4-A1, LOC, ROC, chin EMG; display filters 0.3–35 Hz, 10–100 Hz for EMG, 50 Hz notch). Epochs are sampled only where the stage matches both neighbours, balanced by stage and shuffled. Item numbers do not reveal position in the night.

## Answer keys

Study 85069 currently uses one STA reference scoring. The plan is a concordance series (3 to 4 scorers per study, majority key, ambiguity flags). The competency bar should then be set from the experts' own agreement range.
