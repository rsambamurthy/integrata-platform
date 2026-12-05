/**
 * Filing workflow (maker-checker), the same in every country. One table of moves decides what can happen at
 * each stage and who may do it; the product stores the move and its history.
 *
 *   TODO → DATA → DRAFTED → REVIEW (partner) → CLIENT (client approval) → READY → FILED (reference) → APPROVED
 *                    ↑______ returned ___________|______________|                     ↓
 *                    └──────────────────────────────────────── RESUBMIT ←─────────────┘
 * REVIEW and CLIENT are skipped when the firm switches them off.
 */
import type { Jurisdiction } from './jurisdiction.js';
export declare const STAGES: readonly ["TODO", "DATA", "DRAFTED", "REVIEW", "CLIENT", "READY", "FILED", "RESUBMIT", "APPROVED", "NA"];
export type Stage = (typeof STAGES)[number];
export declare const STAGE_STATUS: Record<Stage, string>;
/** When only a status is set (meetings, the old status field): the matching stage. */
export declare const statusToStage: (status: string, current: string) => Stage;
/** Meetings are held, not filed — they don't use the filing workflow. */
export declare const MEETING_FORMS: readonly ["Board meeting", "AGM"];
export declare const isMeeting: (form: string) => boolean;
export type Who = 'work' | 'review' | 'client';
export interface Move {
    action: string;
    label: string;
    from: Stage[];
    who: Who;
    note?: 'required' | 'optional';
    needsFiling?: boolean;
    danger?: boolean;
}
/** Every move, worded for the country's registry. `to` comes from nextStage() because REVIEW / CLIENT may be off. */
export declare const movesOf: (j: Pick<Jurisdiction, "registry" | "filingRef">) => Move[];
export interface WorkflowSettings {
    requireReview: boolean;
    requireClientApproval: boolean;
}
/** Where a move leads, given the firm's switches; null for an unknown action. */
export declare function nextStage(action: string, s: WorkflowSettings): Stage | null;
/** Who is acting: their permission codes, the clients they belong to (client users) and their id. */
export interface Actor {
    permissions: {
        has(code: string): boolean;
    };
    clientIds: string[];
    userId: string;
}
export interface FilingRef {
    clientId: string;
    preparedById: string | null;
}
/**
 * May this person make this move? null = yes, else the reason. Reviewers can't approve what they prepared
 * (maker-checker); client users act only on the CLIENT stage of their own companies; firm staff may record a
 * client's approval on its behalf.
 */
export declare function moveBlocked(m: Move, ob: FilingRef, who: Actor): string | null;
