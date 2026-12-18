import type {
    ChatArtifact,
    ChatDataColumn,
    ChatDataFrame,
    ChatDataLoadSpec,
    ChatDataResolveSpec,
    ChatDataSource
} from '@xh/hoist-chat-kit/genui';
import {fromColumnar} from '@xh/hoist-chat-kit/genui';
import {logInfo} from '@xh/hoist/utils/js';

/** A column of a synthetic result, with the function that makes its value for each row. */
export interface SyntheticColumn extends ChatDataColumn {
    /** The value of the column at a row of the result, in the result's own order. */
    value: (row: number) => unknown;
}

/** A result set made on demand: its columns, and how many rows it has. */
export interface SyntheticResult {
    id: string;
    columns: SyntheticColumn[];
    totalRows: number;
}

/** A load that a {@link SyntheticDataSource} served: what was asked, and how many rows went back. */
export interface SyntheticLoadEntry {
    artifactId: string;
    columns: string[];
    offset: number;
    limit: number;
    sortBy: string[];
    rows: number;
}

/** Options for a {@link SyntheticDataSource}. */
export interface SyntheticDataSourceConfig {
    /** The results the source serves. */
    results: SyntheticResult[];

    /**
     * Files that a reply's code wrote, by path, with the id of the result each holds. The source
     * resolves a reference to one of these paths. Default none.
     */
    files?: Record<string, string>;

    /** Shortest delay before a load returns, in ms. Default 100. */
    minDelayMs?: number;

    /** Longest delay before a load returns, in ms. Default 300. */
    maxDelayMs?: number;
}

/**
 * A `ChatDataSource` over results that it makes as they are read, as a server would serve the
 * result sets its tools produced. Each value is a pure function of its row and column, so a row
 * reads the same in every load and every sort.
 *
 * It sorts, as the contract asks: `asc` or `desc`, empty values last in both, and ties in the
 * result's own order. It returns exactly the rows requested, column by column through
 * `fromColumnar()`, after a short delay so that loading states show. It logs each load it
 * serves to the console, and keeps the most recent in `requests`.
 *
 * It also resolves references to `files`, as a backend that announces no artifact would, once the
 * reply that names one has ended. It logs each resolve.
 */
export class SyntheticDataSource implements ChatDataSource {
    readonly sorts = true;

    /** The loads served, oldest first - at most the last 100. */
    readonly requests: SyntheticLoadEntry[] = [];

    private readonly results: Map<string, SyntheticResult>;
    private readonly files: Record<string, string>;
    private readonly minDelayMs: number;
    private readonly maxDelayMs: number;
    // The row order of each sort, by artifact and sorters. Kept for the few most recent.
    private readonly orders = new Map<string, Int32Array>();

    constructor({
        results,
        files = {},
        minDelayMs = 100,
        maxDelayMs = 300
    }: SyntheticDataSourceConfig) {
        this.results = new Map(results.map(it => [it.id, it]));
        this.files = files;
        this.minDelayMs = minDelayMs;
        this.maxDelayMs = maxDelayMs;
    }

    /** The artifact that announces a result, with its columns and row count and no rows. */
    artifact(id: string): ChatArtifact {
        const {columns, totalRows} = this.getResult(id);
        return {id, columns: columns.map(toDataColumn), totalRows};
    }

    /** The result a file holds, as an artifact with its path in `metadata`, or null for none. */
    async resolveAsync({ref, message, signal}: ChatDataResolveSpec): Promise<ChatArtifact> {
        await this.delayAsync(signal);
        const id = Object.hasOwn(this.files, ref) ? this.files[ref] : null;
        logInfo(
            `Resolved ${ref} in message ${message.id}: ${id ?? 'names nothing'}`,
            'SyntheticDataSource'
        );
        return id ? {...this.artifact(id), metadata: {path: ref}} : null;
    }

    async loadAsync(spec: ChatDataLoadSpec): Promise<ChatDataFrame> {
        const {artifactId, columns, offset, limit, sortBy, signal} = spec;
        await this.delayAsync(signal);

        const result = this.getResult(artifactId),
            cols = columns.map(name => {
                const col = result.columns.find(it => it.name === name);
                if (!col) throw new Error(`Unknown column '${name}' of '${artifactId}'.`);
                return col;
            }),
            count = Math.max(0, Math.min(limit, result.totalRows - offset)),
            order = sortBy.length ? this.getOrder(result, sortBy) : null,
            data: Record<string, unknown[]> = {};

        cols.forEach(col => {
            const values = new Array(count);
            for (let idx = 0; idx < count; idx++) {
                values[idx] = col.value(order ? order[offset + idx] : offset + idx);
            }
            data[col.name] = values;
        });

        this.logLoad({artifactId, columns, offset, limit, sortBy, rows: count});
        return fromColumnar({columns: cols.map(toDataColumn), data, totalRows: result.totalRows});
    }

    //------------------
    // Implementation
    //------------------
    private logLoad(entry: SyntheticLoadEntry) {
        this.requests.push(entry);
        if (this.requests.length > 100) this.requests.shift();
        const {artifactId, columns, offset, rows, sortBy} = entry,
            sort = sortBy.length ? `, sorted ${sortBy.join(', ')}` : '';
        logInfo(
            `Loaded ${artifactId}: rows ${offset} to ${offset + rows - 1}${sort}, ` +
                `columns ${columns.join(', ')}`,
            'SyntheticDataSource'
        );
    }

    private getResult(id: string): SyntheticResult {
        const ret = this.results.get(id);
        if (!ret) throw new Error(`Unknown result '${id}'.`);
        return ret;
    }

    // Every row of the result, in the order of the sorters. Empty values go last in either
    // direction, and ties keep the result's own order.
    private getOrder(result: SyntheticResult, sortBy: string[]): Int32Array {
        const key = `${result.id}:${sortBy.join(',')}`,
            cached = this.orders.get(key);
        if (cached) return cached;

        const n = result.totalRows,
            sorters = sortBy.map(it => {
                const [name, dir] = it.split('|'),
                    col = result.columns.find(c => c.name === name);
                if (!col) throw new Error(`Unknown sort column '${name}' of '${result.id}'.`);
                const keys = new Array(n);
                for (let row = 0; row < n; row++) keys[row] = col.value(row);
                return {keys, sign: dir === 'desc' ? -1 : 1};
            }),
            order = Int32Array.from({length: n}, (_, idx) => idx);

        order.sort((a, b) => {
            for (const {keys, sign} of sorters) {
                const left = keys[a],
                    right = keys[b];
                if (left == null || right == null) {
                    if (left == null && right == null) continue;
                    return left == null ? 1 : -1;
                }
                const cmp =
                    typeof left === 'string'
                        ? COLLATOR.compare(left, right as string)
                        : left < right
                          ? -1
                          : left > right
                            ? 1
                            : 0;
                if (cmp) return sign * cmp;
            }
            return a - b;
        });

        this.orders.set(key, order);
        if (this.orders.size > MAX_ORDERS) this.orders.delete(this.orders.keys().next().value);
        return order;
    }

    private delayAsync(signal: AbortSignal): Promise<void> {
        const ms = this.minDelayMs + Math.random() * (this.maxDelayMs - this.minDelayMs);
        return new Promise((resolve, reject) => {
            const abort = () => {
                clearTimeout(timer);
                reject(new DOMException('The load was aborted.', 'AbortError'));
            };
            const timer = setTimeout(() => {
                signal?.removeEventListener('abort', abort);
                resolve();
            }, ms);
            if (signal?.aborted) return abort();
            signal?.addEventListener('abort', abort, {once: true});
        });
    }
}

/**
 * A number in [0, 1) for a row and a salt - the same every time. A hash, so that any row can be
 * made on its own, in any order.
 */
export function rand(row: number, salt: number): number {
    let h = Math.imul(row ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 0x632be5ab, 0xc2b2ae35);
    h ^= h >>> 16;
    h = Math.imul(h, 0x7feb352d);
    h ^= h >>> 15;
    h = Math.imul(h, 0x846ca68b);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/** One of `values`, for a row and a salt. */
export function pick<T>(values: T[], row: number, salt: number): T {
    return values[Math.floor(rand(row, salt) * values.length)];
}

/** Null for about `share` of the rows, else the value. */
export function orNull<T>(share: number, row: number, salt: number, value: () => T): T {
    return rand(row, salt + 7919) < share ? null : value();
}

const COLLATOR = new Intl.Collator(),
    MAX_ORDERS = 8;

function toDataColumn({value, ...column}: SyntheticColumn): ChatDataColumn {
    return column;
}
