import {grid} from '@xh/hoist/cmp/grid';
import {filler, span} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {select} from '@xh/hoist/cmp/input';
import type {PanelBannerSpec} from '@xh/hoist/desktop/cmp/panel';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {wrapperOption, wrapperOptionGroup} from '../../../desktop/common/Wrapper';
import {runButton, testPanel} from '../common/TestPanel';
import {PARITY_CASES} from './FormatterParityCases';
import {FormatterParityTestModel} from './FormatterParityTestModel';
import './FormatterParityTestPanel.scss';

export const formatterParityTestPanel = hoistCmp.factory({
    displayName: 'FormatterParityTestPanel',
    model: creates(FormatterParityTestModel),

    render({model}) {
        const {gridModel, diffGridModel, result} = model;
        return testPanel({
            title: 'Formatter Parity',
            icon: Icon.equals(),
            intro: INTRO,
            options: [
                wrapperOption({
                    label: 'Sizing mode',
                    propName: 'GridModel.sizingMode',
                    control: select({
                        model: gridModel.agGridModel,
                        bind: 'sizingMode',
                        width: 120,
                        enableFilter: false,
                        hideSelectedOptionCheck: true,
                        options: ['tiny', 'compact', 'standard', 'large']
                    })
                }),
                wrapperOptionGroup({
                    label: 'Actions',
                    children: runButton({
                        text: 'Run Probe',
                        width: '100%',
                        onClick: () => model.runProbeAsync()
                    })
                })
            ],
            bbar: [
                filler(),
                span({
                    className: 'xh-text-color-muted',
                    children: `${PARITY_CASES.length} cases x ${gridModel.store.count} rows`
                })
            ],
            banner: resultBanner(model),
            children: [
                grid({model: gridModel, ref: model.gridRef}),
                panel({
                    title: 'Differences',
                    icon: Icon.warning(),
                    compactHeader: true,
                    modelConfig: {side: 'bottom', defaultSize: 220},
                    children: grid({model: diffGridModel}),
                    omit: !result?.failedPairCount
                })
            ]
        });
    }
});

const INTRO = [
    'Compares each text renderer with the renderer it matches. Each column pair shows the same',
    'values twice: **R** through the renderer and **T** through the text renderer.',
    '',
    'The pairs cover the built-in number and date column specs, and each option of the number',
    'text renderers.',
    '',
    'Run Probe autosizes the grid, then compares each cell pair for:',
    '',
    '- Text',
    '- Sign class and color',
    '- Ledger placeholder',
    '- Alignment and width',
    '',
    'Autosize rounds each width to a whole pixel, so a pair can differ by 1px in width. Any other',
    'difference likely points to a bug in hoist-react.',
    '',
    'Run the probe in both themes and in each sizing mode.'
];

function resultBanner({result}: FormatterParityTestModel): PanelBannerSpec {
    if (!result) return null;

    const {pairCount, failedPairCount, sizingMode, darkTheme} = result,
        context = `${sizingMode} sizing, ${darkTheme ? 'dark' : 'light'} theme`;
    return failedPairCount
        ? {
              intent: 'danger',
              icon: Icon.warning(),
              message: `Fail: ${failedPairCount} of ${pairCount} cell pairs differ (${context}).`
          }
        : {
              intent: 'success',
              icon: Icon.check(),
              message: `Pass: all ${pairCount} cell pairs match (${context}).`
          };
}
