import {box, div, hbox, label, p} from '@xh/hoist/cmp/layout';

import {creates, hoistCmp, XH} from '@xh/hoist/core';
import {button} from '@xh/hoist/cmp/button';
import {select} from '@xh/hoist/desktop/cmp/input';
import {numberInput, switchInput} from '@xh/hoist/cmp/input';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {Icon} from '@xh/hoist/icon/Icon';
import {isEmpty, isUndefined} from 'lodash';
import {restaurants} from '../../../core/data/Restaurants';
import {usStates} from '../../../core/data/USStates';
import {SelectTestModel} from './SelectTestModel';
import './SelectTestPanel.scss';

export const SelectTestPanel = hoistCmp({
    model: creates(SelectTestModel),

    render({model}) {
        return panel({
            title: 'Select tests',
            className: 'tb-select-test-panel',
            children: div({
                className: 'tb-select-test-panel__inner',
                children: [
                    example({
                        name: 'Select',
                        bind: 'selectValue',
                        selectProps: restaurantProps
                    }),
                    example({
                        name: 'enableCreate',
                        bind: 'creatableValue',
                        selectProps: {...restaurantProps, enableCreate: true}
                    }),
                    example({
                        name: 'queryFn & optionRenderer',
                        bind: 'asyncValue',
                        selectProps: customerProps
                    }),
                    example({
                        name: 'queryFn, enableCreate, optionRenderer, enableTooltips',
                        bind: 'asyncCreatableValue',
                        selectProps: {
                            ...customerProps,
                            enableCreate: true,
                            enableTooltips: true
                        }
                    }),
                    example({
                        name: 'Grouped options',
                        bind: 'groupedValue',
                        selectProps: {
                            options: desserts
                        }
                    }),
                    example({
                        name: 'Object[] options',
                        bind: 'objectValue',
                        selectProps: {
                            options: recipes
                        }
                    }),
                    example({
                        name: 'Many options, enableWindowed, leftIcon',
                        bind: 'bigValue',
                        selectProps: {
                            leftIcon: Icon.search(),
                            options: model.bigOptions,
                            enableWindowed: true,
                            placeholder: 'Select a number...'
                        },
                        extraItems: [numberInput({bind: 'numOptions', valueLabel: ' options'})]
                    }),
                    example({
                        name: 'Object[] options, leftIcon, hideDropdownIndicator',
                        bind: 'objectValue2',
                        selectProps: {
                            leftIcon: Icon.search(),
                            hideDropdownIndicator: true,
                            options: recipes
                        }
                    }),
                    example({
                        name: 'queryFn, enableCreate, leftIcon, optionRenderer',
                        bind: 'asyncCreatableValue2',
                        selectProps: {
                            ...customerProps,
                            leftIcon: Icon.office(),
                            enableCreate: true
                        }
                    }),
                    example({
                        name: 'enableMulti, leftIcon',
                        bind: 'enableMultiLeftIcon',
                        selectProps: {
                            width: 350,
                            options: usStates,
                            leftIcon: Icon.globe(),
                            enableMulti: true,
                            placeholder: 'Select state(s)...'
                        }
                    }),
                    example({
                        name: 'leftIcon, enableMulti, enableTooltips, enableClear, rsOptions: {hideSelectedOptions: false, closeMenuOnSelect: false}',
                        bind: 'enableMultiMenuOpen',
                        selectProps: {
                            width: 200,
                            options: usStates,
                            leftIcon: Icon.globe(),
                            enableMulti: true,
                            enableTooltips: true,
                            placeholder: 'Select state(s)...',
                            enableClear: true,
                            hideSelectedOptions: false,
                            closeMenuOnSelect: false
                        }
                    }),
                    // ID value + generateOptionFn example, pre-populated with a numeric id whose
                    // value is not in the options list. Should display the label on mount, not
                    // the raw id number.
                    example({
                        name: 'starting ID value, options (value not in list), generateOptionFn',
                        bind: 'idNotInOpts',
                        selectProps: {
                            options: model.selectableEmployees,
                            generateOptionFn: id => {
                                const emp = model.lookupEmployeeById(id);
                                return emp ? {label: emp.name, value: emp.id} : null;
                            },
                            labelField: 'name',
                            valueField: 'id',
                            enableClear: true,
                            placeholder: 'Select an employee...'
                        }
                    }),
                    // Repro for the O(n²) async option merge fixed in hoist-react #4589 - type one
                    // character for a large result, then a second for a 2-option result. Both
                    // keystrokes blocked for seconds before that fix.
                    //
                    // enableCreate still blocks the second keystroke: react-select's Creatable
                    // scans every option to decide whether to offer a "Create..." entry, lowercasing
                    // each label and value, on each input change. enableMulti is not in that path.
                    example({
                        name: 'queryFn - large async result (#4589)',
                        bind: 'perfValue',
                        selectProps: {
                            width: 350,
                            queryFn: query => model.queryPerfOptionsAsync(query),
                            enableMulti: model.perfEnableMulti,
                            enableCreate: model.perfEnableCreate,
                            enableClear: true,
                            placeholder: 'Type one char, then a second...'
                        },
                        extraItems: [
                            numberInput({bind: 'numPerfOptions', valueLabel: ' options'}),
                            numberInput({bind: 'perfLatency', valueLabel: 'ms latency'}),
                            switchInput({bind: 'perfEnableMulti', label: 'enableMulti'}),
                            switchInput({bind: 'perfEnableCreate', label: 'enableCreate'}),
                            blockTimes()
                        ]
                    })
                ]
            })
        });
    }
});

// Ms the main thread was blocked after each recent query resolved - the merge cost.
const blockTimes = hoistCmp.factory<SelectTestModel>(({model}) =>
    hbox({
        alignItems: 'center',
        children: [
            label(
                isEmpty(model.blockTimes)
                    ? 'blocked: --'
                    : 'blocked: ' + model.blockTimes.map(it => `${it}ms`).join(', ')
            ),
            button({
                text: 'Clear',
                minimal: true,
                omit: isEmpty(model.blockTimes),
                onClick: () => model.clearBlockTimes()
            })
        ]
    })
);

const example = hoistCmp.factory<SelectTestModel>(
    ({model, name, bind, selectProps, extraItems = []}) =>
        div({
            className: 'tb-select-test-panel__example',
            children: [
                p(name),
                label('value: ' + JSON.stringify(model[bind])),
                select({...selectProps, bind}),
                ...extraItems
            ]
        })
);

// In addition to styling a customer option, this has some logic to handle a newly created option
// and the "Create XYZ" option that is offered when enableCreate:true
const customerOption = hoistCmp.factory(({opt}) =>
    hbox({
        className: 'xh-pad-half xh-border-bottom',
        children: [
            box({
                children: isUndefined(opt.isActive)
                    ? Icon.magic({className: 'xh-text-color-muted'})
                    : opt.isActive
                      ? Icon.checkCircle({intent: 'success'})
                      : Icon.x({intent: 'danger'}),
                width: 32,
                justifyContent: 'center'
            }),
            div(
                opt.company || opt.label,
                div({
                    omit: !opt.city || !opt.id,
                    className: 'xh-text-color-muted xh-font-size-small',
                    children: `${opt.city} · ID: ${opt.id}`
                })
            )
        ],
        alignItems: 'center',
        paddingLeft: 0
    })
);

const restaurantProps = {
    options: restaurants,
    enableClear: true,
    placeholder: 'Search restaurants...'
};

const customerProps = {
    valueField: 'id',
    labelField: 'company',
    enableClear: true,
    selectOnFocus: true,
    queryFn: queryCustomersAsync,
    optionRenderer: opt => customerOption({opt}),
    placeholder: 'Search customers...'
};

async function queryCustomersAsync(query) {
    return XH.fetchJson({
        url: 'customer',
        params: {query, activeOnly: true}
    });
}

const recipes = [
    {
        label: 'Hot Tea',
        value: {ingredients: ['water', 'tea leaves'], warnings: ['hot'], price: 1.75}
    },
    {label: 'Iced Tea', value: {ingredients: ['water', 'tea leaves', 'ice', 'lemon'], price: 2.5}},
    {
        label: 'Coffee',
        value: {ingredients: ['coffee beans', 'water'], warnings: ['addictive', 'hot'], price: 3.25}
    },
    {label: 'Soda', value: {ingredients: 'unknown', warnings: ['sweet', 'acidic'], price: 1.5}},
    {
        label: 'Red Wine',
        value: {
            ingredients: ['grapes', 'water', 'yeast', 'time'],
            warnings: ['alcoholic', 'staining'],
            needId: true,
            price: 6.75
        }
    }
];

const desserts = [
    {label: 'cookies', options: ['oatmeal', 'chocolate chip', 'peanut butter']},
    {label: 'cakes', options: ['red velvet', 'tres leches', "German's chocolate", 'cheesecake']},
    {label: 'ice cream', options: ['vanilla', 'chocolate', 'strawberry']}
];
