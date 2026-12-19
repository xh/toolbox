import {defineConfig} from '@playwright/test';
import config from './playwright.config';

/**
 * Throwaway checks in the gitignored `scratch/` folder, run with `pnpm scratch`. Same login, error
 * monitor and known issues as the suite, with terse output. Its own output folder keeps a scratch
 * run from deleting the suite's results. See "Scratch checks" in README.md.
 */
export default defineConfig({
    ...config,
    testDir: './scratch',
    outputDir: './scratch/results',
    reporter: [['list']],
    timeout: 60_000
});
