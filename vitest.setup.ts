import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { toHaveNoViolations } from 'jest-axe';
import { afterEach, expect, vi } from 'vitest';

expect.extend(toHaveNoViolations);

// @testing-library/react checks globalThis.jest to flush its 0ms drain timer
// when Vitest fake timers are active.
(globalThis as Record<string, unknown>).jest = {
	advanceTimersByTime: vi.advanceTimersByTime.bind(vi),
};

afterEach(() => {
	cleanup();
});
