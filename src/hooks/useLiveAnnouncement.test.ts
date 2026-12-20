import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLiveAnnouncement } from './useLiveAnnouncement';

const TIMING = {
	defaultDelayMs: 20,
	justBeforeDefaultMs: 19,
	singleTickMs: 1,
	halfDefaultMs: 10,
	pastDefaultMs: 25,
	customDelayMs: 50,
	justBeforeCustomMs: 49,
} as const;

describe('useLiveAnnouncement', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.runOnlyPendingTimers();
		vi.useRealTimers();
	});

	it('initializes both polite and assertive channels as empty strings', () => {
		const { result } = renderHook(() => useLiveAnnouncement());

		expect(result.current.politeMessage).toBe('');
		expect(result.current.assertiveMessage).toBe('');
	});

	it('routes polite and assertive announcements independently and trims whitespace', () => {
		const { result } = renderHook(() => useLiveAnnouncement());

		act(() => {
			result.current.announce('  Settings saved.  ');
			result.current.announce('  Connection lost.  ', 'assertive');
		});

		expect(result.current.politeMessage).toBe('Settings saved.');
		expect(result.current.assertiveMessage).toBe('Connection lost.');
	});

	it('clears the target channel when given an empty or whitespace-only message', () => {
		const { result } = renderHook(() => useLiveAnnouncement());

		act(() => {
			result.current.announce('Initial polite notice', 'polite');
			result.current.announce('Initial assertive notice', 'assertive');
		});
		expect(result.current.politeMessage).toBe('Initial polite notice');
		expect(result.current.assertiveMessage).toBe(
			'Initial assertive notice'
		);

		act(() => {
			result.current.announce('   \n\t  ', 'polite');
			result.current.announce('', 'assertive');
		});

		expect(result.current.politeMessage).toBe('');
		expect(result.current.assertiveMessage).toBe('');
	});

	it('cycles duplicate polite messages through an empty clear before restoring after 20ms', () => {
		const { result } = renderHook(() => useLiveAnnouncement());
		const message = '12 matching items out of 40 total.';

		act(() => {
			result.current.announce(message, 'polite');
		});
		expect(result.current.politeMessage).toBe(message);

		act(() => {
			result.current.announce(`  ${message}  `, 'polite');
		});
		expect(result.current.politeMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.justBeforeDefaultMs);
		});
		expect(result.current.politeMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.singleTickMs);
		});
		expect(result.current.politeMessage).toBe(message);
	});

	it('cycles duplicate assertive messages through an empty clear before restoring after 20ms', () => {
		const { result } = renderHook(() => useLiveAnnouncement());
		const alertText = 'No items match the current filters.';

		act(() => {
			result.current.announce(alertText, 'assertive');
		});
		expect(result.current.assertiveMessage).toBe(alertText);

		act(() => {
			result.current.announce(alertText, 'assertive');
		});
		expect(result.current.assertiveMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.defaultDelayMs);
		});
		expect(result.current.assertiveMessage).toBe(alertText);
	});

	it('supports custom reannounceDelayMs without affecting independent channels', () => {
		const { result } = renderHook(() =>
			useLiveAnnouncement({ reannounceDelayMs: TIMING.customDelayMs })
		);

		act(() => {
			result.current.announce('Saved', 'polite');
		});
		act(() => {
			result.current.announce('Saved', 'polite');
			result.current.announce('Urgent warning', 'assertive');
		});

		expect(result.current.politeMessage).toBe('');
		expect(result.current.assertiveMessage).toBe('Urgent warning');

		act(() => {
			vi.advanceTimersByTime(TIMING.justBeforeCustomMs);
		});
		expect(result.current.politeMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.singleTickMs);
		});
		expect(result.current.politeMessage).toBe('Saved');
		expect(result.current.assertiveMessage).toBe('Urgent warning');
	});

	it('cancels a pending duplicate-reset timer if a newer announcement arrives early on the same channel', () => {
		const { result } = renderHook(() => useLiveAnnouncement());

		act(() => {
			result.current.announce('First message', 'polite');
		});
		act(() => {
			result.current.announce('First message', 'polite');
		});
		expect(result.current.politeMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.halfDefaultMs);
			result.current.announce('Second message', 'polite');
		});
		expect(result.current.politeMessage).toBe('Second message');

		act(() => {
			vi.advanceTimersByTime(TIMING.pastDefaultMs);
		});
		expect(result.current.politeMessage).toBe('Second message');
	});

	it('clears both channels, cancels in-flight reset timers, and resets duplicate tracking via clearAnnouncements', () => {
		const { result } = renderHook(() => useLiveAnnouncement());

		act(() => {
			result.current.announce('Polite text', 'polite');
			result.current.announce('Assertive text', 'assertive');
		});
		act(() => {
			result.current.announce('Polite text', 'polite');
		});

		act(() => {
			result.current.clearAnnouncements();
		});
		expect(result.current.politeMessage).toBe('');
		expect(result.current.assertiveMessage).toBe('');

		act(() => {
			vi.advanceTimersByTime(TIMING.pastDefaultMs);
		});
		expect(result.current.politeMessage).toBe('');

		act(() => {
			result.current.announce('Polite text', 'polite');
		});
		expect(result.current.politeMessage).toBe('Polite text');
	});

	it('cleans up pending timers cleanly on unmount without warnings', () => {
		const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
		const { result, unmount } = renderHook(() => useLiveAnnouncement());

		act(() => {
			result.current.announce('Repeat me', 'polite');
		});
		act(() => {
			result.current.announce('Repeat me', 'polite');
		});

		unmount();
		expect(clearTimeoutSpy).toHaveBeenCalled();
		clearTimeoutSpy.mockRestore();
	});
});
