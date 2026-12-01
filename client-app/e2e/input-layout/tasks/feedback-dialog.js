/* eslint-disable */
// Desktop FeedbackDialog (opened by run.mjs): the text area and toolbar rects, and the gap between.
// Runs in the page after core.js, which defines window.IL.
async () => {
    await IL.ready('[data-testid="xh-feedback-message"]');
    await IL.settle();
    await new Promise(r => setTimeout(r, 300));
    const r2 = v => Math.round(v * 100) / 100;
    const ta = document.querySelector('[data-testid="xh-feedback-message"]');
    const root = ta.closest('.xh-text-area') ?? ta;
    const dlg = root.closest('.xh-dialog, .bp6-dialog');
    const tb = dlg?.querySelector('.xh-toolbar');
    const rect = el => {
        const b = el?.getBoundingClientRect();
        return b && {x: r2(b.x), y: r2(b.y), w: r2(b.width), h: r2(b.height)};
    };
    const ra = rect(root),
        rt = rect(tb);
    return {
        dialog: {
            meta: {page: location.pathname, variant: 'feedback dialog'},
            inputs: {
                feedback: {
                    textArea: ra,
                    toolbar: rt,
                    gap: rt && ra ? r2(rt.y - (ra.y + ra.h)) : null,
                    marginBottom: getComputedStyle(root).marginBottom
                }
            }
        }
    };
};
