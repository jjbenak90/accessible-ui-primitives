import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	getNextFocusedItemId,
	isSpatialNavigationKey,
	sortItemsInReadingOrder,
	type SpatialItem,
} from '../lib/rovingFocus2D';

export interface UseRovingFocus2DOptions<T extends SpatialItem = SpatialItem> {
	/** All spatial items in the 2D composite widget */
	items: readonly T[];
	/**
	 * Optional predicate filtering which items can receive focus and keyboard activation.
	 * Defaults to all items being reachable.
	 */
	isReachable?: (item: T) => boolean;
	/** Currently selected item ID (used as initial active slot when reachable) */
	selectedId?: string | null;
	/** Called when a user activates an item via keyboard (`Enter` or `Space`) */
	onActivate?: (item: T) => void;
	/** Called whenever active roving focus moves to an item (or `null` when none are reachable) */
	onFocusChange?: (item: T | null) => void;
	/** Maximum vertical delta allowed when matching neighbors on the same horizontal row */
	sameRowMaxDeltaY?: number;
	/** Maximum vertical delta used to band offset items into the same visual row */
	rowBandTolerance?: number;
}

export interface UseRovingFocus2DResult<T extends SpatialItem = SpatialItem> {
	/** Item ID currently holding the roving `tabindex="0"` slot */
	activeItemId: string | null;
	/** Explicitly moves roving focus and DOM focus to a target item ID */
	focusItem: (itemId: string) => void;
	/** Returns roving `tabIndex` (`0` for the active item, `-1` for all others) */
	getItemTabIndex: (itemId: string) => 0 | -1;
	/** Ref callback registrable on each interactive item DOM element */
	registerItemElement: (itemId: string) => (element: Element | null) => void;
	/** KeyDown handler for individual item elements */
	handleItemKeyDown: (
		item: T,
		event: {
			key: string;
			preventDefault: () => void;
		}
	) => void;
	/** KeyDown handler for the widget container (e.g., `Home`/`End` entry or fallback) */
	handleContainerKeyDown: (event: {
		key: string;
		preventDefault: () => void;
	}) => void;
}

type FocusableElement = Element & {
	focus?: (options?: FocusOptions) => void;
};

function focusElementIfPossible(element: Element | undefined): boolean {
	const focusable = element as FocusableElement | undefined;
	if (!focusable?.focus) {
		return false;
	}
	focusable.focus({ preventScroll: true });
	return true;
}

/**
 * Manages 2D spatial roving `tabIndex` keyboard navigation across arbitrary
 * `{ id, x, y }` items, handling directional moves, row/end horizontal wrapping,
 * DOM focus flushing for late-mounting nodes, and automatic recovery when
 * filtering removes the active item.
 */
export function useRovingFocus2D<T extends SpatialItem = SpatialItem>({
	items,
	isReachable,
	selectedId = null,
	onActivate,
	onFocusChange,
	sameRowMaxDeltaY,
	rowBandTolerance,
}: UseRovingFocus2DOptions<T>): UseRovingFocus2DResult<T> {
	const itemById = useMemo(
		() => new Map(items.map((item) => [item.id, item])),
		[items]
	);

	const reachableItems = useMemo(() => {
		const base = isReachable ? items.filter(isReachable) : items;
		return sortItemsInReadingOrder(base, rowBandTolerance);
	}, [items, isReachable, rowBandTolerance]);

	const initialItemId = useMemo(() => {
		if (
			selectedId &&
			reachableItems.some((item) => item.id === selectedId)
		) {
			return selectedId;
		}
		return reachableItems[0]?.id ?? null;
	}, [selectedId, reachableItems]);

	const [rawActiveItemId, setRawActiveItemId] = useState<string | null>(
		initialItemId
	);
	const elementMapRef = useRef(new Map<string, Element>());
	const pendingFocusItemIdRef = useRef<string | null>(null);

	// Derive valid activeItemId synchronously so filter/reachability changes
	// recover cleanly without cascading setState-in-effect renders.
	const activeItemId = useMemo(() => {
		if (reachableItems.length === 0) {
			return null;
		}
		if (
			rawActiveItemId !== null &&
			reachableItems.some((item) => item.id === rawActiveItemId)
		) {
			return rawActiveItemId;
		}
		return (
			getNextFocusedItemId({
				items,
				currentId: rawActiveItemId,
				key: 'ArrowDown',
				isReachable,
				sameRowMaxDeltaY,
				rowBandTolerance,
			}) ?? reachableItems[0].id
		);
	}, [
		isReachable,
		items,
		rawActiveItemId,
		reachableItems,
		rowBandTolerance,
		sameRowMaxDeltaY,
	]);

	const lastNotifiedItemIdRef = useRef<string | null>(activeItemId);

	const moveFocusToItemId = useCallback(
		(targetItemId: string | null, shouldFocusDom: boolean) => {
			setRawActiveItemId(targetItemId);
			lastNotifiedItemIdRef.current = targetItemId;
			const targetItem = targetItemId
				? (itemById.get(targetItemId) ?? null)
				: null;
			onFocusChange?.(targetItem);

			pendingFocusItemIdRef.current = null;
			if (!shouldFocusDom || !targetItemId) {
				return;
			}

			if (
				!focusElementIfPossible(elementMapRef.current.get(targetItemId))
			) {
				pendingFocusItemIdRef.current = targetItemId;
			}
		},
		[itemById, onFocusChange]
	);

	// Notify listener when derived activeItemId changes due to reachability recovery.
	useEffect(() => {
		if (lastNotifiedItemIdRef.current === activeItemId) {
			return;
		}
		lastNotifiedItemIdRef.current = activeItemId;
		onFocusChange?.(
			activeItemId ? (itemById.get(activeItemId) ?? null) : null
		);
	}, [activeItemId, itemById, onFocusChange]);

	// Flush any DOM focus request that arrived before the target element mounted.
	useEffect(() => {
		const pendingId = pendingFocusItemIdRef.current;
		if (!pendingId || pendingId !== activeItemId) {
			return;
		}

		if (focusElementIfPossible(elementMapRef.current.get(pendingId))) {
			pendingFocusItemIdRef.current = null;
		}
	}, [activeItemId, reachableItems]);

	const focusItem = useCallback(
		(itemId: string) => {
			if (!itemById.has(itemId)) {
				return;
			}
			moveFocusToItemId(itemId, true);
		},
		[itemById, moveFocusToItemId]
	);

	const getItemTabIndex = useCallback(
		(itemId: string): 0 | -1 => {
			if (activeItemId === itemId) {
				return 0;
			}
			if (activeItemId === null && reachableItems[0]?.id === itemId) {
				return 0;
			}
			return -1;
		},
		[activeItemId, reachableItems]
	);

	const registerItemElement = useCallback(
		(itemId: string) => (element: Element | null) => {
			if (element) {
				elementMapRef.current.set(itemId, element);
				if (
					pendingFocusItemIdRef.current === itemId &&
					focusElementIfPossible(element)
				) {
					pendingFocusItemIdRef.current = null;
				}
			} else {
				elementMapRef.current.delete(itemId);
			}
		},
		[]
	);

	const handleItemKeyDown = useCallback(
		(item: T, event: { key: string; preventDefault: () => void }) => {
			if (isSpatialNavigationKey(event.key)) {
				event.preventDefault();
				const nextItemId = getNextFocusedItemId({
					items,
					currentId: item.id,
					key: event.key,
					isReachable,
					sameRowMaxDeltaY,
					rowBandTolerance,
				});
				moveFocusToItemId(nextItemId, true);
				return;
			}

			if (event.key === 'Enter' || event.key === ' ') {
				if (isReachable && !isReachable(item)) {
					return;
				}
				event.preventDefault();
				setRawActiveItemId(item.id);
				onActivate?.(item);
			}
		},
		[
			isReachable,
			items,
			moveFocusToItemId,
			onActivate,
			rowBandTolerance,
			sameRowMaxDeltaY,
		]
	);

	const handleContainerKeyDown = useCallback(
		(event: { key: string; preventDefault: () => void }) => {
			if (event.key === 'Home' || event.key === 'End') {
				event.preventDefault();
				const targetItemId = getNextFocusedItemId({
					items,
					currentId: activeItemId,
					key: event.key,
					isReachable,
					sameRowMaxDeltaY,
					rowBandTolerance,
				});
				moveFocusToItemId(targetItemId, true);
			}
		},
		[
			activeItemId,
			isReachable,
			items,
			moveFocusToItemId,
			rowBandTolerance,
			sameRowMaxDeltaY,
		]
	);

	return {
		activeItemId,
		focusItem,
		getItemTabIndex,
		registerItemElement,
		handleItemKeyDown,
		handleContainerKeyDown,
	};
}
