// Expected changes for phase 7: input size and row context. Base: phase7-ref2 (PR 6 tree with the
// phase 7 lab coverage, Studio, Inter). An input's size is one class on its root that sets the
// input tokens. Toolbars and panel headers pass a size through context, and grid editors read the
// cell's own padding and font. Rules follow section 8 of pr7/design.md as amended by Revision 3:
// compact items are 24px in 28px compact toolbars and headers, with one 11.7px compact font and
// the compact button padding. Mobile stays at one size, so no rule matches a mobile variant.
const isMobile = d => /^(m-|i-m-|c-m-)/.test(d.variant);
const where = d => `${d.variant} ${d.rawId}`;

// Contexts, by lab density, sizing-page id (sz.<ctx>.<input>), Hosts id or demo context path.
const COMPACT =
    /\.(compact|sizeCompact)\.|tbar-compact|panel-header-compact|In a Toolbar \/ Compact|\/ compact( |$)/;
// Contexts where an input takes its natural width today (200px in phase7-ref).
const NATURAL =
    /sz\.(hbox-label|tbar|tbar-compact|header|ff-hbox|div-hbox|inline-flex|table-cell)\.|\.(tbar|compact|compactStd)\.|In a Toolbar|tbar \/ ff:/;
// The same, by Hosts id, and the demo rows (a flex row, so an input without a width takes its
// natural width there).
const NATURAL_ID =
    /^(vbox-start|panel-header|font-|line-height|overflow-hidden|scale-90|table-cell|flex-row-wrapped|tbar-)/;
const DEMO_ROW = d =>
    /^d-\w+-(light|dark) \/ (rest|disabled)$/.test(d.variant) &&
    /^(Playground|Variants) /.test(d.rawId);
const natural = d => NATURAL.test(where(d)) || NATURAL_ID.test(d.rawId) || DEMO_ROW(d);
const TRIGGER =
    /picker|groupingChooser|grouping-chooser|xh-icon-picker|date-range-picker|dateRangePicker/i;
const SELECT = /select|xh-select/i;
const GRID_EDITOR = /^(g-(light|dark)-layout|i-d-grid-(light|dark)|d-inlineEditing-)/;

// Path groups.
const WIDTH =
    /^(host\.(w|innerW)|formField\.w|menuW|triggerW|inputW|btnOverflow|unpainted\.w|rect\.w|box\.w|root\.(w|width|flex|minWidth|xInHost)|boxW|boxFillsRoot|rootFillsHost|outer\.w|text\.(fieldRect\.(w|x)|insetEnd|w)|glyphs\.(insetEnd|w)|edges\.(textToIcon|rightEdgeToIcon|rightGaps\[\d+\]|(right|mid|outside)\[\d+\]\.(x|w|btn\.(x|w)|xFromBoxRight)))$/;
const HEIGHT = /^(rect\.h|box\.h|root\.h|outer\.h|unpainted\.h|text\.fieldRect\.h)$/;
const INSET =
    /^(text\.(insetStart|insetEnd|fieldRect\.(x|w)|padding|w)|glyphs\.(insetStart|insetEnd|w)|edges\.(leftEdgeToIcon|rightEdgeToIcon|iconToText|textToIcon|iconToGlyph|(left|right)Gaps\[\d+\]|(left|right|mid)\[\d+\]\.(x|textInset|btn\.(x|w))))$/;
const FONT =
    /^(text\.(fontSize|lineHeight|w)|glyphs\.(fontSize|w|dyCenter)|edges\.(left|right|mid|outside)\[\d+\]\.(fontSize|w|h|dyCenter|topInset|bottomInset|text|btn\.(h|w|dy)))$/;
const EDGE_FIT =
    /^edges\.(left|right|mid)\[\d+\]\.(h|w|dyCenter|topInset|bottomInset|btn\.(h|w|dy|x))$/;
const GEOM = p => WIDTH.test(p) || HEIGHT.test(p) || INSET.test(p) || FONT.test(p);
const ICON_PAINT = /^edges\.(left|right|mid)\[\d+\]\.(color|opacity|btn\.opacity)$/;
const POPOVER = /^(popover\.|popoverOpen$)/;
// Checkbox, Switch and Radio indicators and their label gap.
const INDICATOR =
    /^(indicators\[\d+\]\.(w|h|x|y|radius|after\.(w|h|left|transform)|before\.(w|h|left|transform))|text\.(gapFromIndicator|x))$/;
// Row button blocks (row-buttons and hosts-header tasks): compact keys, and std keys as a guard.
const BUTTONS = d => /\/ buttons$/.test(d.variant);
// A standalone compact button changes only in a non-13px parent.
const COMPACT_KEY =
    /^(compact:|dash-compact:|dock-compact:|tbar-compact:|btn:button-compact-font-|panel-header-compact)/;

export default [
    {
        name: 'B. Compact items (Revision 3): 20 -> 24px, 11.7px font, compact insets and padding; inline icons lose the 0.6 opacity',
        test: d =>
            !isMobile(d) &&
            !BUTTONS(d) &&
            COMPACT.test(where(d)) &&
            (GEOM(d.path) || ICON_PAINT.test(d.path) || INDICATOR.test(d.path))
    },
    {
        name: 'B15. Compact row buttons and bars: buttons 24px with compact padding, 11.7px font and icons; bars 28px with 2px clear',
        test: d => BUTTONS(d) && COMPACT_KEY.test(d.rawId)
    },
    {
        name: 'B15b. Standalone compact button with icon and text: icon-to-text gap 6 -> 4px',
        test: d =>
            BUTTONS(d) &&
            /^btn:button-compact\.iconText$/.test(d.rawId) &&
            /^(iconGap|rect\.w)$/.test(d.path)
    },
    {
        name: '6. Triggers in a larger or smaller parent: font follows the parent, not 13px',
        test: d =>
            /^(font-|line-height)/.test(d.rawId) &&
            TRIGGER.test(d.rawId) &&
            (FONT.test(d.path) || INSET.test(d.path) || WIDTH.test(d.path))
    },
    {
        name: '7. Pickers and IconPickers in a compact toolbar or header: compact popover',
        test: d =>
            COMPACT.test(where(d)) &&
            /picker/i.test(where(d)) &&
            (POPOVER.test(d.path) || /^(itemH|itemPadding|menuW)$/.test(d.path))
    },
    {
        name: '8. Natural width: 200px -> 160px standard, scaled by the font when compact, in rows with no width or flex',
        test: d => !isMobile(d) && natural(d) && WIDTH.test(d.path)
    },
    {
        name: '9. Large triggers: stay 38px; font 1.2em -> 15.6px (same at a 13px parent), insets from the large button padding to 10px',
        test: d =>
            TRIGGER.test(where(d)) &&
            /large/i.test(where(d)) &&
            (FONT.test(d.path) ||
                INSET.test(d.path) ||
                WIDTH.test(d.path) ||
                // Large buttons use a fixed large font, so outlined large triggers are 38px.
                (HEIGHT.test(d.path) && d.b === 38))
    },
    {
        name: '10. GridFindField controls, standard context: stacked buttons 10 -> 15px, count font 10.4 -> 13px',
        test: d =>
            /^d-gridFindField(Query|Controls)?-/.test(d.variant) &&
            !COMPACT.test(where(d)) &&
            !/^compact\./.test(d.rawId) &&
            (/^(edges\.|buttons\[|controls\.|countFont)/.test(d.path) || INSET.test(d.path))
    },
    {
        name: '11. Grid editors: edge icons inset by the cell padding, text may move ~1px, offsets may close',
        test: d =>
            (GRID_EDITOR.test(d.variant) || /^sz\.grid-editor\./.test(d.rawId)) &&
            /^(text\.|glyphs\.|edges\.|editorText|delta|clip\.|refText)/.test(d.path)
    },
    {
        name: '12. Select: editor Selects fit their height from the shared rule; edge buttons fill the box',
        test: d =>
            !isMobile(d) &&
            SELECT.test(where(d)) &&
            ((GRID_EDITOR.test(d.variant) && GEOM(d.path)) ||
                // A larger parent font no longer grows the Select (33 -> 30px at 18px).
                (/^font-/.test(d.rawId) && HEIGHT.test(d.path)) ||
                EDGE_FIT.test(d.path) ||
                /^glyphs\.dyCenter$/.test(d.path))
    },
    {
        name: '13. LoginPanel: inputs 36 -> 38px, text 13 -> 15.6px, insets 8 -> 10px',
        test: d => /^d-login-/.test(d.variant) && (GEOM(d.path) || /^text\.fontSize$/.test(d.path))
    },
    {
        // Triggers already honor `size` in compact and large (phase7-ref2), so rules B, 7 and 9
        // cover their cells. Every other input ignores `size` until PR 7.
        name: '14. New lab coverage: explicit compact and large cells, and standard in a compact bar, take their size',
        test: d =>
            /^(d-lab|i-d-inputLab|f-lab)/.test(d.variant) &&
            /\.(sizeCompact|sizeLarge|compactStd)\./.test(d.rawId) &&
            !/^(picker|pickerClear|pickerMany|iconPicker|groupingChooser|groupingChooserIcon|dateRangePicker|dateRangePickerSteps)\.(sizeCompact|sizeLarge)\./.test(
                d.rawId
            )
    },
    {
        name: '16. Grid Date editor: Escape with the calendar open closes only the calendar',
        test: d => /dateCalendar/.test(d.rawId) && /escape/i.test(d.path)
    },
    {
        name: 'K. Keyboard walks: focused buttons gain the xh-button--compact class (bookkeeping only)',
        test: d =>
            /^k-/.test(d.variant) &&
            /(^|\.)desc$/.test(d.path) &&
            String(d.a).split(' ')[0] === String(d.b).split(' ')[0]
    },
    {
        name: 'N. Noise: the DateInput keyboard readout shows the day the run happened',
        test: d => d.path === 'readout' && /^Date \d{4}-/.test(String(d.a))
    },
    {
        name: 'E. Edge buttons and icons follow the input font, so they scale in a non-13px parent',
        test: d =>
            /^(font-|line-height)/.test(d.rawId) &&
            /^edges\.(left|right|mid)\[\d+\]\.(h|w|dyCenter|topInset|bottomInset|btn\.(h|w|dy|x))$/.test(
                d.path
            )
    },
    {
        name: 'HF. Header filter popover: compact header and toolbars take the compact spec, 24px items in 28px bars',
        test: d =>
            /^d-headerFilter-/.test(d.variant) &&
            !/(color|background|boxShadow|border|outline|opacity|cursor)/i.test(d.path)
    },
    {
        name: 'A. Artifact: after the compact geometry shift, the hover lands on a selectMulti chip remove button',
        test: d =>
            /^d-lab-(light|dark)-interact/.test(d.variant) &&
            /^selectMulti\.(compact|sizeCompact)\./.test(d.rawId) &&
            /^edges\.mid\[\d+\]\.btn\.background$/.test(d.path)
    },
    {
        name: '10b. GridFindField controls in a compact bar follow the compact spec (knock-on)',
        test: d => /^d-gridFindFieldControls-/.test(d.variant) && /^compact\./.test(d.rawId)
    },
    {
        name: 'M. Multi-select chips are centered; the toolbar line-height 1.2 is gone',
        test: d =>
            !isMobile(d) &&
            /selectMulti|xh-select/i.test(where(d)) &&
            /^(glyphs\.dyCenter|text\.lineHeight|edges\.mid\[\d+\]\.(dyCenter|topInset|bottomInset|h|btn\.dy))$/.test(
                d.path
            )
    },
    {
        name: 'SC. SegmentedControl and IntentInput follow size and the row; options use the control font, not 14px',
        test: d =>
            !isMobile(d) &&
            (/segmented|intent-?input/i.test(where(d)) ||
                // ToolbarForms' SegmentedControl measures as a bare 'input'.
                (/^d-toolbarForms-/.test(d.variant) && /\/ input( #\d+)?$/.test(d.rawId))) &&
            !/(color|background|boxShadow|border|outline|opacity|cursor)/i.test(d.path)
    },
    {
        name: 'FC. The FilterChooser popover takes the row size',
        test: d =>
            (/filterChooser|filter-chooser/i.test(where(d)) &&
                COMPACT.test(where(d)) &&
                (POPOVER.test(d.path) || GEOM(d.path))) ||
            (/^d-fcPopover-/.test(d.variant) && d.rawId === 'compact')
    },
    {
        name: 'CI. The CodeInput search field has a 225px shrinkable basis (400px full screen)',
        test: d =>
            (/code-?input|jsonInput/i.test(where(d)) && WIDTH.test(d.path)) ||
            (/^d-codeSearch/.test(d.variant) && /^(searchW|toolbarW)$/.test(d.path))
    },
    {
        name: 'P. The pickerMany popover equals its trigger (200px); the ref +10px was accidental',
        test: d =>
            /^d-lab-(light|dark)-popover/.test(d.variant) &&
            /^pickerMany\./.test(d.rawId) &&
            /^popover\.(rect\.w|content\.(row|filter)\.w)$/.test(d.path)
    },
    {
        name: 'G. DateInput lab cells and demo toolbar: the left icon is Icon.history(), not a calendar (glyph change, desktop and mobile)',
        test: d =>
            (/dateInputIcons\./.test(d.rawId) ||
                (/^d-dateInput-/.test(d.variant) &&
                    /^In a Toolbar \/ \w+ \/ tbar(-compact)? \/ xh-text-input #2$/.test(
                        d.rawId
                    ))) &&
            /^(edges\.left\[\d+\]\.(w|h|x|dyCenter|kind)|edges\.(leftEdgeToIcon|iconToText|iconToGlyph|textToIcon|leftGaps\[\d+\])|text\.(insetStart|insetEnd|fieldRect\.(x|w))|glyphs\.(insetStart|insetEnd|w))$/.test(
                d.path
            )
    },
    {
        name: 'FD. Desktop FeedbackDialog: the text area loses its 2px bottom margin',
        test: d =>
            /^d-feedbackDialog-/.test(d.variant) &&
            // The dialog re-centers by 1px once the margin goes.
            /^(gap|marginBottom|textArea\.(h|y)|toolbar\.y)$/.test(d.path)
    },
    {
        name: 'GR. GroupingChooser rows: the Select is the row flex item, transparent at rest, with the input fill and ring on focus',
        test: d =>
            /^d-gcRows-/.test(d.variant) &&
            /^(select\.(background|boxShadow|h|w)|row\.(w|h)|removeOverflow)$/.test(d.path)
    },
    {
        name: 'D3. Desktop DateInput keeps its format width in every parent (140px date, 130px compact, 170px large)',
        test: d =>
            !isMobile(d) &&
            (/dateInput|date-input/i.test(where(d)) ||
                (/^d-forms?-/.test(d.variant) && /Date/.test(d.rawId))) &&
            (WIDTH.test(d.path) || INSET.test(d.path))
    },
    {
        name: 'CT. CodeInput search toolbar is a compact toolbar: its search field and buttons take the compact spec (24px, 11.7px)',
        test: d =>
            (/^d-codeSearch/.test(d.variant) && d.path === 'searchH') ||
            (/^code-search-/.test(d.rawId) &&
                /^(box\.h|glyphs\.dyCenter|edges\.(left|right|mid)\[\d+\]\.(h|w|dyCenter|topInset|bottomInset|btn\.(h|w|dy|x)))$/.test(
                    d.path
                ))
    },
    {
        name: 'CD. Disabled CodeInput: the disabled fill and not-allowed cursor, syntax colors kept',
        test: d =>
            /code-?input|jsonInput/i.test(where(d)) &&
            /disabled|Disabled/.test(where(d)) &&
            /^(box\.(background|cursor)|layers\[\d+\]\.(background|cursor)|text\.color|cursor)$/.test(
                d.path
            )
    },
    {
        name: 'B4. Compact panel and Dock headers: symmetric 5px end padding, so header items shift about 5px left',
        test: d =>
            BUTTONS(d) &&
            /^(compact:|dock-compact:|dash-compact:|panel-header-compact)/.test(d.rawId) &&
            /^(left|right)$/.test(d.path)
    },
    {
        name: '8b. Natural width knock-on: buttons after a narrower input in a standard toolbar move left',
        test: d => BUTTONS(d) && /^tbar-std:/.test(d.rawId) && /^(left|right)$/.test(d.path)
    }
];
