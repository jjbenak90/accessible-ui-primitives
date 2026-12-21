export type SpatialNavigationKey =
	'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End';

export interface SpatialItem {
	id: string;
	x: number;
	y: number;
}

export interface RovingFocus2DOptions<T extends SpatialItem = SpatialItem> {
	/** All spatial items in the composite 2D widget */
	items: readonly T[];
	/** ID of the currently focused item (if any) */
	currentId: string | null;
	/** Keyboard navigation key pressed */
	key: SpatialNavigationKey;
	/**
	 * Optional predicate filtering which items can receive focus.
	 * Defaults to all items being reachable.
	 */
	isReachable?: (item: T) => boolean;
	/**
	 * Maximum vertical delta allowed when matching neighbors on the same
	 * horizontal row for ArrowLeft / ArrowRight. Defaults to `24`.
	 */
	sameRowMaxDeltaY?: number;
	/**
	 * Maximum vertical delta used to group slightly offset items into the same
	 * visual row band for reading order and vertical movement. Defaults to `12`.
	 */
	rowBandTolerance?: number;
}

export const DEFAULT_SAME_ROW_MAX_DELTA_Y = 24;
export const DEFAULT_ROW_BAND_TOLERANCE = 12;

const COORDINATE_JITTER_TOLERANCE = 2;

const DIRECTIONAL_SCORING_WEIGHTS = {
	horizontalCrossAxis: 4,
	verticalPrimaryAxis: 2,
} as const;

export function isSpatialNavigationKey(
	key: string
): key is SpatialNavigationKey {
	return (
		key === 'ArrowLeft' ||
		key === 'ArrowRight' ||
		key === 'ArrowUp' ||
		key === 'ArrowDown' ||
		key === 'Home' ||
		key === 'End'
	);
}

/**
 * Sorts 2D spatial items into a deterministic reading order: groups items into
 * horizontal row bands within `rowBandTolerance` units, then sorts each band
 * left-to-right by `x`, breaking coordinate ties deterministically by `id`.
 */
export function sortItemsInReadingOrder<T extends SpatialItem>(
	items: readonly T[],
	rowBandTolerance = DEFAULT_ROW_BAND_TOLERANCE
): T[] {
	if (items.length <= 1) {
		return [...items];
	}

	const byY = [...items].sort((a, b) => {
		const dy = a.y - b.y;
		if (dy !== 0) return dy;
		const dx = a.x - b.x;
		if (dx !== 0) return dx;
		return a.id.localeCompare(b.id);
	});

	const bands: T[][] = [];
	let currentBand: T[] = [byY[0]];
	let bandAnchorY = byY[0].y;

	for (let i = 1; i < byY.length; i++) {
		const item = byY[i];
		if (item.y - bandAnchorY <= rowBandTolerance) {
			currentBand.push(item);
		} else {
			bands.push(currentBand);
			currentBand = [item];
			bandAnchorY = item.y;
		}
	}
	bands.push(currentBand);

	return bands.flatMap((band) =>
		band.sort((a, b) => {
			const dx = a.x - b.x;
			if (Math.abs(dx) > COORDINATE_JITTER_TOLERANCE) return dx;
			return a.id.localeCompare(b.id);
		})
	);
}

/**
 * Picks the closest candidate item in a target direction using weighted
 * primary/secondary axis distance so 2D layouts feel natural.
 */
function pickDirectionalCandidate<T extends SpatialItem>(
	current: T,
	candidates: readonly T[],
	direction: 'left' | 'right' | 'up' | 'down',
	sameRowMaxDeltaY: number,
	rowBandTolerance: number
): T | null {
	const filtered = candidates.filter((candidate) => {
		if (candidate.id === current.id) return false;

		const dx = candidate.x - current.x;
		const dy = candidate.y - current.y;

		switch (direction) {
			case 'left':
				return (
					dx < -COORDINATE_JITTER_TOLERANCE &&
					Math.abs(dy) <= sameRowMaxDeltaY
				);
			case 'right':
				return (
					dx > COORDINATE_JITTER_TOLERANCE &&
					Math.abs(dy) <= sameRowMaxDeltaY
				);
			case 'up':
				return dy < -rowBandTolerance;
			case 'down':
				return dy > rowBandTolerance;
		}
	});

	if (filtered.length === 0) {
		return null;
	}

	let bestItem = filtered[0];
	let bestScore = Number.POSITIVE_INFINITY;

	for (const candidate of filtered) {
		const dx = Math.abs(candidate.x - current.x);
		const dy = Math.abs(candidate.y - current.y);

		const score =
			direction === 'left' || direction === 'right'
				? dx + dy * DIRECTIONAL_SCORING_WEIGHTS.horizontalCrossAxis
				: dy * DIRECTIONAL_SCORING_WEIGHTS.verticalPrimaryAxis + dx;

		if (score < bestScore) {
			bestScore = score;
			bestItem = candidate;
		}
	}

	return bestItem;
}

function findClosestReachableItem<T extends SpatialItem>(
	origin: T,
	reachable: readonly T[]
): T {
	let closest = reachable[0];
	let bestDistanceSq = Number.POSITIVE_INFINITY;

	for (const candidate of reachable) {
		const dx = candidate.x - origin.x;
		const dy = candidate.y - origin.y;
		const distanceSq = dx * dx + dy * dy;

		if (distanceSq < bestDistanceSq) {
			bestDistanceSq = distanceSq;
			closest = candidate;
		}
	}

	return closest;
}

function findWrappedHorizontalItem<T extends SpatialItem>(
	reachable: readonly T[],
	currentId: string,
	key: 'ArrowLeft' | 'ArrowRight'
): T | null {
	const currentIndex = reachable.findIndex((item) => item.id === currentId);
	if (currentIndex === -1) {
		return null;
	}

	const offset = key === 'ArrowRight' ? 1 : -1;
	const wrappedIndex =
		(currentIndex + offset + reachable.length) % reachable.length;
	return reachable[wrappedIndex];
}

/**
 * Computes the next item ID for 2D roving tabindex keyboard navigation.
 * Guarantees the returned ID is always present in the reachable set (or `null`
 * if no reachable items exist).
 */
export function getNextFocusedItemId<T extends SpatialItem>({
	items,
	currentId,
	key,
	isReachable,
	sameRowMaxDeltaY = DEFAULT_SAME_ROW_MAX_DELTA_Y,
	rowBandTolerance = DEFAULT_ROW_BAND_TOLERANCE,
}: RovingFocus2DOptions<T>): string | null {
	const baseReachable = isReachable ? items.filter(isReachable) : items;
	const reachable = sortItemsInReadingOrder(baseReachable, rowBandTolerance);

	if (reachable.length === 0) {
		return null;
	}

	if (key === 'Home') {
		return reachable[0].id;
	}

	if (key === 'End') {
		return reachable[reachable.length - 1].id;
	}

	const reachableCurrent = reachable.find((item) => item.id === currentId);
	const currentItem =
		reachableCurrent ?? items.find((item) => item.id === currentId);

	if (!currentItem) {
		return reachable[0].id;
	}

	const directionMap: Record<
		Exclude<SpatialNavigationKey, 'Home' | 'End'>,
		'left' | 'right' | 'up' | 'down'
	> = {
		ArrowLeft: 'left',
		ArrowRight: 'right',
		ArrowUp: 'up',
		ArrowDown: 'down',
	};

	const nextItem = pickDirectionalCandidate(
		currentItem,
		reachable,
		directionMap[key],
		sameRowMaxDeltaY,
		rowBandTolerance
	);

	if (nextItem) {
		return nextItem.id;
	}

	if (reachableCurrent && (key === 'ArrowLeft' || key === 'ArrowRight')) {
		const wrappedItem = findWrappedHorizontalItem(
			reachable,
			reachableCurrent.id,
			key
		);
		if (wrappedItem) {
			return wrappedItem.id;
		}
	}

	return reachableCurrent
		? reachableCurrent.id
		: findClosestReachableItem(currentItem, reachable).id;
}
