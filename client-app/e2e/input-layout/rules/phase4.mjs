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
    }
];
