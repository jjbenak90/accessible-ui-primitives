import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Caches the active element when an interactive layer opens and restores focus
 * when the layer closes or unmounts.
 *
 * @param isOpen - Whether the containing interactive primitive is active.
 */
export function useFocusReturn(isOpen: boolean): void {
	const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);
	const wasOpenRef = useRef(false);

	// Capture the active trigger synchronously before layout paint and focus trap mutations
	useLayoutEffect(() => {
		if (isOpen && !wasOpenRef.current) {
			previouslyFocusedElementRef.current =
				document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;
		}
	}, [isOpen]);

	// Restore focus when transitioning from open -> closed (runs after sibling cleanups like useInert)
	useEffect(() => {
		if (wasOpenRef.current && !isOpen) {
			const target = previouslyFocusedElementRef.current;
			previouslyFocusedElementRef.current = null;
			if (target?.isConnected) {
				target.focus();
			}
		}
		wasOpenRef.current = isOpen;
	}, [isOpen]);

	// Fallback cleanup if the host component unmounts while still open
	useEffect(() => {
		return () => {
			if (wasOpenRef.current) {
				const target = previouslyFocusedElementRef.current;
				previouslyFocusedElementRef.current = null;
				wasOpenRef.current = false;
				if (target?.isConnected) {
					target.focus();
				}
			}
		};
	}, []);
}
