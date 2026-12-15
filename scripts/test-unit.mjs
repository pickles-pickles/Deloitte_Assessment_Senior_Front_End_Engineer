
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const result = spawnSync(
    process.execPath,
    [
        'node_modules/@angular/cli/bin/ng.js',
        'test',
        '--watch=false',
        '--browsers=ChromeHeadless',
    ],
    {
        stdio: 'inherit',
        env: {
            ...process.env,
            CHROME_BIN: chromium.executablePath(),
        },
    },
);

process.exit(result.status ?? 1);
