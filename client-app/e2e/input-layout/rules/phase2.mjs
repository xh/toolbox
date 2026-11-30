// Expected changes for phase 2 (shared InputGroup, box on the container, no JS measuring).
const isValidation = d =>
    /\.(invalid|warning|info)$/.test(d.rawId) || /Invalid|ff-minimal|validation/.test(d.rawId);
const num = v => typeof v === 'number';

export default [
    {
        name: '1. Bookkeeping: the native field is no longer the box (field rect and padding inside the box)',
        test: d =>
            /^text\.(fieldRect\.(x|w|h)|padding|lineHeight)$/.test(d.path) ||
            /^layers/.test(d.path) ||
            /^popover\.content\.filter\.(lineHeight|padding|w)$/.test(d.path)
    },
    {
        name: 'H. Harness: icon buttons inside the box now read as buttons (the box contains them)',
        test: d =>
            /^edges\.(left|right|mid|outside)\[\d+\]\.kind$/.test(d.path) &&
            d.a === 'icon' &&
            d.b === 'button'
    },
    {
        name: '2b. Left icon is as wide as its glyph, and text after it moves by the difference',
        test: d =>
            /^(edges\.left\[\d+\]\.w|text\.insetStart|glyphs\.insetStart|edges\.(iconToText|iconToGlyph)|box\.w|rect\.w)$/.test(
                d.path
            ) &&
            num(d.a) &&
            num(d.b) &&
            Math.abs(d.a - d.b) < 6
    },
    {
        name: '2. Text after a left icon moves by glyph width minus 1em (< 2px)',
        test: d =>
            /^(text\.insetStart|glyphs\.insetStart|edges\.(iconToText|iconToGlyph))$/.test(
                d.path
            ) &&
            num(d.a) &&
            num(d.b) &&
            Math.abs(d.a - d.b) < 2
    },
    {
        name: '3. Right-edge text end moves up to 0.4px (clientWidth rounding gone)',
        test: d =>
            /^(text\.insetEnd|glyphs\.insetEnd|edges\.textToIcon|glyphs\.w|text\.w)$/.test(
                d.path
            ) &&
            num(d.a) &&
            num(d.b) &&
            Math.abs(d.a - d.b) <= 0.41
    },
    {
        name: '4. Validation border on the box (box size within 2px)',
        test: d =>
            isValidation(d) &&
            (/^box\.(w|h)$|^rect\.(w|h)$/.test(d.path)
                ? num(d.a) && num(d.b) && Math.abs(d.a - d.b) <= 2
                : /^box\.border$/.test(d.path))
    },
    {
        name: 'B. Validation states: edge content 1px inward, text buttons 2px shorter (interim until phase 6)',
        test: d =>
            isValidation(d) &&
            /^(edges\.(leftEdgeToIcon|rightEdgeToIcon|textToIcon|iconToText|iconToGlyph|leftGaps|rightGaps)|edges\.(left|right|mid)\[\d+\]\.(x|h|w|topInset|bottomInset|dyCenter|btn\.(x|h|w|dy))|text\.inset(Start|End)|glyphs\.(inset(Start|End)|dyCenter)|box\.(w|h)|rect\.(w|h)|text\.fieldRect\.(x|w))$/.test(
                d.path
            )
    },
    {
        name: 'C/D. Select value recentred vertically, multi chips +0.3px (accepted)',
        test: d =>
            /xh-select|select|filterChooser|filter-chooser/i.test(d.rawId + d.variant) &&
            (/^glyphs\.dyCenter$/.test(d.path) ||
                /^edges\.(right|mid)\[\d+\]\.(btn\.)?(h|dy|dyCenter)$/.test(d.path)) &&
            typeof d.a === 'number' &&
            typeof d.b === 'number' &&
            Math.abs(d.a - d.b) <= 1.01
    },
    {
        name: 'E. DateInput width +0.38px, right icon follows (accepted)',
        test: d =>
            /date-input|dateInput/.test(d.rawId + d.variant) &&
            /^(box\.w|rect\.w|text\.fieldRect\.w|edges\.right\[\d+\]\.(x|btn\.x)|edges\.textToIcon|text\.insetEnd)$/.test(
                d.path
            ) &&
            typeof d.a === 'number' &&
            typeof d.b === 'number' &&
            Math.abs(d.a - d.b) <= 1.3
    },
    {
        name: 'S. Hosts scale(0.9): right-edge spacing now scales correctly (old JS padding fix, accepted)',
        test: d =>
            /^scale-90\./.test(d.rawId) &&
            /^(edges\.(textToIcon|right\[\d+\]\.x)|text\.insetEnd)$/.test(d.path)
    },
    {
        name: '5. Dark disabled/empty placeholder uses the disabled text color',
        test: d => /^text\.placeholderColor$/.test(d.path) && /dark/.test(d.variant)
    },
    {
        name: '6. Hosts: Select ignores parent line-height and text-align',
        test: d =>
            /line-height-2\.select|align-(right|center)\.select|font-(18|11)\.select/.test(
                d.rawId
            ) && /^(box\.h|rect\.h|glyphs\.|text\.inset|edges\.)/.test(d.path)
    }
];
