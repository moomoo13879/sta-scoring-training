import { expect, test } from "@playwright/test";
import { latestConfirmLink, sql } from "./helpers";

// Account flows using Supabase's DEFAULT email templates (what a hosted project
// sends without custom SMTP): PKCE links for sign-up and password reset,
// implicit-flow links for email invites, and temporary-password accounts.
const run = Date.now();
const admin = { email: `admin-acc${run}@example.com`, password: "correct-horse-battery-9" };

async function signIn(page: import("@playwright/test").Page, email: string, password: string, expectSuccess = true) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  if (expectSuccess) await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test.describe.serial("accounts with default email templates", () => {
  test("admin registers via the default confirmation link (PKCE code)", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Acc Admin");
    await page.getByLabel("Work email").fill(admin.email);
    await page.getByLabel("Password").fill(admin.password);
    await page.getByRole("button", { name: "Request account" }).click();
    await expect(page.getByText("Check your email")).toBeVisible();
    const link = await latestConfirmLink(admin.email);
    expect(link).toContain("/auth/v1/verify");
    await page.goto(link);
    await expect(page).toHaveURL(/\/pending/);
    sql(`update public.profiles set status='active', role='super_admin' where email='${admin.email}'`);
  });

  test("temporary-password account must choose its own password first", async ({ browser }) => {
    const adminPage = await (await browser.newContext()).newPage();
    await signIn(adminPage, admin.email, admin.password);
    await adminPage.goto("/admin");
    const email = `temp${run}@other-domain.org`;
    await adminPage.getByLabel("Full name").fill("Tess Temp");
    await adminPage.getByLabel("Email", { exact: true }).fill(email);
    await adminPage.getByLabel("Create with a temporary password").check();
    await adminPage.getByRole("button", { name: "Create account" }).click();
    const temp = (await adminPage.locator("code").first().textContent())?.trim() ?? "";
    expect(temp).toMatch(/^[a-zA-Z2-9]{4}(-[a-zA-Z2-9]{4}){3}$/);

    const page = await (await browser.newContext()).newPage();
    await signIn(page, email, temp);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/set-password/);
    await expect(page.getByText("temporary password")).toBeVisible();
    await page.getByLabel("New password").fill("my-own-password-123");
    await page.getByLabel("Confirm password").fill("my-own-password-123");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.getByRole("heading", { name: "My training" })).toBeVisible();
    // and the temporary password no longer works
    const other = await (await browser.newContext()).newPage();
    await signIn(other, email, temp, false);
    await expect(other.getByText("Email or password is incorrect")).toBeVisible();
  });

  test("email invite (implicit-flow link) lands on set-password", async ({ browser }) => {
    const adminPage = await (await browser.newContext()).newPage();
    await signIn(adminPage, admin.email, admin.password);
    await adminPage.goto("/admin");
    const email = `invite${run}@example.com`;
    await adminPage.getByLabel("Full name").fill("Ivy Invite");
    await adminPage.getByLabel("Email", { exact: true }).fill(email);
    await adminPage.getByLabel("Send an email invitation").check();
    await adminPage.getByRole("button", { name: "Create account" }).click();
    await expect(adminPage.getByText(`Invitation sent to ${email}`)).toBeVisible();

    const page = await (await browser.newContext()).newPage();
    await page.goto(await latestConfirmLink(email));
    await expect(page).toHaveURL(/\/set-password/);
    await page.getByLabel("New password").fill("invited-password-123");
    await page.getByLabel("Confirm password").fill("invited-password-123");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.getByRole("heading", { name: "My training" })).toBeVisible();
  });

  test("password reset via the default email link", async ({ page }) => {
    const before = Date.now();
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("reset link is on its way")).toBeVisible();
    await page.goto(await latestConfirmLink(admin.email, before - 1000));
    await expect(page).toHaveURL(/\/set-password/);
    await page.getByLabel("New password").fill("a-brand-new-password-1");
    await page.getByLabel("Confirm password").fill("a-brand-new-password-1");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(page.getByRole("heading", { name: "My training" })).toBeVisible();
  });
});
