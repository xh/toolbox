// Expected changes from the PR 6 review fixes. Base: phase6-pw1.
const where = d => `${d.variant} ${d.rawId}`;
const STATE = /\.(invalid|warning|info)\b|ff-minimal|Invalid|validation|ff:.*\*|intent-danger/;
const DISABLED = /\.disabled|disabledEmpty|disabledUnchecked|Disabled|disabled/;
const TOP_SHADOW = /0px 1px 1px 0px inset/;

export default [
    {
        name: '1. Picker-family state focus outline and control state rings take the state color',
        test: d =>
            STATE.test(where(d)) &&
            /^(box\.(outline|boxShadow)|indicators\[\d+\]\.(boxShadow|outline|border)|active\.(outline|boxShadow|ownShadow))$/.test(
                d.path
            )
    },
    {
        name: '2. State edges are one inset edge: the inner top shadow is gone',
        test: d => TOP_SHADOW.test(String(d.a)) && !TOP_SHADOW.test(String(d.b))
    },
    {
        name: '3. Disabled TextInput, NumberInput, DateInput: not-allowed cursor, muted edge text',
        test: d =>
            DISABLED.test(where(d)) &&
            /(cursor|^edges\.(left|right|mid)\[\d+\]\.color|^edges\.(left|right|mid)\[\d+\]\.btn\.cursor)$/.test(
                d.path
            )
    },
    {
        name: 'K. Keyboard walks: triggers and control indicators in state cells ring in the state color',
        test: d =>
            /^k-/.test(d.variant) &&
            /^active\.(outline|indicator\.outline)$/.test(d.path) &&
            /oklch\(0\.48 0\.(182 27|16 48|128 250)\)|oklch\(0\.76 /.test(String(d.b))
    },
    {
        name: '4. Empty disabled Picker and IconPicker: placeholder in the disabled text color',
        test: d =>
            /picker|iconPicker|Picker/.test(where(d)) &&
            DISABLED.test(where(d)) &&
            /^(text|glyphs)\.color$/.test(d.path)
    }
];
