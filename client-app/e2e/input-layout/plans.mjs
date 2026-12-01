// Hover/open plans and keyboard plans for the runner. Tasks embed a plan with `__PLAN_<name>__`;
// keyboard plans carry their page URL. Edit here - the runner reads this module on every run.
const DESKTOP_ROWS = [
    'textInput',
    'textInputIcons',
    'textInputRightBtn',
    'numberInput',
    'numberInputIcons',
    'textArea',
    'dateInput',
    'dateInputIcons',
    'select',
    'selectIcons',
    'selectMulti',
    'picker',
    'pickerClear',
    'iconPicker',
    'groupingChooser',
    'groupingChooserIcon',
    'dateRangePicker',
    'dateRangePickerSteps',
    'checkbox',
    'switchInput',
    'radioInput'
];
const MOBILE_ROWS = [
    'textInput',
    'textInputIcons',
    'searchInput',
    'numberInput',
    'textArea',
    'dateInput',
    'dateInputIcons',
    'select',
    'selectFilter',
    'checkbox',
    'switchInput'
];
const TRIGGERS = ['picker', 'iconPicker', 'groupingChooser', 'dateRangePicker'];
const INTENT_STATES = [
    'rest',
    'intent-primary',
    'intent-success',
    'intent-warning',
    'intent-danger'
];

// Desktop lab: hover every row's rest cell and every trigger intent, std and compact. Open each
// trigger state: std with an extra reading after the pointer moves away (openParked), compact once.
const labInteract = [];
for (const d of ['std', 'compact']) {
    for (const r of DESKTOP_ROWS) labInteract.push({op: 'hover', id: `${r}.${d}.rest`});
    for (const t of TRIGGERS)
        for (const s of INTENT_STATES.slice(1))
            labInteract.push({op: 'hover', id: `${t}.${d}.${s}`});
}
for (const d of ['std', 'compact'])
    for (const t of TRIGGERS)
        for (const s of INTENT_STATES)
            labInteract.push({op: d === 'std' ? 'openParked' : 'open', id: `${t}.${d}.${s}`});

// Re-tint pass: the four triggers' hover and open, std, every intent state.
const labRetint = [];
for (const t of TRIGGERS)
    for (const s of INTENT_STATES)
        labRetint.push({op: 'hover', id: `${t}.std.${s}`}, {op: 'openParked', id: `${t}.std.${s}`});

// Mobile lab: hover means little on touch, but the box has :hover rules - record rest cells.
const mobileInteract = [
    ...MOBILE_ROWS.map(r => ({op: 'hover', id: `${r}.std.rest`})),
    // Open the inputs that show a picker on mobile, as they move onto the shared box.
    ...['select', 'selectFilter', 'dateInput'].map(r => ({op: 'open', id: `${r}.std.rest`}))
];

// Explicit size cells (lab densities sizeCompact, sizeLarge and compactStd): hover and open every
// state.
const SIZED_ROWS = [
    'picker',
    'pickerClear',
    'iconPicker',
    'groupingChooser',
    'groupingChooserIcon',
    'dateRangePicker',
    'dateRangePickerSteps'
];
const labSize = [];
for (const d of ['sizeCompact', 'sizeLarge', 'compactStd']) {
    for (const r of SIZED_ROWS)
        for (const s of INTENT_STATES) labSize.push({op: 'hover', id: `${r}.${d}.${s}`});
    for (const t of TRIGGERS)
        for (const s of INTENT_STATES) labSize.push({op: 'openParked', id: `${t}.${d}.${s}`});
}

// Targeted re-measure: compact IconPicker hover and open (subset of lab-interact).
const labIconPickerCompact = [
    ...INTENT_STATES.map(s => ({op: 'hover', id: `iconPicker.compact.${s}`})),
    ...INTENT_STATES.map(s => ({op: 'open', id: `iconPicker.compact.${s}`}))
];

// Popover content check: open Picker and IconPicker, std and compact.
const labPopover = ['picker', 'pickerMany', 'iconPicker'].flatMap(t =>
    ['std', 'compact', 'sizeCompact', 'sizeLarge', 'compactStd'].map(d => ({
        op: 'open',
        id: `${t}.${d}.rest`
    }))
);

export const PLANS = {
    'lab-interact': labInteract,
    'lab-retint': labRetint,
    'mobile-interact': mobileInteract,
    'lab-size': labSize,
    'lab-iconpicker-compact': labIconPickerCompact,
    'lab-popover': labPopover
};

//------------------
// Keyboard plans
//------------------
const PG = '.tbox-demo-playground__instance-body';
const pg = sel => `${PG} ${sel}`;

// Open / Escape / Space / Tab-inside checks shared by the four triggers.
const triggerOps = (name, trig) => [
    {label: `${name}.enter`, focus: pg(trig), key: 'Enter', target: PG},
    {label: `${name}.enter.escape`, key: 'Escape', target: PG},
    {label: `${name}.space`, key: 'Space', target: PG},
    {label: `${name}.space.tab`, key: 'Tab'},
    {label: `${name}.space.tab.escape`, key: 'Escape'},
    {label: `${name}.refocus.escape`, focus: pg(trig), key: 'Escape'}
];

export const KBD_PLANS = {
    // Lab: real Tab and Shift+Tab sequences, and keyboard vs mouse focus indicators.
    lab: {
        url: '/app/forms/inputLab',
        ops: [
            {label: 'tab.text', focus: 'textInput.std.rest', tabOrder: 60},
            {label: 'shifttab.text', focus: 'numberInput.std.rest', tabOrder: 25, shift: true},
            {label: 'tab.triggers', focus: 'picker.std.rest', tabOrder: 45},
            {label: 'tab.controls', focus: 'checkbox.std.rest', tabOrder: 12},
            {label: 'mouse.textInput', probe: 'textInput.std.rest', click: true},
            {label: 'mouse.textInput.tab', key: 'Tab'},
            {label: 'mouse.select', probe: 'select.std.rest', click: true},
            {label: 'mouse.select.escape', key: 'Escape'},
            {label: 'mouse.select.tab', key: 'Tab'},
            {label: 'mouse.picker', probe: 'picker.std.rest', click: true},
            {label: 'mouse.picker.escape', key: 'Escape'},
            {label: 'mouse.picker.tab', key: 'Tab'},
            {
                label: 'checkbox.space',
                focus: 'checkbox.std.rest',
                key: 'Space',
                target: 'checkbox.std.rest'
            },
            {
                label: 'switch.space',
                focus: 'switchInput.std.rest',
                key: 'Space',
                target: 'switchInput.std.rest'
            },
            {
                label: 'radio.right',
                focus: 'radioInput.std.rest',
                key: 'ArrowRight',
                target: 'radioInput.std.rest'
            },
            {label: 'radio.space', key: 'Space', target: 'radioInput.std.rest'},
            // Controls: Space on unchecked controls, arrows within a radio group, label clicks.
            {
                label: 'checkbox.unchecked.space',
                focus: 'checkbox.std.unchecked',
                key: 'Space',
                target: 'checkbox.std.unchecked'
            },
            {
                label: 'checkbox.indeterminate.space',
                focus: 'checkbox.std.indeterminate',
                key: 'Space',
                target: 'checkbox.std.indeterminate'
            },
            {
                label: 'switch.unchecked.space',
                focus: 'switchInput.std.unchecked',
                key: 'Space',
                target: 'switchInput.std.unchecked'
            },
            {
                label: 'radio.arrows.right',
                focus: 'radioInput.tbar.rest',
                key: 'ArrowRight',
                target: 'radioInput.tbar.rest'
            },
            {label: 'radio.arrows.left', key: 'ArrowLeft', target: 'radioInput.tbar.rest'},
            {label: 'radio.arrows.down', key: 'ArrowDown', target: 'radioInput.tbar.rest'},
            {label: 'radio.arrows.up', key: 'ArrowUp', target: 'radioInput.tbar.rest'},
            {label: 'radio.arrows.tab', key: 'Tab'},
            {
                label: 'checkbox.labelClick',
                probe: 'css:[data-il-id="checkbox.tbar.unchecked"] label',
                click: true,
                target: 'checkbox.tbar.unchecked'
            },
            {
                label: 'switch.labelClick',
                probe: 'css:[data-il-id="switchInput.tbar.unchecked"] label',
                click: true,
                target: 'switchInput.tbar.unchecked'
            },
            {
                label: 'radio.labelClick',
                probe: 'css:[data-il-id="radioInput.tbar.unchecked"] label:last-of-type',
                click: true,
                target: 'radioInput.tbar.unchecked'
            },
            // Press-to-focus: a press on the icon area focuses the input, but not when the input
            // is disabled, and a press on an edge button keeps focus on the button.
            {
                label: 'press.icon',
                focus: 'textInput.std.rest',
                probe: 'css:[data-il-id="textInputIcons.std.rest"] svg',
                click: true
            },
            {
                label: 'press.disabledIcon',
                focus: 'textInput.std.rest',
                probe: 'css:[data-il-id="textInputIcons.std.disabled"] svg',
                click: true
            },
            {
                label: 'press.edgeButton',
                focus: 'textInput.std.rest',
                probe: 'css:[data-il-id="textInputRightBtn.std.rest"] button',
                click: true
            }
        ]
    },
    hosts: {
        url: '/app/forms/inputLabHosts',
        ops: [{label: 'tab.hosts', focus: 'hbox-flex.textInput', tabOrder: 70}]
    },
    textInput: {
        url: '/app/forms/textInput',
        ops: [
            {label: 'type', focus: pg('input'), text: 'abc', target: PG},
            {label: 'type.enter', key: 'Enter', target: PG}
        ]
    },
    numberInput: {
        url: '/app/forms/numberInput',
        ops: [
            {label: 'up', focus: pg('input'), key: 'ArrowUp', target: PG},
            {label: 'shiftUp', key: 'Shift+ArrowUp', target: PG},
            {label: 'down', key: 'ArrowDown', target: PG},
            {label: 'enter', key: 'Enter', target: PG}
        ]
    },
    textArea: {
        url: '/app/forms/textArea',
        ops: [
            {label: 'type', focus: pg('textarea'), text: 'line1', target: PG},
            {label: 'type.enter', key: 'Enter', target: PG}
        ]
    },
    select: {
        url: '/app/forms/select',
        ops: [
            {label: 'down.open', focus: pg('input'), key: 'ArrowDown', target: PG},
            {label: 'down.next', key: 'ArrowDown', target: PG},
            {label: 'enter.pick', key: 'Enter', target: PG},
            {label: 'reopen', key: 'ArrowDown', target: PG},
            {label: 'escape', key: 'Escape', target: PG}
        ]
    },
    dateInput: {
        url: '/app/forms/dateInput',
        ops: [
            {label: 'down', focus: pg('input'), key: 'ArrowDown', target: PG},
            {label: 'enter', key: 'Enter', target: PG},
            {label: 'escape', key: 'Escape', target: PG},
            {label: 'tab', focus: pg('input'), key: 'Tab'},
            {label: 'tab.enter', key: 'Enter', target: PG},
            {label: 'tab.enter.escape', key: 'Escape', target: PG}
        ]
    },
    picker: {url: '/app/forms/picker', ops: triggerOps('picker', '.xh-picker__trigger')},
    iconPicker: {
        url: '/app/forms/iconPicker',
        ops: triggerOps('iconPicker', '.xh-icon-picker__trigger')
    },
    groupingChooser: {
        url: '/app/grids/groupingChooser',
        ops: triggerOps('groupingChooser', '.xh-grouping-chooser-button')
    },
    dateRangePicker: {
        url: '/app/components/dateRangePicker',
        ops: [
            ...triggerOps('dateRangePicker', '.xh-date-range-picker__trigger'),
            {
                label: 'dateRangePicker.right',
                focus: pg('.xh-date-range-picker__trigger'),
                key: 'ArrowRight',
                target: PG
            },
            {label: 'dateRangePicker.left', key: 'ArrowLeft', target: PG},
            {label: 'dateRangePicker.left2', key: 'ArrowLeft', target: PG}
        ]
    },
    inlineEditing: {
        url: '/app/grids/inlineEditing',
        ops: [
            {
                label: 'click.name',
                probe: '.ag-row[row-index="1"] .ag-cell[col-id="name"]',
                click: true
            },
            {label: 'enter.edit', key: 'Enter'},
            {label: 'tab.next', key: 'Tab'},
            {label: 'escape.cancel', key: 'Escape'},
            {label: 'enter.edit2', key: 'Enter'},
            {label: 'type', text: 'Zed'},
            {
                label: 'enter.commit',
                key: 'Enter',
                target: '.ag-row[row-index="1"] .ag-cell[col-id="name"]'
            }
        ]
    }
};
