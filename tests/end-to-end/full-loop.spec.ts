import { expect, test } from "@playwright/test";
import path from "node:path";
import { readFileSync } from "node:fs";
import { latestConfirmLink, sql } from "./helpers";

// One run of the whole proof-of-concept journey: register, approval, lesson,
// quiz, G3 comparison and the manager's view. Uses fresh random accounts.
const run = Date.now();
const learner = { name: "Test Learner", email: `learner${run}@example.com`, password: "correct-horse-battery-1" };
const admin = { name: "Test Admin", email: `admin${run}@example.com`, password: "correct-horse-battery-2" };

async function registerAndConfirm(page: import("@playwright/test").Page, u: typeof learner) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(u.name);
  await page.getByLabel("Work email").fill(u.email);
  await page.getByLabel("Password").fill(u.password);
  await page.getByRole("button", { name: "Request account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await latestConfirmLink(u.email));
}

async function signIn(page: import("@playwright/test").Page, u: typeof learner) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(u.email);
  await page.getByLabel("Password").fill(u.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("self-registration outside allowed domains is refused", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Outsider");
  await page.getByLabel("Work email").fill(`x${run}@not-allowed.org`);
  await page.getByLabel("Password").fill("correct-horse-battery-3");
  await page.getByRole("button", { name: "Request account" }).click();
  await expect(page.getByText("only open to STA email addresses")).toBeVisible();
});

test("full proof-of-concept loop", async ({ browser }) => {
  // 1. Admin bootstrap: first Super Administrator is promoted in the database (documented in ADMIN_GUIDE).
  const adminPage = await (await browser.newContext()).newPage();
  await registerAndConfirm(adminPage, admin);
  sql(`update public.profiles set status='active', role='super_admin' where email='${admin.email}'`);

  // 2. Learner registers and is held at the waiting page.
  const page = await (await browser.newContext()).newPage();
  await registerAndConfirm(page, learner);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/pending/);
  await expect(page.getByText("Waiting for approval")).toBeVisible();

  // 3. Admin approves the learner.
  await signIn(adminPage, admin);
  await adminPage.goto("/admin");
  const row = adminPage.locator("li", { hasText: learner.email });
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(adminPage.locator("li", { hasText: learner.email })).toHaveCount(0);

  // 4. Learner can now see training, but not the admin area.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "My training" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard/);

  // 5. Lesson completion.
  await page.goto("/learn/signal-literacy/amplitude-frequency-epochs");
  await expect(page.getByRole("heading", { name: "Epochs", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(page.getByText("Completed")).toBeVisible();

  // 6. Quiz: answer everything correctly except one question (7/8 = 88%, pass mark 80%).
  await page.goto("/quiz/signal-literacy/signal-basics-check");
  await page.getByLabel("30 seconds").check();
  await page.getByLabel("960").check();
  await page.getByLabel("10 Hz, alpha range").check();
  await page.getByLabel("Microvolts (µV)").check();
  await page.getByLabel("60 Hz").check(); // deliberately wrong
  await page.getByLabel("They are about 0.5 to 2 Hz.").check();
  await page.getByLabel("They are large: over 75 µV peak to peak.").check();
  await page.getByLabel("They are measured over the frontal area.").check();
  await page.getByLabel("True", { exact: true }).check();
  await page.getByLabel("Very slow drift, such as sway from sweating").check();
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByRole("heading", { name: "Passed" })).toBeVisible();
  await expect(page.getByText("7 of 8 correct (88%)")).toBeVisible();

  // 7. Practical: the demo exercise is staff-only, so the learner cannot open it.
  const notFound = await page.goto("/practice/demo-synthetic-staging");
  expect(notFound?.status()).toBe(404);

  // 8. Admin runs the G3 comparison with the synthetic fixture.
  await adminPage.goto("/practice/demo-synthetic-staging");
  await adminPage.locator('input[type="file"]').setInputFiles(path.resolve("tests/fixtures/demo-synthetic-staging.rml.xml"));
  await expect(adminPage.getByText("Found 120 staged epochs out of 120")).toBeVisible();
  await adminPage.getByRole("button", { name: "Compare with the answer key" }).click();
  await expect(adminPage.getByRole("heading", { name: "94.6% agreement with the answer key" })).toBeVisible();
  await expect(adminPage.getByText("Epochs to review (6)")).toBeVisible();

  // 8b. Learner does the staging drill from study 85069: images load through the
  //     authenticated route, and getting 3 wrong is reported back.
  const drill = JSON.parse(readFileSync("content/practical/drill-85069/exercise.json", "utf8"));
  await page.goto("/practice/drill-85069");
  const firstImg = await page.request.get(`/practice-image/drill-85069/${drill.items[0].image}`);
  expect(firstImg.status()).toBe(200);
  expect(firstImg.headers()["content-type"]).toBe("image/png");
  const wrong: Record<string, string> = { W: "N1", N1: "N2", N2: "N3", N3: "N2", R: "W" };
  for (const [n, item] of drill.items.entries()) {
    const choice = n < 3 ? wrong[item.answer] : item.answer;
    await page.locator(`input[name="item_${n}"][value="${choice}"]`).check();
  }
  await page.getByRole("button", { name: "Submit my staging" }).click();
  await expect(page.getByText(`Epochs to review (3)`)).toBeVisible();
  // Signed-out visitors cannot fetch images, and the storage bucket is not public.
  const anon = await (await browser.newContext()).request.get(`/practice-image/drill-85069/${drill.items[0].image}`, { maxRedirects: 0 });
  expect([302, 307, 403]).toContain(anon.status());
  const direct = await fetch(`http://127.0.0.1:54321/storage/v1/object/public/epoch-images/drill-85069/${drill.items[0].image}`);
  expect(direct.ok).toBe(false);

  // 8c. Optional: whole-night G3 comparison with the real 85069 .rml, if a local
  //     path is given (the file is never in the repository).
  if (process.env.E2E_STUDY_85069_RML) {
    await page.goto("/practice/staging-85069");
    await page.locator('input[type="file"]').setInputFiles(process.env.E2E_STUDY_85069_RML);
    await expect(page.getByText("Ready to compare")).toBeVisible();
    await page.getByRole("button", { name: "Compare with the answer key" }).click();
    await expect(page.getByRole("heading", { name: "100% agreement with the answer key" })).toBeVisible();
  }

  // 9. Manager view shows the learner's progress, and CSV export works.
  await adminPage.goto("/admin");
  const progressRow = adminPage.locator("tr", { hasText: learner.email });
  await expect(progressRow).toContainText("Completed");
  await expect(progressRow).toContainText("Best 88%");
  const csv = await adminPage.request.get("/admin/export");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain(learner.email);

  // 10. The learner cannot download the export.
  const denied = await page.request.get("/admin/export");
  expect(denied.status()).toBe(403);

  // 11. Records were written with content versions, and an audit trail exists.
  expect(sql(`select count(*) from public.quiz_attempts q join public.profiles p on p.id=q.user_id where p.email='${learner.email}' and length(q.content_version)=12`)).toBe("1");
  expect(Number(sql(`select count(*) from public.audit_log where action in ('user.approved','quiz.submitted','practical.submitted','progress.exported') and created_at > now() - interval '5 minutes'`))).toBeGreaterThanOrEqual(4);
});
