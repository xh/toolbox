import type {BaseFieldModel} from '@xh/hoist/cmp/form';
import {FormModel, SubformsFieldModel} from '@xh/hoist/cmp/form';
import {pre, vbox} from '@xh/hoist/cmp/layout';
import type {ComponentSize} from '@xh/hoist/core';
import {HoistModel, managed, TaskObserver, XH} from '@xh/hoist/core';
import type {ValidationResult} from '@xh/hoist/data';
import {
    constrainAll,
    dateIs,
    lengthIs,
    numberIs,
    required,
    stringExcludes,
    validEmail
} from '@xh/hoist/data';
import {Icon} from '@xh/hoist/icon';
import {bindable, computed} from '@xh/hoist/mobx';
import {wait} from '@xh/hoist/promise';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {isEmpty, isNil} from 'lodash';

/** Addresses the async email rule treats as taken, to simulate a server-side uniqueness check. */
const TAKEN_EMAILS = ['support@xh.io', 'info@xh.io', 'jane.doe@xh.io'];

/** A displayed validation error or warning, for the issues summary in the bottom toolbar. */
export interface FormIssue extends ValidationResult {
    field: BaseFieldModel;
}

export class FormPanelModel extends HoistModel {
    validateTask = TaskObserver.trackLast();
    saveTask = TaskObserver.trackLast({message: 'Saving...'});

    // For meta controls beside the example.
    @bindable accessor size: ComponentSize = 'standard';
    @bindable accessor labelSide: 'top' | 'left' = 'top';
    @bindable accessor minimal: boolean = false;
    @bindable accessor commitOnChange: boolean = true;
    @bindable accessor usDateFormat: boolean = false;

    @managed
    formModel = new FormModel({
        fields: [
            // Personal
            {
                name: 'firstName',
                rules: [required, lengthIs({max: 20})]
            },
            {
                name: 'lastName',
                rules: [required, lengthIs({max: 20})]
            },
            {
                name: 'fullName',
                readonly: true
            },
            {
                name: 'email',
                rules: [
                    required,
                    validEmail,
                    // Async rule - simulates a round-trip to check the address is not in use.
                    {
                        when: ({value}) => !isEmpty(value),
                        check: async ({value}) => {
                            await wait(600);
                            return TAKEN_EMAILS.includes(value?.toLowerCase())
                                ? 'Email is already in use by another employee.'
                                : null;
                        }
                    }
                ]
            },
            {
                name: 'phone',
                rules: [
                    ({value}) =>
                        value && !/^\+?[\d\s().-]{7,}$/.test(value)
                            ? 'Enter a valid phone number.'
                            : null
                ]
            },
            {
                name: 'region',
                rules: [
                    required,
                    ({value}) =>
                        ['London', 'Montreal'].includes(value)
                            ? {
                                  severity: 'warning',
                                  message: 'Region is outside primary operating areas.'
                              }
                            : null
                ]
            },

            // Role
            {
                name: 'department',
                rules: [required]
            },
            {
                name: 'title',
                displayName: 'Job Title',
                rules: [required, lengthIs({max: 40})]
            },
            {
                name: 'employmentType',
                initialValue: 'fullTime',
                rules: [required]
            },
            {
                name: 'isManager',
                initialValue: false,
                rules: [required]
            },
            {
                name: 'yearsExperience',
                rules: [
                    numberIs({min: 0, max: 100}),
                    ({value}) =>
                        value > 50
                            ? {
                                  severity: 'info',
                                  message: 'You have extensive experience!'
                              }
                            : null,
                    {
                        when: (f, {isManager}) => isManager,
                        check: [
                            required,
                            ({value}) => {
                                // Left to the required rule, as null < 10 is true.
                                if (isNil(value)) return null;
                                if (value < 10) {
                                    return {
                                        severity: 'error',
                                        message: '10+ years required for managers.'
                                    };
                                }
                                if (value < 15) {
                                    return {
                                        severity: 'warning',
                                        message: '15+ years recommended for managers.'
                                    };
                                }
                            }
                        ]
                    }
                ]
            },
            {
                name: 'startDate',
                displayName: 'Hire Date',
                initialValue: LocalDate.today(),
                rules: [required, dateIs({max: 'today'})]
            },
            {
                name: 'endDate',
                rules: [
                    {
                        when: (f, {employmentType}) => employmentType === 'contractor',
                        check: required
                    },
                    {
                        when: ({value}, {startDate}) => startDate && value,
                        check: ({value, displayName}, {startDate}) =>
                            value < startDate ? `${displayName} must be after hire date.` : null
                    }
                ]
            },
            {
                name: 'reasonForLeaving'
            },

            // Compensation - salaried staff and contractors are paid differently.
            {
                name: 'baseSalary',
                rules: [
                    {
                        when: (f, {employmentType}) => employmentType !== 'contractor',
                        check: [
                            required,
                            numberIs({min: 20000}),
                            ({value}) =>
                                value > 300000
                                    ? {
                                          severity: 'warning',
                                          message: 'Above the top of the band - needs VP sign-off.'
                                      }
                                    : null
                        ]
                    }
                ]
            },
            {
                name: 'bonusPct',
                displayName: 'Bonus Target',
                initialValue: 0.1,
                rules: [
                    ({value}) => {
                        if (value < 0) return 'Bonus target cannot be negative.';
                        if (value > 0.5) return 'Bonus target cannot exceed 50%.';
                        if (value > 0.3) {
                            return {
                                severity: 'warning',
                                message: 'Targets above 30% need comp committee approval.'
                            };
                        }
                    }
                ]
            },
            {
                name: 'totalComp',
                displayName: 'Target Total Comp',
                readonly: true
            },
            {
                name: 'hourlyRate',
                rules: [
                    {
                        when: (f, {employmentType}) => employmentType === 'contractor',
                        check: [required, numberIs({min: 15, max: 500})]
                    }
                ]
            },

            // Skills and notes
            {
                name: 'skills',
                rules: [required, constrainAll(stringExcludes('/', '.', '\\', 'tag'))]
            },
            {
                name: 'notes',
                displayName: 'Onboarding Notes',
                rules: [required, lengthIs({max: 300, min: 10})]
            },

            // References
            {
                name: 'references',
                subforms: {
                    fields: [
                        {name: 'name', rules: [required]},
                        {name: 'relationship'},
                        {name: 'email', rules: [required, validEmail]}
                    ],
                    initialValues: {relationship: 'professional'}
                },
                rules: [
                    ({value}) => (isEmpty(value) ? 'At least one reference is required.' : null)
                ]
            }
        ]
    });

    /** Panel title - names the new hire once a name is entered. */
    get panelTitle(): string {
        const {firstName, lastName} = this.formModel.values,
            name = [firstName, lastName].filter(Boolean).join(' ');
        return name ? `New Hire: ${name}` : 'New Hire';
    }

    get isContractor(): boolean {
        return this.formModel.values.employmentType === 'contractor';
    }

    /** Errors and warnings currently shown on fields, in field order. */
    @computed
    get issues(): FormIssue[] {
        const ret: FormIssue[] = [],
            collect = (formModel: FormModel) => {
                formModel.fieldList.forEach(field => {
                    if (field.validationDisplayed) {
                        field.validationResults.forEach(result => {
                            if (result.severity !== 'info') ret.push({...result, field});
                        });
                    }
                    // Sub-form fields show their own messages, once each is touched.
                    if (field instanceof SubformsFieldModel) field.value.forEach(collect);
                });
            };
        collect(this.formModel);
        return ret;
    }

    constructor() {
        super();

        const {formModel} = this;
        this.addReaction(
            {
                track: () => formModel.values.endDate,
                run: endDate => {
                    const reasonField = formModel.fields.reasonForLeaving;
                    if (endDate) {
                        reasonField.setDisabled(false);
                    } else {
                        reasonField.setDisabled(true);
                        reasonField.setValue(null);
                    }
                },
                fireImmediately: true
            },
            {
                track: () => [formModel.values.firstName, formModel.values.lastName],
                run: ([firstName, lastName]) => {
                    // Empty with no names, so a reset leaves the form clean.
                    formModel.setValues({
                        fullName:
                            firstName || lastName
                                ? `${firstName ?? '[???]'} ${lastName ?? '[???]'}`
                                : null
                    });
                }
            },
            {
                track: () => [formModel.values.baseSalary, formModel.values.bonusPct],
                run: ([baseSalary, bonusPct]) => {
                    formModel.setValues({
                        totalComp: isNil(baseSalary) ? null : baseSalary * (1 + (bonusPct ?? 0))
                    });
                },
                fireImmediately: true
            }
        );
    }

    focusIssue(issue: FormIssue) {
        issue.field.focus();
    }

    async reset() {
        this.formModel.reset();
    }

    async submitAsync() {
        const {formModel} = this;
        const isValid = await formModel.validateAsync().linkTo(this.validateTask);
        if (isValid) {
            // Simulate a round-trip to the server.
            await wait(800).linkTo(this.saveTask);
            XH.alert({
                message: vbox('Submitted: ', pre(JSON.stringify(formModel.getData(), undefined, 2)))
            });
            this.reset();
        } else {
            const errCount = this.issues.filter(it => it.severity === 'error').length;
            XH.toast({
                icon: Icon.warning(),
                intent: 'danger',
                message: `Cannot submit - ${errCount} ${errCount === 1 ? 'error needs' : 'errors need'} attention.`
            });
        }
    }
}
