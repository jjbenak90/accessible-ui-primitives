import { useEffect, type RefObject } from 'react';

// Tracks how many active modal layers currently hold an `inert` lock on each sibling node.
const inertRefCounts = new WeakMap<HTMLElement, number>();

/**
 * Applies the HTML `inert` attribute to sibling elements of the active portal container
 * so background trees are frozen from keyboard, pointer, and assistive technology access.
 * Uses per-element reference counting so closing a nested dialog never unfreezes
 * background content while an outer dialog remains open.
 *
 * @param isOpen - Whether the modal layer is currently active.
 * @param portalRef - Ref to the active portal root element mounted under `document.body`.
 */
export function useInert(
	isOpen: boolean,
	portalRef: RefObject<HTMLElement | null>
): void {
	useEffect(() => {
		if (!isOpen || !portalRef.current || typeof document === 'undefined') {
			return;
		}

		const portalElement = portalRef.current;

		// Find all other top-level elements attached to document.body (e.g. #root or #storybook-root)
		const candidateSiblings = Array.from(document.body.children).filter(
			(el): el is HTMLElement =>
				el !== portalElement &&
				el instanceof HTMLElement &&
				!['SCRIPT', 'STYLE'].includes(el.tagName) &&
				!el.querySelector('[role="dialog"]')
		);

		const lockedSiblings: HTMLElement[] = [];

		candidateSiblings.forEach((el) => {
			const currentCount = inertRefCounts.get(el) ?? 0;

			// Respect pre-existing inert attributes that were not applied by useInert
			if (currentCount === 0 && el.hasAttribute('inert')) {
				return;
			}

			inertRefCounts.set(el, currentCount + 1);
			if (currentCount === 0) {
				el.setAttribute('inert', '');
			}
			lockedSiblings.push(el);
		});

		return () => {
			lockedSiblings.forEach((el) => {
				const nextCount = (inertRefCounts.get(el) ?? 0) - 1;
				if (nextCount <= 0) {
					inertRefCounts.delete(el);
					el.removeAttribute('inert');
				} else {
					inertRefCounts.set(el, nextCount);
				}
			});
		};
	}, [isOpen, portalRef]);
}
