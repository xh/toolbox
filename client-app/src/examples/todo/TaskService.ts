import {HoistService, XH} from '@xh/hoist/core';
import {LocalDate} from '@xh/hoist/utils/datetime';
import {differenceBy} from 'lodash';

/**
 * Service to manage fetching, updating and persisting tasks.
 * Tasks are persisted in session storage, starting from a set of default tasks.
 */
export class TaskService extends HoistService {
    static instance: TaskService;

    async getAsync(): Promise<Task[]> {
        return XH.sessionStorageService.get(TASKS_KEY, defaultTasks()).map(it => {
            const dueDate = LocalDate.get(it.dueDate),
                complete = it.complete;

            let dueDateGroup;
            if (complete) {
                dueDateGroup = 'Complete';
            } else if (!dueDate) {
                dueDateGroup = 'Upcoming';
            } else if (dueDate.isToday) {
                dueDateGroup = 'Today';
            } else if (dueDate < LocalDate.today()) {
                dueDateGroup = 'Overdue';
            } else {
                dueDateGroup = 'Upcoming';
            }

            return {...it, dueDate, dueDateGroup};
        });
    }

    async addAsync(task: Task) {
        let curr = await this.getAsync(),
            updated = [...curr, task];
        this.saveTasks(updated);
    }

    async editAsync(tasks: Task[]) {
        let curr = await this.getAsync(),
            updated = differenceBy(curr, tasks, 'id');
        updated = [...updated, ...tasks];
        this.saveTasks(updated);
    }

    async deleteAsync(tasks: Task[]) {
        let curr = await this.getAsync(),
            updated = differenceBy(curr, tasks, 'id');
        this.saveTasks(updated);
    }

    async toggleCompleteAsync(tasks: Task[]) {
        tasks = tasks.map(task => ({...task, complete: !task.complete}));
        return this.editAsync(tasks);
    }

    async resetToDefaultTasksAsync() {
        XH.sessionStorageService.remove(TASKS_KEY);
    }

    //------------------
    // Implementation
    //------------------
    private saveTasks(tasks) {
        XH.sessionStorageService.set(
            TASKS_KEY,
            tasks.map(it => ({...it, dueDate: it.dueDate?.toString()}))
        );
    }
}

const TASKS_KEY = 'todoTasks';

// The tasks a new session starts with, all due today.
const defaultTasks = () => {
    const dueDate = LocalDate.today().toString();
    return [
        'Set up MySQL DB called "toolbox".',
        'Update Instance Config file "toolbox.yml" with the new values for "dbHost", "dbSchema", "dbUser", and "dbPassword".',
        'Update Instance Config file "toolbox.yml" key "useH2" to "false".',
        'Restart the Grails Server.'
    ].map((description, idx) => ({id: idx + 1, description, complete: false, dueDate}));
};

interface Task {
    id: number;
    description?: string;
    complete?: boolean;
    dueDate?: LocalDate;
    dueDateGroup?: string;
}
