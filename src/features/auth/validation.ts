import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 12;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
});

/**
 * Self-registration is limited to approved email domains, set in
 * ALLOWED_SIGNUP_DOMAINS (comma separated, e.g. "sta.com.au"). Empty or unset
 * means nobody can self-register; administrators can still invite anyone.
 */
export function isAllowedSignupEmail(email: string, allowedDomains = process.env.ALLOWED_SIGNUP_DOMAINS): boolean {
  const domains = (allowedDomains ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email.slice(at + 1).toLowerCase();
  return domains.includes(domain);
}
