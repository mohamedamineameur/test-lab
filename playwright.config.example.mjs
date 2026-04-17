import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './example/pw',
    reporter: [['./src/playwrightReporter.js']],
    fullyParallel: false,
    workers: 1,
    use: {
        headless: true,
    },
});
