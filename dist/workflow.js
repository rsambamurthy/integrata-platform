export const STAGES = ['TODO', 'DATA', 'DRAFTED', 'REVIEW', 'CLIENT', 'READY', 'FILED', 'RESUBMIT', 'APPROVED', 'NA'];
export const STAGE_STATUS = {
    TODO: 'OPEN', DATA: 'IN_PROGRESS', DRAFTED: 'IN_PROGRESS', REVIEW: 'IN_PROGRESS', CLIENT: 'IN_PROGRESS', READY: 'IN_PROGRESS',
    RESUBMIT: 'IN_PROGRESS', FILED: 'FILED', APPROVED: 'FILED', NA: 'NOT_APPLICABLE',
};
/** When only a status is set (meetings, the old status field): the matching stage. */
export const statusToStage = (status, current) => status === 'FILED' ? (current === 'APPROVED' ? 'APPROVED' : 'FILED') : status === 'NOT_APPLICABLE' ? 'NA' : status === 'OPEN' ? 'TODO'
    : STAGE_STATUS[current] === 'IN_PROGRESS' ? current : 'DATA';
/** Meetings are held, not filed — they don't use the filing workflow. */
export const MEETING_FORMS = ['Board meeting', 'AGM'];
export const isMeeting = (form) => MEETING_FORMS.includes(form);
/** Every move, worded for the country's registry. `to` comes from nextStage() because REVIEW / CLIENT may be off. */
export const movesOf = (j) => [
    { action: 'start', label: 'Start collecting data', from: ['TODO'], who: 'work' },
    { action: 'drafted', label: 'Form drafted', from: ['TODO', 'DATA', 'RESUBMIT'], who: 'work' },
    { action: 'submit', label: 'Send for review', from: ['DRAFTED'], who: 'work', note: 'optional' },
    { action: 'review_ok', label: 'Approve (reviewed)', from: ['REVIEW'], who: 'review', note: 'optional' },
    { action: 'return', label: 'Return for changes', from: ['REVIEW', 'CLIENT', 'READY'], who: 'review', note: 'required', danger: true },
    { action: 'client_ok', label: 'Approve for filing', from: ['CLIENT'], who: 'client', note: 'optional' },
    { action: 'client_return', label: 'Send back with comments', from: ['CLIENT'], who: 'client', note: 'required', danger: true },
    { action: 'filed', label: `Filed with ${j.registry} (enter ${j.filingRef.label})`, from: ['READY'], who: 'work', needsFiling: true },
    { action: 'approved', label: `Accepted by ${j.registry}`, from: ['FILED'], who: 'work' },
    { action: 'resubmit', label: `${j.registry} asked for resubmission`, from: ['FILED'], who: 'work', note: 'required', danger: true },
    { action: 'not_applicable', label: 'Not applicable', from: ['TODO', 'DATA', 'DRAFTED', 'RESUBMIT'], who: 'work', note: 'required', danger: true },
    { action: 'reopen', label: 'Reopen', from: ['NA'], who: 'work' },
];
/** Where a move leads, given the firm's switches; null for an unknown action. */
export function nextStage(action, s) {
    const afterReview = s.requireClientApproval ? 'CLIENT' : 'READY';
    switch (action) {
        case 'start': return 'DATA';
        case 'drafted': return 'DRAFTED';
        case 'submit': return s.requireReview ? 'REVIEW' : afterReview;
        case 'review_ok': return afterReview;
        case 'return':
        case 'client_return': return 'DRAFTED';
        case 'client_ok': return 'READY';
        case 'filed': return 'FILED';
        case 'approved': return 'APPROVED';
        case 'resubmit': return 'RESUBMIT';
        case 'not_applicable': return 'NA';
        case 'reopen': return 'TODO';
        default: return null;
    }
}
/**
 * May this person make this move? null = yes, else the reason. Reviewers can't approve what they prepared
 * (maker-checker); client users act only on the CLIENT stage of their own companies; firm staff may record a
 * client's approval on its behalf.
 */
export function moveBlocked(m, ob, who) {
    const p = who.permissions;
    const clientUser = who.clientIds.length > 0;
    if (m.who === 'client') {
        if (clientUser)
            return p.has('compliance.client_approve') && who.clientIds.includes(ob.clientId) ? null : 'Only the client’s approver can do this';
        return p.has('compliance.work') ? null : 'You can’t do this';
    }
    if (clientUser)
        return 'Client users can only approve or send back';
    if (m.who === 'review') {
        if (!p.has('compliance.approve'))
            return 'Only a reviewer (Partner / Firm Admin) can do this';
        if (m.action === 'review_ok' && ob.preparedById === who.userId)
            return 'You prepared this filing — another reviewer must approve it';
        return null;
    }
    return p.has('compliance.work') ? null : 'You can’t do this';
}
