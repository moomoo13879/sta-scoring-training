# Content management (v0.1: files in the repository)

```
content/
  modules/<module-slug>/module.json        title, level, status, objectives, lessons, quiz, references
  modules/<module-slug>/lessons/<slug>.md  lesson text (Markdown)
  modules/<module-slug>/quizzes/<slug>.json questions (single, multiple, true_false), pass mark, explanations
  practical/<exercise-slug>/exercise.json  G3 comparison key or staging drill items
```

- Every file is validated by `npm test` (`src/features/content/schema.ts`, `src/features/practical/schema.ts`).
- **Versioning:** each file's version is a hash of its text, and it is stored with every completion and attempt. Editing a quiz never changes old results; result pages say when content has changed.
- **Status:** `draft`, `under_review`, `published` or `archived`. Draft practical exercises are visible to staff only. Modules are shown regardless of status in v0.1, with a "draft" banner.
- To change content: edit on a branch, open a pull request, have it reviewed (clinical review for teaching content), then merge. Vercel deploys on merge.
- Paraphrase AASM rules in our own words; do not paste manual text or figures.

Planned: database-backed content with an admin editor (TECHNICAL_DEBT #1).
