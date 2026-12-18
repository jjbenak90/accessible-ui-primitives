import type { ModalStackEntry } from './Modal.types';

const modalStack: ModalStackEntry[] = [];

const handleGlobalEscape = (event: KeyboardEvent): void => {
	if (event.key !== 'Escape' || modalStack.length === 0) return;

	event.preventDefault();
	event.stopPropagation();
	event.stopImmediatePropagation();

	// 1. If focus is inside one of the modals, close that modal (LIFO search)
	for (let i = modalStack.length - 1; i >= 0; i--) {
		const entry = modalStack[i];
		if (
			entry.container.contains(document.activeElement) ||
			entry.backdrop.contains(document.activeElement)
		) {
			entry.onClose();
			return;
		}
	}

	// 2. Fallback: If focus is not inside a modal, find the topmost dialog in the DOM
	const openDialogs = Array.from(
		document.querySelectorAll<HTMLElement>('[role="dialog"]')
	);
	const topmostDialog = openDialogs[openDialogs.length - 1];

	if (topmostDialog) {
		const matchingEntry = modalStack.find(
			(entry) =>
				entry.container === topmostDialog ||
				entry.container.contains(topmostDialog)
		);
		if (matchingEntry) {
			matchingEntry.onClose();
			return;
		}
	}

	// 3. Last-resort fallback to top of stack
	modalStack[modalStack.length - 1]?.onClose();
};

/**
 * Registers an active modal in the shared LIFO Escape-key stack and returns
 * a cleanup function that unregisters it and removes the global listener when empty.
 */
export function registerModalStackEntry(entry: ModalStackEntry): () => void {
	if (modalStack.length === 0) {
		document.addEventListener('keydown', handleGlobalEscape, true);
	}

	modalStack.push(entry);

	return () => {
		const idx = modalStack.indexOf(entry);
		if (idx !== -1) {
			modalStack.splice(idx, 1);
		}
		if (modalStack.length === 0) {
			document.removeEventListener('keydown', handleGlobalEscape, true);
		}
	};
}

/**
 * Resets the module-level modal stack and removes the global Escape listener.
 * Intended strictly for unit/integration test isolation.
 */
export function _resetModalStackForTesting(): void {
	modalStack.length = 0;
	document.removeEventListener('keydown', handleGlobalEscape, true);
}
