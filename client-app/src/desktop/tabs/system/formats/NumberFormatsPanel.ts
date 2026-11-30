import {code, fragment, hbox, input, span} from '@xh/hoist/cmp/layout';
import type {HoistProps} from '@xh/hoist/core';
import {creates, hoistCmp} from '@xh/hoist/core';
import {segmentedControl, select} from '@xh/hoist/desktop/cmp/input';
import {numberInput, switchInput, textInput} from '@xh/hoist/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {lowerFirst, range} from 'lodash';
import type {ReactNode} from 'react';
import {wrapper, wrapperOption} from '../../../common/Wrapper';
import {NumberFormatsPanelModel} from './NumberFormatsPanelModel';
import {resultsPanel} from './ResultsPanel';
import './Formats.scss';

export const numberFormatsPanel = hoistCmp.factory({
    model: creates(NumberFormatsPanelModel),

    render({model}) {
        return wrapper({
            title: 'Format Numbers',
            icon: Icon.print(),
            description: [
                'Hoist provides a collection of number formatting functions in',
                '`@xh/hoist/format`. The main method is `fmtNumber` which provides several',
                'useful options. More specific methods delegate to `fmtNumber` and set useful',
                'defaults.',
                '',
                "`fmtNumber` formats digits with the browser's `Intl.NumberFormat`, fixed to",
                'the `en-US` locale, and adds options for precision, zero padding, signs,',
                'colors, and units.',
                '',
                'Pick a function and adjust its options at left to see how each value below is',
                'formatted. All Hoist formatting functions also support the `asHtml` option to',
                'produce a raw HTML string rather than a React element.',
                '',
                'In a grid column, prefer the matching text renderer, such as `numberTextRenderer`',
                'or `millionsTextRenderer`, as `Column.textRenderer`. It takes the same options, less',
                'those that need markup, such as `withSignGlyph` or a `colorSpec` with inline',
                'styles. It returns plain text, which AG Grid writes into the cell with no React',
                'component, so the grid renders and scrolls faster than with `numberRenderer`.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/system/formats/NumberFormatsPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$HR/format/README.md',
                    text: 'Formatting docs',
                    notes: 'Number, date, and misc formatting guide.'
                },
                {
                    url: '$HR/format/README.md#formatters-vs-renderers',
                    text: 'Text renderer factories',
                    notes: 'Text renderers for grid columns, and the options they take.'
                },
                {
                    url: '$HR/format/FormatNumber.ts',
                    notes: 'fmtNumber and the related number formatting functions.'
                },
                {
                    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat',
                    text: 'Intl.NumberFormat',
                    notes: 'The browser API that formats the digits.'
                }
            ],
            options: [
                wrapperOption({
                    label: 'Function',
                    control: select({
                        model,
                        bind: 'fnName',
                        width: 150,
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            'fmtNumber',
                            'fmtQuantity',
                            'fmtPrice',
                            'fmtPercent',
                            'fmtThousands',
                            'fmtMillions',
                            'fmtBillions'
                        ]
                    }),
                    info: gridFnInfo(model)
                }),
                wrapperOption({
                    omit: model.fnName !== 'fmtQuantity',
                    label: 'Use Millions',
                    propName: 'QuantityFormatOptions.useMillions',
                    control: switchInput({model, bind: 'useMillions'}),
                    info: 'Compact values >= 1 million into units of millions (m).'
                }),
                wrapperOption({
                    omit: model.fnName !== 'fmtQuantity',
                    label: 'Use Billions',
                    propName: 'QuantityFormatOptions.useBillions',
                    control: switchInput({model, bind: 'useBillions'}),
                    info: 'Compact values >= 1 billion into units of billions (b).'
                }),
                wrapperOption({
                    omit: model.fnName !== 'fmtQuantity',
                    label: 'Lossless',
                    propName: 'QuantityFormatOptions.lossless',
                    control: switchInput({model, bind: 'lossless'}),
                    info: 'Compact to m/b only when no precision is lost, else render the full value.'
                }),
                wrapperOption({
                    label: 'Color Spec',
                    propName: 'NumberFormatOptions.colorSpec',
                    control: segmentedControl({
                        model,
                        bind: 'colorSpec',
                        compact: true,
                        options: [
                            {value: true, label: 'true'},
                            {value: false, label: 'false'},
                            {value: 'custom', label: 'Custom'}
                        ]
                    }),
                    info: 'Color by sign, or set custom colors.'
                }),
                wrapperOption({
                    omit: model.colorSpec !== 'custom',
                    label: 'Custom Colors',
                    control: hbox({
                        alignItems: 'center',
                        gap: 4,
                        children: [
                            colorInput({bind: 'positiveColor', title: 'Positive'}),
                            colorInput({bind: 'negativeColor', title: 'Negative'}),
                            colorInput({bind: 'neutralColor', title: 'Neutral'})
                        ]
                    }),
                    info: 'Positive / negative / neutral.'
                }),
                wrapperOption({
                    label: 'Precision',
                    propName: 'NumberFormatOptions.precision',
                    control: select({
                        model,
                        bind: 'precision',
                        width: 100,
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            {label: 'null', value: -2},
                            {label: 'auto', value: -1},
                            ...range(0, 13)
                        ]
                    }),
                    info: `null for full precision, 'auto' to scale to the value, or fix it.`
                }),
                wrapperOption({
                    label: 'Zero Pad',
                    propName: 'NumberFormatOptions.zeroPad',
                    control: select({
                        model,
                        bind: 'zeroPad',
                        width: 100,
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: [
                            {label: 'unset', value: -2},
                            {label: 'false', value: -1},
                            {label: 'true', value: 0},
                            ...range(1, 12)
                        ]
                    }),
                    info: 'Pad to precision or a set length.'
                }),
                wrapperOption({
                    label: 'Ledger',
                    propName: 'NumberFormatOptions.ledger',
                    control: switchInput({model, bind: 'ledger'}),
                    info: 'Parenthesize negatives, ledger-style.'
                }),
                wrapperOption({
                    label: 'Force Ledger Align',
                    propName: 'NumberFormatOptions.forceLedgerAlign',
                    control: switchInput({model, bind: 'forceLedgerAlign'}),
                    info: 'Align mixed signs in ledger format.'
                }),
                wrapperOption({
                    label: 'With Commas',
                    propName: 'NumberFormatOptions.withCommas',
                    control: switchInput({model, bind: 'withCommas'}),
                    info: 'Comma thousands separator.'
                }),
                wrapperOption({
                    label: 'Omit 4-Digit Comma',
                    propName: 'NumberFormatOptions.omitFourDigitComma',
                    control: switchInput({model, bind: 'omitFourDigitComma'}),
                    info: 'Drop the comma in 4-digit integers.'
                }),
                wrapperOption({
                    label: 'With Plus Sign',
                    propName: 'NumberFormatOptions.withPlusSign',
                    control: switchInput({model, bind: 'withPlusSign'}),
                    info: 'Show a + on positive numbers.'
                }),
                wrapperOption({
                    label: 'With Sign Glyph',
                    propName: 'NumberFormatOptions.withSignGlyph',
                    control: switchInput({model, bind: 'withSignGlyph'}),
                    info: 'Up / down glyphs for sign.'
                }),
                wrapperOption({
                    label: 'Strict Zero',
                    propName: 'NumberFormatOptions.strictZero',
                    control: switchInput({model, bind: 'strictZero'}),
                    info: 'Keep the sign of near-zero values.'
                }),
                wrapperOption({
                    label: 'Label',
                    propName: 'NumberFormatOptions.label',
                    control: textInput({model, bind: 'label', commitOnChange: true, width: 90}),
                    info: 'Suffix text, typically units.'
                }),
                wrapperOption({
                    label: 'Prefix',
                    propName: 'NumberFormatOptions.prefix',
                    control: textInput({model, bind: 'prefix', commitOnChange: true, width: 90}),
                    info: 'Sits between sign and number, e.g. $.'
                }),
                wrapperOption({
                    label: 'Null Display',
                    propName: 'FormatOptions.nullDisplay',
                    control: textInput({
                        model,
                        bind: 'nullDisplay',
                        commitOnChange: true,
                        width: 90
                    }),
                    info: 'Custom return for null values.'
                }),
                wrapperOption({
                    label: 'Zero Display',
                    propName: 'NumberFormatOptions.zeroDisplay',
                    control: textInput({
                        model,
                        bind: 'zeroDisplay',
                        commitOnChange: true,
                        width: 90
                    }),
                    info: 'Custom return for 0 values.'
                })
            ],
            children: resultsPanel({
                tryItInput: customValueInput()
            })
        });
    }
});

// Names the factory to use for the selected function in a grid column: its text renderer, or its
// renderer when the options set need markup.
function gridFnInfo(model: NumberFormatsPanelModel): ReactNode {
    const baseName = lowerFirst(model.fnName.slice(3));
    return model.needsRenderer
        ? fragment('In a grid column, use ', code(`${baseName}Renderer`), ' for these options.')
        : fragment('In a grid column, use ', code(`${baseName}TextRenderer`), '.');
}

// Custom-value row for the results table: a left-aligned label paired with a right-aligned,
// commitOnChange numberInput so the prepopulated value reformats live as the user types.
// Receives its `bind` prop via cloneElement in ResultsPanel and forwards it to the input.
const customValueInput = hoistCmp.factory<HoistProps<NumberFormatsPanelModel> & {bind?: string}>(
    ({bind}) =>
        hbox({
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            width: '100%',
            children: [
                span({className: 'tbox-formats-tab__custom-label', children: 'Custom value:'}),
                numberInput({
                    bind,
                    commitOnChange: true,
                    selectOnFocus: true,
                    textAlign: 'right',
                    flex: 1
                })
            ]
        })
);

type ColorBind = 'positiveColor' | 'negativeColor' | 'neutralColor';

const colorInput = hoistCmp.factory<
    HoistProps<NumberFormatsPanelModel> & {bind: ColorBind; title: string}
>(({bind, title, model}) =>
    input({
        type: 'color',
        title,
        className: 'tbox-formats-color',
        value: model[bind],
        onChange: e => model.setBindable(bind, e.target.value)
    })
);
