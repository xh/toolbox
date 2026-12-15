import {markdown} from '@xh/hoist/cmp/markdown';
import {creates, hoistCmp, HoistModel} from '@xh/hoist/core';
import {codeInput} from '@xh/hoist/desktop/cmp/input';
import {switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon';
import {bindable} from '@xh/hoist/mobx';
import {wrapper, wrapperOption} from '../../../common/Wrapper';
import './MarkdownPanel.scss';
import initialContent from './MarkdownPanelContent.md';
import {markdownIcon} from '../../../../core/Icons';

export const markdownPanel = hoistCmp.factory({
    displayName: 'MarkdownPanel',
    model: creates(() => MarkdownModel),

    render({model}) {
        return wrapper({
            title: 'Markdown',
            icon: markdownIcon(),
            description: [
                "Hoist's `Markdown` component wraps the `react-markdown` library to render a",
                'Markdown string as a React element tree. Content can be imported directly',
                'from `.md` files or supplied at runtime, and the rendered output can be',
                'styled with your own CSS. Edit the source on the left to see it render live.',
                '',
                'In fact, the description text you are reading right now is itself rendered with',
                '`Markdown` - the Wrapper info rail runs every example description through the',
                'same component.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/MarkdownPanel.ts',
                    notes: 'This example.'
                },
                {url: '$HR/cmp/markdown/Markdown.ts', notes: 'Hoist component.'},
                {
                    url: '$TB/client-app/src/desktop/common/Wrapper.ts',
                    notes: 'Renders each example description in the info rail via the Markdown component.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/components/general/MarkdownPanel.scss',
                    notes: 'Custom styles applied via toggle.'
                },
                {
                    url: '$TB/client-app/src/types.d.ts',
                    notes: 'Module declaration for .md file imports.'
                },
                {
                    url: 'https://github.com/remarkjs/react-markdown',
                    text: 'react-markdown',
                    notes: 'The underlying Markdown rendering library.'
                }
            ],
            options: wrapperOption({
                label: 'Custom styles',
                control: switchInput({model, bind: 'useCustomStyles'})
            }),
            children: panel({
                className: 'tb-markdown-panel',
                contentBoxProps: {flexDirection: 'row', padding: true, gap: true},
                children: [
                    panel({
                        title: 'Source Text',
                        icon: Icon.edit(),
                        compactHeader: true,
                        flex: 2,
                        minWidth: 0,
                        children: codeInput({
                            bind: 'content',
                            commitOnChange: true,
                            width: '100%',
                            height: '100%'
                        })
                    }),
                    panel({
                        title: 'Rendered Markdown',
                        icon: markdownIcon(),
                        compactHeader: true,
                        className: model.useCustomStyles ? 'tb-markdown-panel--styled' : undefined,
                        flex: 3,
                        minWidth: 0,
                        modelConfig: {
                            modalSupport: true,
                            collapsible: false,
                            resizable: false
                        },
                        scrollable: true,
                        contentBoxProps: {padding: '10px 20px'},
                        children: markdown({content: model.content, lineBreaks: false})
                    })
                ]
            })
        });
    }
});

class MarkdownModel extends HoistModel {
    // `.md` imports resolve to the file's raw text content (hoist-dev-utils v13+), so the
    // imported value is the Markdown string directly — used here as the editable seed text.
    @bindable accessor content: string = initialContent;
    @bindable accessor useCustomStyles: boolean = false;
}
