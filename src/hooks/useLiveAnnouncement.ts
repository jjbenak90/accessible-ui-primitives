import { useCallback, useEffect, useRef, useState } from 'react';

export type AnnouncementPoliteness = 'polite' | 'assertive';

const DEFAULT_REANNOUNCE_DELAY_MS = 20;

export interface UseLiveAnnouncementOptions {
	/**
	 * Delay in milliseconds used to briefly clear an identical message before
	 * restoring it so assistive technologies reliably speak repeated updates.
	 * Defaults to `20`.
	 */
	reannounceDelayMs?: number;
}

export interface LiveAnnouncementState {
	politeMessage: string;
	assertiveMessage: string;
}

export interface UseLiveAnnouncementResult extends LiveAnnouncementState {
	/** Announces a trimmed message on the chosen politeness channel (defaults to `'polite'`). */
	announce: (message: string, politeness?: AnnouncementPoliteness) => void;
	/** Cancels pending re-announcement timers and clears both channels. */
	clearAnnouncements: () => void;
}

/**
 * Manages polite and assertive ARIA live-region messages for screen readers.
 * Re-announcing an identical string cycles through a brief empty clear so
 * assistive technologies reliably speak repeated updates.
 */
export function useLiveAnnouncement(
	options: UseLiveAnnouncementOptions = {}
): UseLiveAnnouncementResult {
	const { reannounceDelayMs = DEFAULT_REANNOUNCE_DELAY_MS } = options;

	const [politeMessage, setPoliteMessage] = useState('');
	const [assertiveMessage, setAssertiveMessage] = useState('');

	const politeTimeoutRef = useRef<number | null>(null);
	const assertiveTimeoutRef = useRef<number | null>(null);
	const lastPoliteRef = useRef('');
	const lastAssertiveRef = useRef('');

	const clearChannelTimeout = useCallback(
		(timerRef: { current: number | null }) => {
			if (timerRef.current !== null) {
				window.clearTimeout(timerRef.current);
				timerRef.current = null;
			}
		},
		[]
	);

	useEffect(() => {
		return () => {
			clearChannelTimeout(politeTimeoutRef);
			clearChannelTimeout(assertiveTimeoutRef);
		};
	}, [clearChannelTimeout]);

	const setChannelMessage = useCallback(
		(
			message: string,
			setter: (next: string) => void,
			lastRef: { current: string },
			timerRef: { current: number | null }
		) => {
			const normalized = message.trim();
			clearChannelTimeout(timerRef);

			if (!normalized) {
				lastRef.current = '';
				setter('');
				return;
			}

			if (lastRef.current === normalized) {
				setter('');
				timerRef.current = window.setTimeout(() => {
					lastRef.current = normalized;
					setter(normalized);
					timerRef.current = null;
				}, reannounceDelayMs);
				return;
			}

			lastRef.current = normalized;
			setter(normalized);
		},
		[clearChannelTimeout, reannounceDelayMs]
	);

	const announce = useCallback(
		(message: string, politeness: AnnouncementPoliteness = 'polite') => {
			if (politeness === 'assertive') {
				setChannelMessage(
					message,
					setAssertiveMessage,
					lastAssertiveRef,
					assertiveTimeoutRef
				);
				return;
			}

			setChannelMessage(
				message,
				setPoliteMessage,
				lastPoliteRef,
				politeTimeoutRef
			);
		},
		[setChannelMessage]
	);

	const clearAnnouncements = useCallback(() => {
		clearChannelTimeout(politeTimeoutRef);
		clearChannelTimeout(assertiveTimeoutRef);
		lastPoliteRef.current = '';
		lastAssertiveRef.current = '';
		setPoliteMessage('');
		setAssertiveMessage('');
	}, [clearChannelTimeout]);

	return {
		politeMessage,
		assertiveMessage,
		announce,
		clearAnnouncements,
	};
}
