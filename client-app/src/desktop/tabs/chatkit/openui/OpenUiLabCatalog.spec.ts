// The lab's catalog is the one place a component is added. These check that a component listed
// there reaches the model's prompt, which is what makes that a one-line change.
import {describe, expect, it} from 'vitest';
import {createOpenUiLabCatalog} from './OpenUiLabCatalog';

describe('createOpenUiLabCatalog', () => {
    const catalog = createOpenUiLabCatalog();

    it('teaches the model a signature for every component, with the stack as the root', () => {
        const {instructions} = catalog;
        [
            'Stack',
            'TabContainer',
            'Card',
            'Separator',
            'Markdown',
            'Callout',
            'Badge',
            'Icon',
            'StatCardStrip',
            'PropertyTable',
            'ProgressBar',
            'Grid',
            'Chart',
            'TreeMap',
            'RecordCard',
            'DataGrid',
            'TimeSeriesChart',
            'CategoryChart',
            'XYChart'
        ].forEach(name => expect(instructions).toContain(`${name}(`));
        expect(instructions).toContain('root = Stack(');
    });

    it('teaches the model a signature for the form, the button and every input', () => {
        const {instructions} = catalog;
        [
            'Form',
            'Button',
            'TextInput',
            'TextArea',
            'NumberInput',
            'Select',
            'DateInput',
            'Checkbox',
            'SwitchInput',
            'SegmentedControl',
            'RadioInput',
            'Slider'
        ].forEach(name => expect(instructions).toContain(`${name}(`));
    });

    it("offers the model the app's format presets, registered before the catalog", () => {
        // Toolbox registers its presets at startup, and the test setup does too.
        expect(catalog.instructions).toContain('"pnl"');
    });

    it('delivers UI as reply text only, with no catalog tools for the model to call', () => {
        expect(catalog.toToolSchemas()).toEqual([]);
    });
});
