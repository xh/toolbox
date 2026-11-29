import {div, filler, hbox, vbox} from '@xh/hoist/cmp/layout';
import {creates, hoistCmp} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {textArea} from '@xh/hoist/mobile/cmp/input';
import {Icon} from '@xh/hoist/icon';
import {FeedbackWidgetModel} from '../../../desktop/tabs/home/widgets/feedback/FeedbackWidgetModel';
import './FeedbackWidget.scss';
import {faceFrownIcon, faceMehIcon, faceSmileIcon} from '../../../core/Icons';

/**
 * Mobile Enjoying Hoist? widget - the one-tap sentiment prompt, reusing the platform-agnostic
 * {@link FeedbackWidgetModel} (rating capture + track flushing) with phone-native controls.
 */
export const feedbackWidget = hoistCmp.factory({
    displayName: 'FeedbackWidget',
    model: creates(FeedbackWidgetModel),
    render({model}) {
        const {rating, commentSent} = model;
        const body = !rating ? ratingPrompt() : !commentSent ? commentPrompt() : thanks();
        return div({className: 'tb-feedback', children: body});
    }
});

const ratingPrompt = hoistCmp.factory<FeedbackWidgetModel>({
    render({model}) {
        return vbox({
            className: 'tb-feedback__inner',
            children: [
                div({
                    className: 'tb-feedback__sub',
                    children: 'One tap - painless, and read by the team.'
                }),
                hbox({
                    className: 'tb-feedback__ratings',
                    children: [
                        button({
                            icon: faceFrownIcon({size: '2x', intent: 'danger'}),
                            minimal: true,
                            onClick: () => model.setRating('negative')
                        }),
                        button({
                            icon: faceMehIcon({size: '2x', intent: 'warning'}),
                            minimal: true,
                            onClick: () => model.setRating('neutral')
                        }),
                        button({
                            icon: faceSmileIcon({size: '2x', intent: 'success'}),
                            minimal: true,
                            onClick: () => model.setRating('positive')
                        })
                    ]
                })
            ]
        });
    }
});

const commentPrompt = hoistCmp.factory<FeedbackWidgetModel>({
    render({model}) {
        const negative = model.rating !== 'positive';
        return vbox({
            className: 'tb-feedback__inner',
            children: [
                div({
                    className: 'tb-feedback__question',
                    children: negative
                        ? 'Sorry to hear it - what could be better?'
                        : 'Thanks! Anything to add?'
                }),
                textArea({
                    bind: 'comment',
                    commitOnChange: true,
                    placeholder: negative
                        ? 'What is missing, broken, or confusing?'
                        : 'Optional - but we would love to hear more.',
                    height: 80,
                    width: '100%'
                }),
                hbox({
                    className: 'tb-feedback__actions',
                    children: [
                        filler(),
                        button({text: 'Skip', minimal: true, onClick: () => model.skipComment()}),
                        button({
                            text: 'Send to XH',
                            icon: Icon.mail(),
                            intent: 'primary',
                            minimal: false,
                            onClick: () => model.submitCommentAsync()
                        })
                    ]
                })
            ]
        });
    }
});

const thanks = hoistCmp.factory<FeedbackWidgetModel>({
    render({model}) {
        return vbox({
            className: 'tb-feedback__inner tb-feedback__inner--thanks',
            children: [
                Icon.checkCircle({size: '2x', intent: 'success'}),
                div({className: 'tb-feedback__question', children: 'Thank you for your feedback.'}),
                button({text: 'Update your rating', minimal: true, onClick: () => model.reset()})
            ]
        });
    }
});
