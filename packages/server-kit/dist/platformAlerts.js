const IST = { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' };
const day = (d) => d.toLocaleDateString('en-GB', IST);
const time = (d) => `${day(d)}, ${d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST`;
/** Addresses to alert: PLATFORM_ALERT_EMAILS (or the value given), comma/space-separated, duplicates and junk dropped. */
export function platformAlertRecipients(value = process.env.PLATFORM_ALERT_EMAILS) {
    return [...new Set((value ?? '').split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)))];
}
/** The "new sign-up" email: subject and plain text (one fact per line), plus the console link. */
export function newTenantAlert(a) {
    const contact = [a.owner.email, a.owner.phone].filter(Boolean).join(', ');
    const lines = [
        `${a.owner.name}${contact ? ` (${contact})` : ''} signed up ${a.tenant} on ${a.product}.`,
        '',
        a.slug ? `Workspace ID: ${a.slug}` : null,
        a.plan ? `Plan: ${a.plan}${a.trialEndsAt ? `, trial until ${day(a.trialEndsAt)}` : ''}` : a.trialEndsAt ? `Trial until ${day(a.trialEndsAt)}` : null,
        a.place ? `Where: ${a.place}` : null,
        `Signed up: ${time(a.at ?? new Date())}`,
        a.link ? `Open: ${a.link}` : null,
    ].filter((l) => l !== null);
    return { subject: `New ${a.product} sign-up: ${a.tenant}`, text: lines.join('\n'), link: a.link ?? null };
}
