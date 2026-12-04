/**
 * Alerts to the platform owner (Integratatech), the same in every product. First: a new tenant signed up.
 * Products send the message with their own mailer; this decides who gets it and what it says.
 *
 * Recipients: PLATFORM_ALERT_EMAILS (comma-separated). VendorGate also takes the address from its platform console
 * (Platform → Settings → "Notify about sign-ups").
 */
export interface NewTenantAlert {
  /** Product name, e.g. 'SmartAppt Gold'. */
  product: string;
  /** The new workspace / association. */
  tenant: string;
  /** Its workspace ID, when the product has one. */
  slug?: string | null;
  owner: { name: string; email?: string | null; phone?: string | null };
  plan?: string | null;
  trialEndsAt?: Date | null;
  /** Where it is (city, state / country). */
  place?: string | null;
  /** Link to the tenant in the product's platform console. */
  link?: string | null;
  at?: Date;
}

const IST: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' };
const day = (d: Date) => d.toLocaleDateString('en-GB', IST);
const time = (d: Date) => `${day(d)}, ${d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST`;

/** Addresses to alert: PLATFORM_ALERT_EMAILS (or the value given), comma/space-separated, duplicates and junk dropped. */
export function platformAlertRecipients(value: string | null | undefined = process.env.PLATFORM_ALERT_EMAILS): string[] {
  return [...new Set((value ?? '').split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)))];
}

/** The "new sign-up" email: subject and plain text (one fact per line), plus the console link. */
export function newTenantAlert(a: NewTenantAlert): { subject: string; text: string; link: string | null } {
  const contact = [a.owner.email, a.owner.phone].filter(Boolean).join(', ');
  const lines = [
    `${a.owner.name}${contact ? ` (${contact})` : ''} signed up ${a.tenant} on ${a.product}.`,
    '',
    a.slug ? `Workspace ID: ${a.slug}` : null,
    a.plan ? `Plan: ${a.plan}${a.trialEndsAt ? `, trial until ${day(a.trialEndsAt)}` : ''}` : a.trialEndsAt ? `Trial until ${day(a.trialEndsAt)}` : null,
    a.place ? `Where: ${a.place}` : null,
    `Signed up: ${time(a.at ?? new Date())}`,
    a.link ? `Open: ${a.link}` : null,
  ].filter((l): l is string => l !== null);
  return { subject: `New ${a.product} sign-up: ${a.tenant}`, text: lines.join('\n'), link: a.link ?? null };
}
