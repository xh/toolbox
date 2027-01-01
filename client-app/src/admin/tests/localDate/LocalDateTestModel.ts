import {GridModel} from '@xh/hoist/cmp/grid';
import {HoistModel, managed} from '@xh/hoist/core';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {startCase} from 'lodash';
import moment from 'moment';
import {passColumn} from '../common/TestPanel';

interface LocalDateTest {
    category: string;
    title: string;
    input: string;
    expected: string;
    notes?: string;
    testFn: () => unknown;
}

export class LocalDateTestModel extends HoistModel {
    @managed
    gridModel = new GridModel({
        store: {idSpec: 'title'},
        groupBy: 'category',
        sizingMode: 'compact',
        columns: [
            {field: 'category', hidden: true},
            passColumn,
            {field: 'title', headerName: 'Check', width: 260},
            {field: 'input', width: 260},
            {field: 'expected', width: 120},
            {field: 'actual', width: 120},
            {field: 'notes', flex: 1}
        ]
    });

    get checkCount(): number {
        return this.gridModel.store.count;
    }

    get failureCount(): number {
        return this.gridModel.store.records.filter(r => !r.data.pass).length;
    }

    constructor() {
        super();
        this.runChecks();
    }

    runChecks() {
        this.gridModel.loadData(
            this.tests.map(({category, title, input, expected, notes, testFn}) => {
                const actual = testFn().toString();
                return {
                    category: startCase(category),
                    title,
                    input,
                    expected,
                    actual,
                    pass: actual === expected,
                    notes
                };
            })
        );
    }

    //------------------------
    // Implementation
    //------------------------
    private readonly tests: LocalDateTest[] = [
        //----------------
        // Constructor
        //----------------
        {
            category: 'factory',
            title: 'Create from string',
            input: 'String "20190101"',
            expected: '2019-01-01',
            testFn: () => {
                const ret = LocalDate.get('20190101');
                return ret.valueOf();
            }
        },
        {
            category: 'factory',
            title: 'Create from date',
            input: 'new Date(2019, 0, 1)',
            expected: '2019-01-01',
            testFn: () => {
                const d = new Date(2019, 0, 1),
                    ret = LocalDate.from(d);
                return ret.valueOf();
            }
        },
        {
            category: 'factory',
            title: 'Create from moment',
            input: 'moment("20190101")',
            expected: '2019-01-01',
            testFn: () => {
                const d = moment('20190101'),
                    ret = LocalDate.from(d);
                return ret.valueOf();
            }
        },
        {
            category: 'factory',
            title: 'Create from LocalDate',
            input: 'LocalDate.get("20190101")',
            expected: '2019-01-01',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    ret = LocalDate.from(d);
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'Create using LocalDate.today()',
            input: 'LocalDate.today()',
            expected: moment().format('YYYY-MM-DD'),
            testFn: () => {
                const d = LocalDate.today();
                return d.valueOf();
            }
        },

        //----------------
        // Output
        //----------------
        {
            category: 'output',
            title: 'LocalDate.format("YYYY-MM-DD")',
            input: '20190101',
            expected: '2019-01-01',
            testFn: () => {
                const d = LocalDate.get('20190101');
                return d.format('YYYY-MM-DD');
            }
        },
        {
            category: 'output',
            title: 'LocalDate.dayOfWeek()',
            input: '20190101',
            expected: 'Tuesday',
            testFn: () => {
                const d = LocalDate.get('20190101');
                return d.dayOfWeek();
            }
        },

        //----------------
        // Manipulate
        //----------------
        {
            category: 'manipulate',
            title: 'LocalDate.add(1)',
            input: '20190101',
            expected: '2019-01-02',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    ret = d.add(1);
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.add(1, "month")',
            input: '20190101',
            expected: '2019-02-01',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    ret = d.add(1, 'month');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.subtract(1)',
            input: '20190101',
            expected: '2018-12-31',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    ret = d.subtract(1);
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.subtract(1, "month")',
            input: '20190101',
            expected: '2018-12-01',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    ret = d.subtract(1, 'month');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.startOf(1, "year")',
            input: '20190606',
            expected: '2019-01-01',
            testFn: () => {
                const d = LocalDate.get('20190606'),
                    ret = d.startOf('year');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.startOf(1, "month")',
            input: '20190606',
            expected: '2019-06-01',
            testFn: () => {
                const d = LocalDate.get('20190606'),
                    ret = d.startOf('month');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.endOf(1, "year")',
            input: '20190606',
            expected: '2019-12-31',
            testFn: () => {
                const d = LocalDate.get('20190606'),
                    ret = d.endOf('year');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.endOf(1, "month")',
            input: '20190606',
            expected: '2019-06-30',
            testFn: () => {
                const d = LocalDate.get('20190606'),
                    ret = d.endOf('month');
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.nextWeekday() - Thurs',
            input: '20190808',
            expected: '2019-08-09',
            testFn: () => {
                const d = LocalDate.get('20190808'),
                    ret = d.nextWeekday();
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.nextWeekday() - Fri',
            input: '20190809',
            expected: '2019-08-12',
            testFn: () => {
                const d = LocalDate.get('20190809'),
                    ret = d.nextWeekday();
                return ret.valueOf();
            },
            notes: 'nextWeekday() ignores weekends'
        },
        {
            category: 'manipulate',
            title: 'LocalDate.previousWeekday() - Tues',
            input: '20190813',
            expected: '2019-08-12',
            testFn: () => {
                const d = LocalDate.get('20190813'),
                    ret = d.previousWeekday();
                return ret.valueOf();
            }
        },
        {
            category: 'manipulate',
            title: 'LocalDate.previousWeekday() - Mon',
            input: '20190812',
            expected: '2019-08-09',
            testFn: () => {
                const d = LocalDate.get('20190812'),
                    ret = d.previousWeekday();
                return ret.valueOf();
            },
            notes: 'previousWeekday() ignores weekends'
        },

        //----------------
        // Compare
        //----------------
        {
            category: 'compare',
            title: 'LocalDate == LocalDate',
            input: '(20190101) == (20190101)',
            expected: 'true',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    other = LocalDate.get('20190101');
                return d == other;
            }
        },
        {
            category: 'compare',
            title: 'LocalDate === LocalDate',
            input: '(20190101) === (20190101)',
            expected: 'true',
            testFn: () => {
                const d = LocalDate.get('20190101'),
                    other = LocalDate.get('20190101');
                return d === other;
            }
        },
        {
            category: 'compare',
            title: 'LocalDate < LocalDate',
            input: '(20190601) < (20190101)',
            expected: 'false',
            testFn: () => {
                const d = LocalDate.get('20190601'),
                    other = LocalDate.get('20190101');
                return d < other;
            }
        },
        {
            category: 'compare',
            title: 'LocalDate > LocalDate',
            input: '(20190601) > (20190101)',
            expected: 'true',
            testFn: () => {
                const d = LocalDate.get('20190601'),
                    other = LocalDate.get('20190101');
                return d > other;
            }
        }
    ];
}
