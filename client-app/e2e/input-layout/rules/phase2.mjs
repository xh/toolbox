// Expected changes for phase 2 (shared InputGroup, box on the container, no JS measuring).
const isValidation = d =>
    /\.(invalid|warning|info)$/.test(d.rawId) || /Invalid|ff-minimal|validation/.test(d.rawId);
const num = v => typeof v === 'number';

export default [
    {
        name: '1. Bookkeeping: the native field is no longer the box (field rect and padding inside the box)',
        test: d =>
            /^text\.(fieldRect\.(x|w|h)|padding|lineHeight)$/.test(d.path) || /^layers/.test(d.path)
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
            /^(edges\.left\[\d+\]\.w|text\.insetStart|glyphs\.insetStart|edges\.(iconToText|iconToGlyph))$/.test(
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
        name: '5. Dark disabled/empty placeholder uses the disabled text color',
        test: d => /^text\.placeholderColor$/.test(d.path) && /dark/.test(d.variant)
    },
    {
        name: '6. Hosts: Select ignores parent line-height and text-align',
        test: d =>
            /line-height-2\.select|align-(right|center)\.select/.test(d.rawId) &&
            /^(box\.h|rect\.h|glyphs\.|text\.inset|edges\.)/.test(d.path)
    }
];
