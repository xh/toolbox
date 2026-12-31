import type {ButtonProps} from '@xh/hoist/cmp/button';
import {button} from '@xh/hoist/cmp/button';
import type {ColumnSpec} from '@xh/hoist/cmp/grid';
import {div} from '@xh/hoist/cmp/layout';
import {markdown} from '@xh/hoist/cmp/markdown';
import {text} from '@xh/hoist/cmp/text';
import type {ElementSpec} from '@xh/hoist/core';
import {hoistCmp} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import type {PanelProps} from '@xh/hoist/desktop/cmp/panel';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {castArray} from 'lodash';
import type {ReactElement, ReactNode} from 'react';
import type {ToolboxLinkProps} from '../../../core/cmp/ToolboxLink';
import {wrapper} from '../../../desktop/common/Wrapper';
import './TestPanel.scss';

export interface TestPanelProps extends PanelProps {
    /** Name of the test. Match the title of its tab in the Admin `AppModel`. */
    title: string;

    icon: ReactElement;

    /**
     * What the test covers, how to run it, and what to look for, as Markdown. Keep paragraphs
     * short. An array of lines is joined with newlines, and an empty string starts a paragraph.
     */
    intro: string | string[];

    /**
     * Inputs that configure the test, as `wrapperOption` elements. Use `wrapperOptionGroup` to
     * group a long list. When set, the page shows its title, intro and options in a side rail.
     */
    options?: ReactNode;

    /** Links to show in the side rail. Used only with `options`. */
    links?: ToolboxLinkProps[];
}

/**
 * Outer panel for each page under Admin > Tests, with a title, an icon and a short intro.
 *
 * There are two layouts. A test with inputs to configure passes them as `options`, and gets the
 * same side rail as the desktop demos. A test without them gets a compact header, then its intro,
 * then the test with its toolbars.
 *
 * To keep the pages alike:
 * - Put every input that configures the test in `options`, not in a toolbar.
 * - On a page with a rail, put actions last in `options`, in a `wrapperOptionGroup` with the label
 *   "Actions". Give them the full width, as `wrapperAction` does. Use a toolbar instead for an
 *   action that belongs to one panel, or for a long set of them.
 * - Use {@link runButton} for the main action, and put it first. Set `loading` while it runs.
 * - Show status in muted text, below the action in the rail or at the end of a toolbar.
 * - Set `compactHeader` on every nested panel.
 */
export const testPanel = hoistCmp.factory<TestPanelProps>({
    displayName: 'TestPanel',
    className: 'tb-test-panel',
    model: false,

    render({title, icon, intro, options, links, className, children, ...props}) {
        if (options) {
            return wrapper({
                className: 'tb-test-wrapper',
                title,
                icon,
                description: intro,
                options,
                links,
                children: panel({...props, className, width: '100%', height: '100%', children})
            });
        }

        return panel({
            title,
            icon,
            compactHeader: true,
            className,
            children: [
                div({
                    className: 'tb-test-panel__intro',
                    children: markdown({content: castArray(intro).join('\n'), lineBreaks: false})
                }),
                // Nest the test, so that its toolbars go below the intro.
                panel({...props, flex: 1, children})
            ]
        });
    }
});

/** The main action of a test, such as "Run Checks". */
export function runButton(props: ElementSpec<ButtonProps>): ReactElement {
    return button({icon: Icon.play(), intent: 'success', minimal: false, ...props});
}

/**
 * Form field to use as the `control` of a `wrapperOption`, for options that live in a `FormModel`.
 * The option row sets the label and spacing, so this drops the field's own.
 */
export function optionField(field: string, input: ReactElement): ReactElement {
    return formField({
        field,
        label: null,
        minimal: true,
        commitOnChange: true,
        requiredIndicator: null,
        margin: 0,
        padding: 0,
        children: input
    });
}

/** Chrome flags that a test needs to force a garbage collection and read the heap size. */
export const HEAP_FLAGS = '--enable-precise-memory-info --js-flags=--expose-gc';

/** Pass / fail icon column, for a grid that lists the results of a set of checks. */
export const passColumn: ColumnSpec = {
    field: {name: 'pass', type: 'bool'},
    headerName: '',
    width: 40,
    align: 'center',
    renderer: v => (v ? Icon.checkCircle({intent: 'success'}) : Icon.xCircle({intent: 'danger'}))
};

/** Toolbar readout for the results of a set of checks. Renders nothing before the first result. */
export function checkSummary(checkCount: number, failureCount: number): ReactElement {
    return text({
        omit: !checkCount,
        intent: failureCount ? 'danger' : 'success',
        children: failureCount
            ? `${failureCount} of ${checkCount} checks failed`
            : `All ${checkCount} checks passed`
    });
}
