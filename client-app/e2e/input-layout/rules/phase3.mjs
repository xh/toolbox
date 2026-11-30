// Expected changes for phase 3: desktop and mobile TextInput, NumberInput, TextArea and SearchInput
// merged into cmp/input; mobile DateInput and Select on the shared box. Compare desktop against
// phase2-pw3, mobile against mobile-ref-p2.
const isMobile = d => /^m-/.test(d.variant);
const num = v => typeof v === 'number';
const near = (d, max) => num(d.a) && num(d.b) && Math.abs(d.a - d.b) <= max;
const MOBILE_BOX_INPUT =
    /textInput|numberInput|searchInput|textArea|dateInput|select|xh-text-input|xh-number-input|xh-search-input|xh-text-area|xh-date-input|xh-select|TextInput|NumberInput|SearchInput|TextArea|DateInput|Select/;

export default [
    {
        name: '1. Mobile: the 1px border becomes an inset shadow edge, focus a 2px inset ring, validation a 1px border on the box',
        test: d => isMobile(d) && /^box\.(border|boxShadow|outline)$/.test(d.path)
    },
    {
        name: '2. Mobile: the native field is no longer the box (field rect, padding, line height, layers)',
        test: d =>
            isMobile(d) && /^(text\.(fieldRect\.(x|w|h)|padding|lineHeight)|layers)/.test(d.path)
    },
    {
        name: '3. Mobile: insets 11 -> 10, icon-to-text 10 -> 6, right inset 10 where a clear button sat 8px in',
        test: d =>
            isMobile(d) &&
            MOBILE_BOX_INPUT.test(d.rawId + d.variant) &&
            /^(text\.inset(Start|End)|glyphs\.(inset(Start|End)|w|dyCenter)|edges\.(leftEdgeToIcon|rightEdgeToIcon|iconToText|iconToGlyph|textToIcon|(left|right|mid)\[\d+\]\.(x|w|h|dyCenter|btn\.(x|w|h|dy))))$/.test(
                d.path
            ) &&
            near(d, 6)
    },
    {
        name: '4. Mobile: clear buttons muted until focus, DateInput calendar icon muted',
        test: d =>
            isMobile(d) &&
            /^edges\.(left|right|mid)\[\d+\]\.(color|btn\.(background|cursor|opacity))$/.test(
                d.path
            )
    },
    {
        name: '5. Mobile: SearchInput now shows a clear button (new right edge item)',
        test: d =>
            isMobile(d) &&
            /searchInput|SearchInput|xh-search-input/.test(d.rawId + d.variant) &&
            /^(edges\.|text\.inset|glyphs\.)/.test(d.path)
    },
    {
        name: '6. Mobile: CheckboxButton 34 -> 36',
        test: d =>
            isMobile(d) &&
            /CheckboxButton/.test(d.rawId) &&
            /^(box|rect|text|glyphs|edges)\./.test(d.path)
    },
    {
        name: '7. Desktop Hosts: NumberInput honours flex and minWidth (layout props on its root)',
        test: d =>
            !isMobile(d) &&
            /^hbox-(flex|shrink|shared)\.numberInput/.test(d.rawId) &&
            /^(box\.(w|h)|rect\.(w|h)|text\.(fieldRect\.(x|w)|insetEnd)|edges\.(right\[\d+\]\.(x|btn\.x)|textToIcon|rightEdgeToIcon))$/.test(
                d.path
            )
    },
    {
        name: 'A3. Mobile Select paints the input fill (accepted)',
        test: d =>
            isMobile(d) &&
            /select|xh-select|Select/.test(d.rawId + d.variant) &&
            /^box\.background$/.test(d.path)
    },
    {
        name: 'A4. Mobile NumberInput and SearchInput fill the row (accepted)',
        test: d =>
            isMobile(d) &&
            /numberInput|searchInput|xh-number-input|xh-search-input|NumberInput|SearchInput/.test(
                d.rawId + d.variant
            ) &&
            /^(box\.w|rect\.w|text\.(fieldRect\.w|insetEnd)|glyphs\.insetEnd|edges\.(right\[\d+\]\.(x|btn\.x)|textToIcon))$/.test(
                d.path
            )
    },
    {
        name: 'A5. Mobile DateInput icon gaps 16 -> 6 (accepted)',
        test: d =>
            isMobile(d) &&
            /dateInput|xh-date-input|DateInput/.test(d.rawId + d.variant) &&
            /^(text\.inset(Start|End)|glyphs\.inset(Start|End)|edges\.(iconToText|iconToGlyph|textToIcon|rightGaps\[\d+\]|(left|right)\[\d+\]\.(x|btn\.x)))$/.test(
                d.path
            )
    },
    {
        name: 'A2. Mobile edge icon buttons: box-tall tap area, box height 36 (accepted)',
        test: d =>
            isMobile(d) &&
            /^(edges\.(left|right)\[\d+\]\.(x|btn\.(w|x|h|dy))|box\.h|rect\.h|text\.inset(Start|End)|edges\.(textToIcon|rightEdgeToIcon))$/.test(
                d.path
            ) &&
            /xh-text-input|textInput|TextInput|searchInput|xh-search-input|dateInput|xh-date-input/.test(
                d.rawId + d.variant
            )
    },
    {
        name: 'D1. Desktop NumberInput: width/flex on the root - width: 100% fills, root rect matches the box',
        test: d =>
            !isMobile(d) &&
            /numberInput|xh-number-input/.test(d.rawId) &&
            /^(rect\.w|box\.w|text\.fieldRect\.w)$/.test(d.path)
    },
    {
        name: 'A6. Mobile box cursor matches desktop: text, default (Select), not-allowed (disabled)',
        test: d => isMobile(d) && d.path === 'box.cursor'
    },
    {
        name: 'A7. Mobile disabled TextArea fades its text color (box stays opaque)',
        test: d =>
            isMobile(d) &&
            /textArea|xh-text-area|TextArea/.test(d.rawId + d.variant) &&
            /^(text|glyphs)\.color$/.test(d.path)
    }
];
