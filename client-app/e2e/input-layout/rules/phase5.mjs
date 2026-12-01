// Expected changes for phase 5: input width and FormField layout. Base: phase5-ref (PR 4 tree with
// the Select edge fixes, in Inter). Every sized input's root takes its layout props and `style`,
// and its inner layers fill it. The default width is CSS: 100%, or 200px (--xh-input-natural-width) in a
// toolbar or panel header. FormField's slot resets it to 100%. Roots are flex, TextArea block.
const isMobile = d => /^m-/.test(d.variant);
const where = d => `${d.variant} ${d.rawId}`;

/** Paths a width change moves: widths, fill flags, right-side insets and edge positions. */
const WIDTH =
    /^(unpainted\.w|rect\.w|box\.w|root\.(w|width|flex|minWidth|xInHost)|boxW|boxFillsRoot|rootFillsHost|outer\.(w|h|cls)|formField\.w|labelW|text\.(fieldRect\.(w|x)|insetEnd)|glyphs\.(insetEnd|w)|edges\.(textToIcon|rightEdgeToIcon|rightGaps\[\d+\]|(right|mid|outside)\[\d+\]\.(x|w|btn\.(x|w)|xFromBoxRight)))$/;
const HEIGHT = /^(rect\.h|box\.h|root\.h|outer\.h|text\.fieldRect\.h)$/;

// Contexts, by sizing-page id (sz.<ctx>.<input>), Hosts testId, or demo context path.
const FILL_CTX = /sz\.(block|hbox-label|vbox-stretch)\.|^(hbox-|vbox-|grid-cell|table-cell)/;
const ROW_CTX = /sz\.(tbar|tbar-compact|header)\.|panel-header|tbar|toolbar|In a Toolbar/i;
const FF_CTX = /sz\.ff-|(^| )ff-(stacked|inline)|dialog-body|dialog-real|ff:|In a Form|FormField/;
const PROPS_CTX = /sz\.(width-120|flex-1|minWidth-300)\.|^hbox-(flex|fixed|shrink|shared)/;
const TEXT_CTX = /sz\.running-text\.|^(inline-text|align-|nowrap|font-|line-height)/;

export default [
    {
        name: '1. Desktop: sized inputs fill a block, a bare hbox and a stretching vbox',
        test: d => !isMobile(d) && FILL_CTX.test(d.rawId) && WIDTH.test(d.path)
    },
    {
        name: '2. Toolbar and panel header: 200px row token; TextArea and CodeInput 300 -> 200, Picker and IconPicker size to content',
        test: d => !isMobile(d) && ROW_CTX.test(where(d)) && WIDTH.test(d.path)
    },
    {
        name: '3. FormField: DateInput fills; TextArea and CodeInput are 100px tall in a field',
        test: d =>
            FF_CTX.test(where(d)) &&
            (WIDTH.test(d.path) ||
                (/textArea|codeInput|xh-text-area|xh-code-input/i.test(where(d)) &&
                    HEIGHT.test(d.path)))
    },
    {
        name: '4. Minimal FormField: every fill input fills the field',
        test: d => /ff-minimal/.test(d.rawId) && (WIDTH.test(d.path) || HEIGHT.test(d.path))
    },
    {
        name: '5. Explicit props: flex, minWidth and width work on every input, on its root',
        test: d => PROPS_CTX.test(d.rawId) && WIDTH.test(d.path)
    },
    {
        name: '6. Running text: roots are block-level (break the line, ignore text-align, no baseline gap)',
        test: d =>
            /^(root\.display|baseline\.)/.test(d.path) ||
            (TEXT_CTX.test(d.rawId) && (WIDTH.test(d.path) || HEIGHT.test(d.path)))
    },
    {
        name: '7. Mobile: inputs in a toolbar or panel header take 200px',
        test: d => isMobile(d) && /sz\.(tbar|header)\./.test(d.rawId) && WIDTH.test(d.path)
    },
    {
        name: '8. CodeInput search field loses its overflow-hidden wrapper frame',
        test: d => /code-?input|jsonInput/i.test(where(d)) && /^(box\.|layers|edges\.)/.test(d.path)
    },
    {
        name: '7b. Mobile: inputs in a bare hbox fill the space beside the label, as on desktop',
        test: d => isMobile(d) && /sz\.hbox-label\./.test(d.rawId) && WIDTH.test(d.path)
    },
    {
        name: 'G. Grid DateInput editor fills its cell (accepted)',
        test: d => /grid-editor\.dateInput/.test(d.rawId) && WIDTH.test(d.path)
    },
    {
        name: 'P. Picker menus: at least the trigger width, widening to fit the options (matchTargetWidth min)',
        test: d => /^popover\.(rect\.w|content\.(row|filter|footer)\.w)$/.test(d.path)
    },
    {
        name: 'D. Demo pages: fill inputs fill their demo frame or playground',
        test: d =>
            !isMobile(d) &&
            /^d-(textInput|textArea|numberInput|dateInput|select|picker|iconPicker|toggles|radioInput|form|toolbarForms|groupingChooser|dateRangePicker|filterChooser|gridFindField|storeFilterField|gridStandard|theme)-/.test(
                d.variant
            ) &&
            WIDTH.test(d.path)
    },
    {
        name: 'L. Lab cells and other shrink-to-fit parents: a fill input takes its intrinsic width (pending hr)',
        test: d =>
            !isMobile(d) &&
            (/-lab-|^i-d-inputLab|^d-retint/.test(d.variant) ||
                /^(overflow-hidden|scale-90)\./.test(d.rawId)) &&
            WIDTH.test(d.path)
    }
];
