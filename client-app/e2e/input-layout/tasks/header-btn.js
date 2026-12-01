/* eslint-disable */
// Paint of the plain minimal button in the intent panel header, beside the header Picker.
// Runs in the page after core.js, which defines window.IL.
async () => {
    const b = document.querySelector('[data-testid="il-header-btn"]');
    if (!b) return {error: 'no header button'};
    const s = getComputedStyle(b),
        i = b.querySelector('svg');
    return {
        bg: s.backgroundColor,
        color: s.color,
        shadow: s.boxShadow,
        iconColor: i && getComputedStyle(i).color,
        theme: document.body.classList.contains('xh-dark') ? 'dark' : 'light'
    };
};
