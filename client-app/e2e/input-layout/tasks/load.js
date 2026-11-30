// Define window.IL only. Use before hover/open passes.
// Runs in the page after core.js, which defines window.IL.
async () => {
    return 'IL ready: ' + Object.keys(window.IL).join(',');
};
