// Expected changes for phase 4: Checkbox, SwitchInput and RadioInput on one shared Control, desktop
// and mobile. Base: p3-ctrl-ref (taken on input-layout-3 with the PR 1/2 review fixes).
const isMobile = d => /^m-/.test(d.variant);
const CONTROL =
    /checkbox|switchInput|radioInput|xh-check-box|xh-switch-input|xh-radio-input|xh-control|Checkbox|SwitchInput|RadioInput|Switch|Toggles/;
const isControl = d => CONTROL.test(d.rawId + ' ' + d.variant);
const isSeverity = d =>
    /\.(invalid|warning|info)$/.test(d.rawId) || /Invalid|ff-minimal|validation/.test(d.rawId);
const CONTROL_PATH = /^(indicators|text\.|rect\.(w|h)|mode)/;

export default [
    {
        name: 'D1/D2. Switch and Radio validation: an inset ring (Radio with the faint top shade), knob no longer shifts',
        test: d =>
            !isMobile(d) &&
            /switchInput|radioInput|xh-switch|xh-radio/i.test(d.rawId) &&
            isSeverity(d) &&
            CONTROL_PATH.test(d.path)
    },
    {
        name: 'D3. Controls bound to an invalid field outside a FormField show the validation ring',
        test: d =>
            !isMobile(d) && isControl(d) && /Invalid/.test(d.rawId) && CONTROL_PATH.test(d.path)
    },
    {
        name: 'D5. A switch in a grid cell keeps its size',
        test: d =>
            /inlineEditing/.test(d.variant) &&
            /col:(restricted|enabled)/.test(d.rawId) &&
            CONTROL_PATH.test(d.path)
    },
    {
        name: 'M. Mobile Checkbox/Switch on the shared Control: drawn sizes, check glyph, muted disabled fills, checked edge, rings, label gap',
        test: d => isMobile(d) && isControl(d) && CONTROL_PATH.test(d.path)
    },
    {
        name: 'B1. Indicator text color (not painted by anything)',
        test: d => /^indicators\[\d+\]\.color$/.test(d.path)
    },
    {
        name: 'B2. Switch track radius 28 -> 16 (fully round either way)',
        test: d =>
            /^indicators\[\d+\]\.radius$/.test(d.path) &&
            /28px/.test(String(d.a)) &&
            /16px/.test(String(d.b))
    },
    {
        name: 'B3. Toggles page FormField switch shows the D1 validation ring',
        test: d =>
            /d-toggles/.test(d.variant) &&
            /^indicators\[\d+\]\.(border|boxShadow|before|after)/.test(d.path)
    },
    {
        name: 'B4. Mobile Checkbox/Switch ids change with the new markup (missing + new)',
        test: d =>
            isMobile(d) &&
            d.path === '(input)' &&
            /xh-switch-input|xh-check-box|xh-control/.test(d.rawId)
    },
    {
        name: 'N1. Text buttons in an input edge take the icon gap (6 std / 4 compact) and the icon inset',
        test: d =>
            /textInputTextBtns|LogDisplay|log-display/.test(d.rawId + d.variant) &&
            /^(edges\.|text\.inset(Start|End)|text\.fieldRect\.(x|w)|glyphs\.|box\.w|rect\.w)/.test(
                d.path
            )
    },
    {
        name: 'N2. Label-less controls lose the trailing gap (root 8px narrower desktop, 10px mobile)',
        test: d =>
            isControl(d) &&
            /^rect\.w$/.test(d.path) &&
            typeof d.a === 'number' &&
            typeof d.b === 'number' &&
            [8, 10].some(n => Math.abs(d.a - d.b - n) < 0.6)
    },
    {
        name: 'T1. Mobile disabled text inputs fade the value by color alpha (50%), not opacity',
        test: d =>
            isMobile(d) &&
            /\.disabled$/.test(d.rawId) &&
            /textInput|numberInput|searchInput/.test(d.rawId) &&
            d.path === 'text.color' &&
            /\/ 0\.5\)$/.test(String(d.b))
    },
    {
        name: 'N3. Grid controls: indicator size follows the grid font size',
        test: d =>
            /inlineEditing/.test(d.variant) && isControl(d) && /^(indicators|rect\.)/.test(d.path)
    }
];
