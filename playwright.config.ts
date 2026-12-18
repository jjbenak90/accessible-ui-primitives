import process from 'node:process';
import { defineConfig, devices } from '@playwright/test';

const STORYBOOK_PORT = 6006;
const STORYBOOK_URL = `http://localhost:${STORYBOOK_PORT}`;
const CI_RETRIES = 2;
const LOCAL_RETRIES = 0;
const SINGLE_WORKER = 1;
const SERVER_STARTUP_TIMEOUT_MS = 120_000;

export default defineConfig({
	testDir: './e2e',
	fullyParallel: false,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? CI_RETRIES : LOCAL_RETRIES,
	workers: SINGLE_WORKER,
	reporter: process.env.CI
		? [['github'], ['html', { open: 'never' }]]
		: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: STORYBOOK_URL,
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
	webServer: {
		command: 'npm run storybook -- --ci',
		url: STORYBOOK_URL,
		reuseExistingServer: !process.env.CI,
		timeout: SERVER_STARTUP_TIMEOUT_MS,
	},
});
