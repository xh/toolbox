// Expected changes for phase 3 (desktop and mobile TextInput, NumberInput, TextArea and SearchInput
// merged into cmp/input; mobile DateInput and Select on the shared box). Compare against
// phase2-pw3 for desktop and phase1b-pw / mobile-ref-p2 for mobile.
const isMobile = d => /^m-/.test(d.variant);
const num = v => typeof v === 'number';

export default [
    {
        name: '1. Mobile: the 1px border becomes an inset shadow edge on the box',
        test: d => isMobile(d) && /^box\.(border|boxShadow)$/.test(d.path)
    },
    {
        name: '2. Mobile: insets 1px smaller with the border gone (box size unchanged)',
        test: d =>
            isMobile(d) &&
            /^(text\.inset(Start|End)|glyphs\.inset(Start|End)|edges\.(leftEdgeToIcon|rightEdgeToIcon|(left|right|mid)\[\d+\]\.x))$/.test(
                d.path
            ) &&
            num(d.a) &&
            num(d.b) &&
            Math.abs(d.a - d.b) <= 1.01
    },
    {
        name: '3. Mobile: the native field is no longer the box (field rect, padding, line height)',
        test: d =>
            isMobile(d) && /^(text\.(fieldRect\.(x|w|h)|padding|lineHeight)|layers)/.test(d.path)
    }
];
