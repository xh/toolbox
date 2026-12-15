import {div, vbox} from '@xh/hoist/cmp/layout';
import type {PropertyTableEntry} from '@xh/hoist/cmp/propertytable';
import {propertyTable} from '@xh/hoist/cmp/propertytable';
import {relativeTimestamp} from '@xh/hoist/cmp/relativetimestamp';
import {heading, text} from '@xh/hoist/cmp/text';
import {hoistCmp, XH} from '@xh/hoist/core';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {fmtDateTime} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import type {ReactElement} from 'react';
import './UnderTheHoodWidget.scss';

export const underTheHoodWidget = hoistCmp.factory({
    displayName: 'UnderTheHoodWidget',
    render() {
        const get = (str: string) => XH.environmentService.get(str),
            startupTime = get('startupTime');

        // Snapshot versions are tagged with a timestamp - show that in local time here
        // to aid in identifying when/if a snapshot has been updated.
        let hrVersion = get('hoistReactVersion');
        if (hrVersion.includes('SNAPSHOT.')) {
            const snapDate = new Date(parseInt(hrVersion.split('SNAPSHOT.')[1]));
            hrVersion += ` (${fmtDateTime(snapDate)})`;
        }

        return panel({
            className: 'tb-under-the-hood',
            children: div({
                className: 'tb-under-the-hood__inner',
                children: [
                    section(Icon.info(), 'Deployment', [
                        {
                            label: 'Version',
                            value: `${get('appVersion')} (build ${get('appBuild')})`
                        },
                        {label: 'Environment', value: get('appEnvironment')},
                        {
                            label: 'Server Uptime',
                            value: relativeTimestamp({timestamp: startupTime, pastSuffix: ''}),
                            omit: !startupTime
                        }
                    ]),
                    section(Icon.server(), 'Server Stack', [
                        {label: 'Hoist Core', value: get('hoistCoreVersion')},
                        {label: 'Grails', value: get('grailsVersion')},
                        {label: 'Java', value: get('javaVersion')}
                    ]),
                    section(Icon.window(), 'Client Stack', [
                        {label: 'Hoist React', value: hrVersion},
                        {label: 'React', value: get('reactVersion')},
                        {label: 'AG Grid', value: get('agGridVersion')},
                        {label: 'MobX', value: get('mobxVersion')}
                    ])
                ]
            })
        });
    }
});

function section(icon: ReactElement, title: string, entries: PropertyTableEntry[]) {
    return vbox({
        className: 'tb-under-the-hood__section',
        children: [
            heading({
                level: 4,
                className: 'tb-under-the-hood__header',
                children: [icon, title]
            }),
            propertyTable({
                columns: 1,
                labelAlign: 'right',
                // One width for every section, so the value columns line up across the tables.
                labelWidth: 110,
                dividers: true,
                nullDisplay: text({muted: true, children: 'Not available'}),
                entries: entries.map(it => ({...it, value: it.value || null}))
            })
        ]
    });
}
