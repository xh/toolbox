// Expected changes for phase 1b (shared "as input" button modifier on the four triggers).
const LAB_TRIGGERS =
    /^(picker|pickerClear|iconPicker|groupingChooser|groupingChooserIcon|dateRangePicker|dateRangePickerSteps)$/;
const PAGE_TRIGGER = /xh-(picker|icon-picker|grouping-chooser|date-range-picker)( #\d+)?$/;

const isTrigger = d => LAB_TRIGGERS.test(d.row) || PAGE_TRIGGER.test(d.rawId);
const kind = d => {
    const s = `${d.row} ${d.rawId}`;
    if (/iconPicker|icon-picker/.test(s)) return 'iconPicker';
    if (/picker|xh-picker/i.test(s) && !/dateRange|date-range/.test(s)) return 'picker';
    if (/groupingChooser|grouping-chooser/.test(s)) return 'groupingChooser';
    if (/dateRange|date-range/.test(s)) return 'dateRangePicker';
    return null;
};
const isIntent = d => /^intent-/.test(d.cell || '');
// Compact means the lab's compact density or a compact toolbar. A page's "compact" rail variant
// only sets `compact` on some inputs, so it does not count by itself.
const isCompact = d => d.density === 'compact' || /tbar-compact/.test(d.rawId);
const PAINT = /^(box\.(background|boxShadow)|layers)/;
const INSET =
    /^(text\.inset(Start|End)|glyphs\.inset(Start|End)|edges\.(leftEdgeToIcon|rightEdgeToIcon|iconToText|textToIcon|iconToGlyph|left\[\d+\]\.x|right\[\d+\]\.x|outside\[\d+\]\.(x|xFromBoxRight))|glyphs\.w|text\.w|box\.w|rect\.w|glyphs\.dyCenter)$/;
const ICON_COLOR = /^edges\.(left|right|mid)\[\d+\]\.color$/;

export default [
    {
        name: '1. Hover edge on no-intent triggers',
        test: d =>
            isTrigger(d) && d.state === 'hover' && !isIntent(d) && /^box\.boxShadow$/.test(d.path)
    },
    {
        name: '2. Open fill kept after the pointer leaves (Picker, IconPicker, GroupingChooser)',
        test: d =>
            isTrigger(d) &&
            d.state === 'open-parked' &&
            !isIntent(d) &&
            kind(d) !== 'dateRangePicker' &&
            /^box\.background$/.test(d.path)
    },
    {
        name: '3. Intent styling on IconPicker, DateRangePicker, GroupingChooser',
        test: d =>
            isTrigger(d) &&
            isIntent(d) &&
            kind(d) !== 'picker' &&
            (PAINT.test(d.path) || ICON_COLOR.test(d.path) || /^(glyphs|text)\.color$/.test(d.path))
    },
    {
        name: '4. Std side insets 10 -> 8 (Picker, IconPicker, DateRangePicker)',
        test: d =>
            isTrigger(d) && !isCompact(d) && kind(d) !== 'groupingChooser' && INSET.test(d.path)
    },
    {
        name: '7. Grid Select editor text 2px left',
        test: d =>
            /d-inlineEditing/.test(d.variant) &&
            /xh-select/.test(d.rawId) &&
            /^(glyphs\.inset(Start|End)|text\.inset(Start|End)|glyphs\.w|edges\.)/.test(d.path)
    },
    {
        name: 'A. DateRangePicker in a compact toolbar takes the toolbar input tokens (accepted)',
        test: d => kind(d) === 'dateRangePicker' && isCompact(d) && INSET.test(d.path)
    },
    {
        name: 'B. Picker intent open fill wins over hover (accepted)',
        test: d =>
            kind(d) === 'picker' &&
            isIntent(d) &&
            /^open/.test(d.state) &&
            /^box\.background$/.test(d.path)
    },
    {
        name: 'D. Compact Picker/IconPicker popover keeps the standard font, taller option rows (intended)',
        test: d =>
            (kind(d) === 'picker' || kind(d) === 'iconPicker') &&
            isCompact(d) &&
            /^popover\.rect\.(w|h)$/.test(d.path) &&
            !(d.path === 'popover.rect.w' && d.b === 274)
    },
    {
        name: 'H. Harness: DateRangePicker step buttons now recorded as buttons (not a change)',
        test: d =>
            /^edges\.outside\[\d+\]\.kind$/.test(d.path) && d.a === 'icon' && d.b === 'button'
    },
    {
        name: '5. IconPicker chevron muted',
        test: d => kind(d) === 'iconPicker' && ICON_COLOR.test(d.path)
    }
];
