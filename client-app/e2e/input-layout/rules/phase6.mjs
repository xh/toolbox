// Expected changes for phase 6: validation and disabled states. Base: phase5-pw4 (PR 5 tree, Inter).
// Validation draws an inset shadow in the state color, never a border, so box size and text
// position equal rest. Focus on a state input is a 2px ring in the state color. Every disabled
// input takes the disabled fill and muted text, with no opacity fade, on both platforms.
const isMobile = d => /^m-/.test(d.variant);
const where = d => `${d.variant} ${d.rawId}`;
const STATE = /\.(invalid|warning|info)\b|ff-minimal|Invalid|validation|ff:.*\*/;
const DISABLED = /\.disabled|disabledEmpty|disabledUnchecked|Disabled|disabled/;
const EDGE = /^(box\.(border|boxShadow|outline|before|after)|layers)/;
// A 1px border coming off moves text and edges back to the rest position, and sizes to rest.
const POSITION =
    /^(box\.(w|h)|rect\.(w|h)|text\.(inset(Start|End)|fieldRect\.(x|w|h))|glyphs\.(inset(Start|End)|dyCenter)|edges\.(leftEdgeToIcon|rightEdgeToIcon|textToIcon|iconToText|iconToGlyph|(left|right|mid|outside)\[\d+\]\.(x|dyCenter|btn\.(x|dy|h|w))))$/;
const COLORS =
    /^(box\.(background|opacity|cursor)|opacity|text\.(color|placeholderColor)|glyphs\.color|edges\.(left|right|mid)\[\d+\]\.(color|btn\.(opacity|cursor|background))|layers|unpainted\.(color|opacity))/;

export default [
    {
        name: '1. Validation: an inset shadow in the state color, no border; size and text at rest',
        test: d => STATE.test(where(d)) && (EDGE.test(d.path) || POSITION.test(d.path))
    },
    {
        name: '2. Focus on a state input: a 2px inset ring in the state color',
        test: d =>
            STATE.test(where(d)) &&
            (/focus/.test(d.variant) || d.state === 'focus' || /^active\./.test(d.path)) &&
            /^(box\.(boxShadow|outline|border)|active\.(boxShadow|outline|ownShadow))/.test(d.path)
    },
    {
        name: '3. Picker, IconPicker and a bare desktop Select show validation edges',
        test: d =>
            /picker|iconPicker|select|Picker|Select/.test(where(d)) &&
            STATE.test(where(d)) &&
            (EDGE.test(d.path) || POSITION.test(d.path))
    },
    {
        name: '4. Disabled: the disabled fill and muted text, no opacity fade, both platforms',
        test: d => DISABLED.test(where(d)) && (COLORS.test(d.path) || EDGE.test(d.path))
    },
    {
        name: '5. Danger intent on a trigger draws the invalid edge',
        test: d => /intent-danger/.test(d.rawId) && (EDGE.test(d.path) || POSITION.test(d.path))
    },
    {
        name: 'M. Mobile disabled: gray fill, muted value instead of 50% opacity',
        test: d => isMobile(d) && DISABLED.test(where(d)) && COLORS.test(d.path)
    }
];
