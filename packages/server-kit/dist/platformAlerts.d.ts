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
    owner: {
        name: string;
        email?: string | null;
        phone?: string | null;
    };
    plan?: string | null;
    trialEndsAt?: Date | null;
    /** Where it is (city, state / country). */
    place?: string | null;
    /** Link to the tenant in the product's platform console. */
    link?: string | null;
    at?: Date;
}
/** Addresses to alert: PLATFORM_ALERT_EMAILS (or the value given), comma/space-separated, duplicates and junk dropped. */
export declare function platformAlertRecipients(value?: string | null | undefined): string[];
/** The "new sign-up" email: subject and plain text (one fact per line), plus the console link. */
export declare function newTenantAlert(a: NewTenantAlert): {
    subject: string;
    text: string;
    link: string | null;
};
