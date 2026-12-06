import {badge} from '@xh/hoist/cmp/badge';
import {button} from '@xh/hoist/cmp/button';
import type {SubformsFieldModel} from '@xh/hoist/cmp/form';
import {form, formFieldSet} from '@xh/hoist/cmp/form';
import {numberInput, select, switchInput, textArea, textInput} from '@xh/hoist/cmp/input';
import {box, div, filler, hbox, span, vbox} from '@xh/hoist/cmp/layout';
import {popover} from '@xh/hoist/cmp/popover';
import {creates, hoistCmp} from '@xh/hoist/core';
import {formField} from '@xh/hoist/desktop/cmp/form';
import {dateInput, segmentedControl} from '@xh/hoist/desktop/cmp/input';
import {menu} from '@xh/hoist/desktop/cmp/menu';
import {panel} from '@xh/hoist/desktop/cmp/panel';
import {toolbar} from '@xh/hoist/desktop/cmp/toolbar';
import {fmtNumber} from '@xh/hoist/format';
import {Icon} from '@xh/hoist/icon';
import {getTestId, TEST_ID} from '@xh/hoist/utils/js';
import {isNil} from 'lodash';
import {sizeOption} from '../../common/SizeOption';
import {wrapper, wrapperOption} from '../../common/Wrapper';
import './FormPanel.scss';
import {FormPanelModel} from './FormPanelModel';

/**
 * TestId of the form. Its fields derive their ids from it, e.g. `new-hire-form-email-input`, and so
 * do the form's buttons, so a test reaches all of them from one id.
 */
const FORM_TEST_ID = 'new-hire-form';

export const formPanel = hoistCmp.factory({
    model: creates(FormPanelModel),
    className: 'tb-form-panel',

    render({className, model}) {
        const {formModel} = model;
        return wrapper({
            title: 'FormModel',
            icon: Icon.edit(),
            description: [
                'Forms provide a standard way for validating and editing data. The `Form`',
                'component provides the ability to centrally control certain properties on all',
                'its contained `FormField`s and bind them to a `FormModel`. The `FormModel`',
                'provides an observable API for loading, validating, and submitting the data',
                'to back-end services.',
                '',
                'This example is a new-hire form. It shows sync and async validation rules,',
                'rules that depend on other fields, computed read-only fields, sub-forms, and a',
                'summary of open issues in the bottom toolbar. Use the Size option to set',
                '`fieldDefaults.size` - each `FormField` passes its size on to its input.'
            ],
            links: [
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/FormPanel.ts',
                    notes: 'This example.'
                },
                {
                    url: '$TB/client-app/src/desktop/tabs/forms/FormPanelModel.ts',
                    notes: 'FormModel config and validation rules.'
                },
                {
                    url: '$HR/cmp/form/README.md#formmodel',
                    text: 'Form docs',
                    notes: 'Form infrastructure guide and validation concepts.'
                },
                {url: '$HR/cmp/form/Form.ts', notes: 'Hoist component.'},
                {
                    url: '$HR/cmp/form/FormModel.ts',
                    notes: 'Observable model for loading, validating, and submitting form data.'
                },
                {
                    url: '$HR/desktop/cmp/form/FormField.ts',
                    notes: 'Binds an input to a FormModel field, with label and validation display.'
                }
            ],
            options: [
                sizeOption({
                    propName: 'FormFieldProps.size',
                    info: 'Set on the form via fieldDefaults. Sizes labels, spacing, messages and inputs.'
                }),
                wrapperOption({
                    label: 'Label side',
                    propName: 'FormFieldProps.labelSide',
                    control: segmentedControl({
                        bind: 'labelSide',
                        fill: false,
                        options: [
                            {value: 'top', label: 'Top'},
                            {value: 'left', label: 'Left'}
                        ]
                    })
                }),
                wrapperOption({
                    label: 'Commit on change',
                    propName: 'FormFieldProps.commitOnChange',
                    control: switchInput({bind: 'commitOnChange'}),
                    info: 'Commit on each keystroke, not on blur.'
                }),
                wrapperOption({
                    label: 'Minimal validation',
                    propName: 'FormFieldProps.minimal',
                    control: switchInput({bind: 'minimal'}),
                    info: 'Show messages in a tooltip, not below the input.'
                }),
                wrapperOption({
                    label: 'US date formats',
                    control: switchInput({bind: 'usDateFormat'})
                }),
                wrapperOption({
                    label: 'Read-only',
                    propName: 'FormModel.readonly',
                    control: switchInput({
                        model: formModel,
                        bind: 'readonly',
                        testId: 'new-hire-readonly-switch'
                    })
                }),
                wrapperOption({
                    label: 'Disabled',
                    propName: 'FormModel.disabled',
                    control: switchInput({
                        model: formModel,
                        bind: 'disabled',
                        testId: 'new-hire-disabled-switch'
                    })
                })
            ],
            children: panel({
                className,
                testId: 'new-hire-panel',
                title: model.panelTitle,
                icon: Icon.addressCard(),
                compactHeader: model.size === 'compact',
                // Flex within a range, so the form fits a narrow demo region. Below the floor,
                // the wrapper scrolls. Take the form's natural height, and scroll only when the
                // demo region is shorter than that.
                width: '100%',
                maxWidth: FORM_WIDTHS[model.size].max,
                minWidth: 360,
                maxHeight: '100%',
                mask: model.saveTask,
                children: formContent()
            })
        });
    }
});

/**
 * Widths that scale with the form's size, as an app would design a form for the size it picks.
 * `max` caps the whole form. `section` is the basis of each section, so the sections wrap to one
 * column at the same relative width.
 */
const FORM_WIDTHS = {
    compact: {max: 820, section: '1 1 280px'},
    standard: {max: 1000, section: '1 1 340px'},
    large: {max: 1200, section: '1 1 410px'}
};

const formContent = hoistCmp.factory<FormPanelModel>(({model}) => {
    const {formModel, size, labelSide} = model,
        sectionFlex = FORM_WIDTHS[size].section;
    return panel({
        scrollable: true,
        contentBoxProps: {padding: true, gap: true},
        children: form({
            testId: FORM_TEST_ID,
            fieldDefaults: {
                size,
                labelSide,
                minimal: model.minimal,
                commitOnChange: model.commitOnChange,
                readonlyRenderer: v =>
                    isNil(v) || v === ''
                        ? span({children: 'N/A', className: 'xh-text-color-muted'})
                        : `${v}`
            },
            children: [
                box({
                    className: 'tb-form-panel__sections',
                    children: [
                        formFieldSet({
                            icon: Icon.user(),
                            title: 'Personal',
                            flex: sectionFlex,
                            children: [firstAndLastNames(), fullName(), email(), phoneAndRegion()]
                        }),
                        formFieldSet({
                            icon: Icon.idBadge(),
                            title: 'Role',
                            flex: sectionFlex,
                            children: [
                                departmentAndTitle(),
                                employmentType(),
                                startAndEndDate(),
                                reasonForLeaving(),
                                managerAndYearsExperience()
                            ]
                        }),
                        formFieldSet({
                            icon: Icon.dollarSign(),
                            title: 'Compensation',
                            flex: sectionFlex,
                            children: compensation()
                        }),
                        formFieldSet({
                            icon: Icon.tags(),
                            title: 'Skills & Notes',
                            flex: sectionFlex,
                            children: [skills(), notes()]
                        })
                    ]
                }),
                formFieldSet({
                    modelConfig: {collapsible: true},
                    icon: Icon.users(),
                    title: span('References ', badge(formModel.values.references.length)),
                    children: references()
                })
            ]
        }),
        bbar: bbar()
    });
});

//------------------
// Field layout
//------------------
/**
 * Two fields side by side. With labels on the left, the pair stacks instead, so each label keeps
 * its width and the labels line up down the form.
 */
const fieldRow = hoistCmp.factory<FormPanelModel>(({model, children}) =>
    box({
        className: 'tb-form-panel__row',
        flexDirection: model.labelSide === 'left' ? 'column' : 'row',
        children
    })
);

const firstAndLastNames = hoistCmp.factory(() =>
    fieldRow(
        formField({field: 'firstName', flex: 1, children: textInput()}),
        formField({field: 'lastName', flex: 1, children: textInput()})
    )
);

// Readonly field - does not require an item.
const fullName = hoistCmp.factory(() => formField({field: 'fullName'}));

const email = hoistCmp.factory<FormPanelModel>(({model}) => {
    const field = model.formModel.fields.email;
    return formField({
        field: 'email',
        info: model.formModel.readonly
            ? null
            : field.isValidationPending
              ? span(Icon.spinner({className: 'fa-spin'}), ' Checking availability...')
              : 'Checked against existing staff - try support@xh.io.',
        children: textInput({
            placeholder: 'user@company.com',
            leftIcon: Icon.mail(),
            enableClear: true,
            inputMode: 'email',
            autoCapitalize: 'none'
        })
    });
});

const phoneAndRegion = hoistCmp.factory(() =>
    fieldRow(
        formField({
            field: 'phone',
            flex: 1,
            children: textInput({
                placeholder: '+1 555 010 0199',
                leftIcon: Icon.phone(),
                inputMode: 'tel'
            })
        }),
        formField({
            field: 'region',
            flex: 1,
            children: select({
                options: ['California', 'London', 'Montreal', 'New York']
            })
        })
    )
);

const departmentAndTitle = hoistCmp.factory(() =>
    fieldRow(
        formField({
            field: 'department',
            flex: 1,
            children: select({
                options: ['Engineering', 'Product', 'Design', 'Sales', 'Operations']
            })
        }),
        formField({
            field: 'title',
            flex: 1,
            children: textInput({placeholder: 'e.g. Senior Engineer'})
        })
    )
);

const employmentType = hoistCmp.factory(() =>
    formField({
        field: 'employmentType',
        readonlyRenderer: v => EMPLOYMENT_TYPES.find(it => it.value === v)?.label,
        children: segmentedControl({options: EMPLOYMENT_TYPES})
    })
);

const EMPLOYMENT_TYPES = [
    {value: 'fullTime', label: 'Full-time'},
    {value: 'partTime', label: 'Part-time'},
    {value: 'contractor', label: 'Contractor'}
];

const startAndEndDate = hoistCmp.factory<FormPanelModel>(({model}) => {
    const dateFormatProps = model.usDateFormat
        ? {parseStrings: ['MM/DD/YY', 'MM/DD/YYYY'], formatString: 'MM/DD/YYYY'}
        : {};
    return fieldRow(
        formField({
            field: 'startDate',
            flex: 1,
            children: dateInput({valueType: 'localDate', ...dateFormatProps})
        }),
        formField({
            field: 'endDate',
            label: model.isContractor ? 'Contract End' : 'End Date',
            flex: 1,
            children: dateInput({valueType: 'localDate', enableClear: true, ...dateFormatProps})
        })
    );
});

const reasonForLeaving = hoistCmp.factory(() =>
    formField({
        field: 'reasonForLeaving',
        children: select({
            options: ['New Job', 'Retirement', 'Terminated', 'Contract Ended', 'Other']
        })
    })
);

const managerAndYearsExperience = hoistCmp.factory(() =>
    fieldRow(
        formField({
            field: 'isManager',
            label: 'People Manager',
            flex: 1,
            children: switchInput(),
            readonlyRenderer: v => (v ? 'Yes' : 'No')
        }),
        formField({
            field: 'yearsExperience',
            flex: 1,
            children: numberInput({width: 80})
        })
    )
);

/** Salaried staff get a salary and bonus target. Contractors get an hourly rate instead. */
const compensation = hoistCmp.factory<FormPanelModel>(({model}) => {
    if (model.isContractor) {
        return formField({
            field: 'hourlyRate',
            info: 'Contractors are paid hourly and are not eligible for a bonus.',
            readonlyRenderer: v => fmtMoney(v, 2),
            children: numberInput({
                leftIcon: Icon.dollarSign(),
                valueLabel: ' / hr',
                precision: 2,
                width: 160
            })
        });
    }

    return vbox(
        fieldRow(
            formField({
                field: 'baseSalary',
                flex: 1,
                info: model.formModel.readonly ? null : 'Shorthand works - enter 150k.',
                readonlyRenderer: v => fmtMoney(v),
                children: numberInput({
                    leftIcon: Icon.dollarSign(),
                    enableShorthandUnits: true,
                    displayWithCommas: true,
                    selectOnFocus: true,
                    precision: 0
                })
            }),
            formField({
                field: 'bonusPct',
                flex: 1,
                readonlyRenderer: v => (isNil(v) ? null : `${fmtNumber(v * 100)}%`),
                children: numberInput({
                    scaleFactor: 100,
                    valueLabel: '%',
                    precision: 1,
                    stepSize: 5
                })
            })
        ),
        formField({
            field: 'totalComp',
            info: 'Computed from base salary and bonus target.',
            readonlyRenderer: v => fmtMoney(v)
        })
    );
});

function fmtMoney(v: number, precision: 0 | 2 = 0) {
    return isNil(v)
        ? span({children: 'N/A', className: 'xh-text-color-muted'})
        : fmtNumber(v, {prefix: '$', precision});
}

const skills = hoistCmp.factory(() =>
    formField({
        field: 'skills',
        children: select({
            enableMulti: true,
            enableCreate: true,
            enableClear: true,
            options: ['TypeScript', 'React', 'Groovy', 'SQL', 'AWS', 'Design', 'Sales']
        })
    })
);

const notes = hoistCmp.factory<FormPanelModel>(({model}) => {
    const len = model.formModel.values.notes?.length ?? 0;
    return formField({
        field: 'notes',
        info: model.formModel.readonly ? null : `${len} / 300 characters`,
        children: textArea({height: 100})
    });
});

const references = hoistCmp.factory<FormPanelModel>(({model}) => {
    const {formModel, size} = model,
        references = formModel.fields.references as SubformsFieldModel,
        disableButtons = formModel.disabled || formModel.readonly,
        rows = references.value.map((refModel, idx) => {
            // Ids follow list position, so a test can address the nth reference.
            const testId = getTestId(FORM_TEST_ID, `references-${idx}`);
            return form({
                model: refModel,
                testId,
                fieldDefaults: {label: null, labelSide: 'top'},
                children: hbox({
                    className: 'tb-form-panel__reference-row',
                    children: [
                        formField({
                            field: 'name',
                            flex: 1,
                            children: textInput({placeholder: 'Full name'})
                        }),
                        formField({
                            field: 'email',
                            flex: 1,
                            children: textInput({
                                placeholder: 'Email',
                                inputMode: 'email',
                                autoCapitalize: 'none'
                            })
                        }),
                        formField({
                            field: 'relationship',
                            flex: 1,
                            children: select({
                                options: [
                                    {value: 'professional', label: 'Professional Contact'},
                                    {value: 'personal', label: 'Personal Contact'}
                                ]
                            })
                        }),
                        button({
                            icon: Icon.delete(),
                            intent: 'danger',
                            size,
                            disabled: disableButtons,
                            alignSelf: 'start',
                            testId: getTestId(testId, 'remove-btn'),
                            onClick: () => references.remove(refModel)
                        })
                    ]
                })
            });
        });

    return vbox({
        className: 'tb-form-panel__references',
        children: [
            ...rows,
            button({
                icon: Icon.add(),
                text: 'Add reference',
                size,
                testId: getTestId(FORM_TEST_ID, 'references-add-btn'),
                disabled: disableButtons,
                alignSelf: 'start',
                onClick: () => references.add()
            }),
            // The list has no FormField of its own, so show its rule's message here.
            references.validationDisplayed && references.errors.length
                ? div({
                      className: 'tb-form-panel__references-error',
                      [TEST_ID]: getTestId(FORM_TEST_ID, 'references-error'),
                      item: references.errors[0]
                  })
                : null
        ]
    });
});

//------------------
// Bottom toolbar
//------------------
const bbar = hoistCmp.factory<FormPanelModel>(({model}) => {
    const {formModel, size} = model;
    return toolbar({
        compact: size === 'compact',
        children: [
            button({
                text: 'Reset',
                icon: Icon.reset({intent: 'danger'}),
                size,
                testId: getTestId(FORM_TEST_ID, 'reset-btn'),
                onClick: () => model.reset(),
                disabled: !formModel.isDirty
            }),
            issuesButton(),
            filler(),
            formStatus(),
            button({
                text: 'Submit',
                icon: Icon.check(),
                minimal: false,
                intent: 'success',
                size,
                testId: getTestId(FORM_TEST_ID, 'submit-btn'),
                onClick: () => model.submitAsync()
            })
        ]
    });
});

/** Counts the errors and warnings on display, with a menu that jumps to each field. */
const issuesButton = hoistCmp.factory<FormPanelModel>(({model}) => {
    const {issues, size} = model;
    if (!issues.length) return null;

    const errCount = issues.filter(it => it.severity === 'error').length,
        warnCount = issues.length - errCount,
        text = [
            errCount ? `${errCount} ${errCount === 1 ? 'error' : 'errors'}` : null,
            warnCount ? `${warnCount} ${warnCount === 1 ? 'warning' : 'warnings'}` : null
        ]
            .filter(Boolean)
            .join(', ');

    return popover({
        position: 'top-left',
        minimal: true,
        children: button({
            text,
            icon: errCount ? Icon.xCircle() : Icon.warning(),
            intent: errCount ? 'danger' : 'warning',
            size,
            rightIcon: Icon.chevronUp(),
            testId: getTestId(FORM_TEST_ID, 'issues-btn')
        }),
        content: menu({
            testId: getTestId(FORM_TEST_ID, 'issues-menu'),
            menuItems: issues.map(issue => ({
                icon:
                    issue.severity === 'error'
                        ? Icon.xCircle({intent: 'danger'})
                        : Icon.warning({intent: 'warning'}),
                text: issue.message,
                rightElement: span({
                    className: 'xh-text-color-muted',
                    item: issue.field.displayName
                }),
                actionFn: () => model.focusIssue(issue)
            }))
        })
    });
});

const formStatus = hoistCmp.factory<FormPanelModel>(({model}) => {
    const {formModel} = model;
    if (formModel.isValidationPending) {
        return span({
            className: 'tb-form-panel__status',
            [TEST_ID]: getTestId(FORM_TEST_ID, 'status'),
            children: [Icon.spinner({className: 'fa-spin'}), ' Validating...']
        });
    }
    if (formModel.isDirty) {
        return span({
            className: 'tb-form-panel__status',
            [TEST_ID]: getTestId(FORM_TEST_ID, 'status'),
            children: [Icon.edit(), ' Unsaved changes']
        });
    }
    return null;
});
