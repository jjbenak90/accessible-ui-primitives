import { describe, expect, it } from 'vitest';
import {
	DEFAULT_ROW_BAND_TOLERANCE,
	getNextFocusedItemId,
	isSpatialNavigationKey,
	sortItemsInReadingOrder,
	type SpatialItem,
} from './rovingFocus2D';

interface TestNode extends SpatialItem {
	enabled: boolean;
	group: string;
}

const SORT_COORDS = {
	row1Y: 100,
	row1LeftJitterY: 101,
	row1MidJitterY: 99.5,
	row2Y: 200,
	row1LeftX: 100,
	row1MidX: 150,
	row1RightX: 250,
	row2LeftX: 120,
	row2RightX: 300,
	tieX: 150,
	tieY: 150,
} as const;

const GRID_COORDS = {
	col1X: 100,
	col2X: 150,
	col2ShiftedX: 155,
	col3X: 200,
	col3ShiftedX: 210,
	row1Y: 100,
	row2Y: 140,
	row3Y: 180,
} as const;

const ANGLED_ROW_COORDS = {
	leftX: 100,
	centerX: 150,
	rightX: 200,
	flatY: 100,
	driftedY: 130,
	relaxedSameRowMaxDeltaY: 35,
} as const;

const VERTICAL_CHOICE_COORDS = {
	originX: 150,
	originY: 100,
	offsetX: 180,
	closerY: 140,
	fartherY: 150,
} as const;

const RECOVERY_COORDS = {
	leftX: 60,
	centerX: 100,
	rightX: 180,
	rowY: 100,
} as const;

const SNAP_FALLBACK_COORDS = {
	originX: 100,
	originY: 100,
	closerX: 130,
	closerY: 160,
	farX: 220,
	farY: 260,
} as const;

const CUSTOM_ROW_BAND = {
	tolerance: 25,
	baseY: 100,
	offsetY: 120,
} as const;

function makeNode(
	overrides: Partial<TestNode> & { id: string; x: number; y: number }
): TestNode {
	return {
		id: overrides.id,
		x: overrides.x,
		y: overrides.y,
		enabled: overrides.enabled ?? true,
		group: overrides.group ?? 'default',
	};
}

describe('isSpatialNavigationKey', () => {
	it('accepts all six supported spatial navigation keys', () => {
		for (const key of [
			'ArrowLeft',
			'ArrowRight',
			'ArrowUp',
			'ArrowDown',
			'Home',
			'End',
		] as const) {
			expect(isSpatialNavigationKey(key)).toBe(true);
		}
	});

	it('rejects non-navigation keys, whitespace, and casing mismatches', () => {
		for (const invalidKey of [
			'Enter',
			' ',
			'Escape',
			'Tab',
			'PageUp',
			'PageDown',
			'arrowleft',
			'HOME',
			'',
		]) {
			expect(isSpatialNavigationKey(invalidKey)).toBe(false);
		}
	});
});

describe('sortItemsInReadingOrder', () => {
	it('sorts top-to-bottom by row band, then left-to-right by x, ignoring small jitter', () => {
		const nodes = [
			makeNode({
				id: 'row2-right',
				x: SORT_COORDS.row2RightX,
				y: SORT_COORDS.row2Y,
			}),
			makeNode({
				id: 'row1-right',
				x: SORT_COORDS.row1RightX,
				y: SORT_COORDS.row1Y,
			}),
			makeNode({
				id: 'row1-left-jitter',
				x: SORT_COORDS.row1LeftX,
				y: SORT_COORDS.row1LeftJitterY,
			}),
			makeNode({
				id: 'row1-mid-jitter',
				x: SORT_COORDS.row1MidX,
				y: SORT_COORDS.row1MidJitterY,
			}),
			makeNode({
				id: 'row2-left',
				x: SORT_COORDS.row2LeftX,
				y: SORT_COORDS.row2Y,
			}),
		];

		const sorted = sortItemsInReadingOrder(nodes);
		expect(sorted.map((node) => node.id)).toEqual([
			'row1-left-jitter',
			'row1-mid-jitter',
			'row1-right',
			'row2-left',
			'row2-right',
		]);
	});

	it('breaks exact coordinate ties deterministically by id and does not mutate input', () => {
		const a = makeNode({
			id: 'item-b',
			x: SORT_COORDS.tieX,
			y: SORT_COORDS.tieY,
		});
		const b = makeNode({
			id: 'item-a',
			x: SORT_COORDS.tieX,
			y: SORT_COORDS.tieY,
		});
		const original = [a, b];

		const sorted = sortItemsInReadingOrder(original);
		expect(sorted.map((node) => node.id)).toEqual(['item-a', 'item-b']);
		expect(original.map((node) => node.id)).toEqual(['item-b', 'item-a']);
	});

	it('respects custom rowBandTolerance when grouping offset rows', () => {
		const nodes = [
			makeNode({
				id: 'right-higher',
				x: SORT_COORDS.row1RightX,
				y: CUSTOM_ROW_BAND.baseY,
			}),
			makeNode({
				id: 'left-lower',
				x: SORT_COORDS.row1LeftX,
				y: CUSTOM_ROW_BAND.offsetY,
			}),
		];

		// Default tolerance (12) puts them in separate row bands
		expect(
			sortItemsInReadingOrder(nodes, DEFAULT_ROW_BAND_TOLERANCE).map(
				(n) => n.id
			)
		).toEqual(['right-higher', 'left-lower']);

		// Larger tolerance (25) bands them together and sorts left-to-right
		expect(
			sortItemsInReadingOrder(nodes, CUSTOM_ROW_BAND.tolerance).map(
				(n) => n.id
			)
		).toEqual(['left-lower', 'right-higher']);
	});
});

describe('getNextFocusedItemId', () => {
	const gridNodes: TestNode[] = [
		makeNode({ id: 'r1-c1', x: GRID_COORDS.col1X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'r1-c2', x: GRID_COORDS.col2X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'r1-c3', x: GRID_COORDS.col3X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'r2-c1', x: GRID_COORDS.col1X, y: GRID_COORDS.row2Y }),
		makeNode({
			id: 'r2-c2',
			x: GRID_COORDS.col2ShiftedX,
			y: GRID_COORDS.row2Y,
		}),
		makeNode({
			id: 'r2-c3',
			x: GRID_COORDS.col3ShiftedX,
			y: GRID_COORDS.row2Y,
		}),
		makeNode({ id: 'r3-c1', x: GRID_COORDS.col1X, y: GRID_COORDS.row3Y }),
		makeNode({ id: 'r3-c2', x: GRID_COORDS.col2X, y: GRID_COORDS.row3Y }),
		makeNode({ id: 'r3-c3', x: GRID_COORDS.col3X, y: GRID_COORDS.row3Y }),
	];

	it('returns null when item list is empty or no items satisfy isReachable', () => {
		expect(
			getNextFocusedItemId({
				items: [],
				currentId: null,
				key: 'Home',
			})
		).toBeNull();

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r1-c1',
				key: 'ArrowRight',
				isReachable: () => false,
			})
		).toBeNull();
	});

	it('handles Home and End across reachable items', () => {
		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c2',
				key: 'Home',
			})
		).toBe('r1-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r1-c1',
				key: 'End',
			})
		).toBe('r3-c3');
	});

	it('moves left, right, up, and down along the 2D grid', () => {
		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c2',
				key: 'ArrowLeft',
			})
		).toBe('r2-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c2',
				key: 'ArrowRight',
			})
		).toBe('r2-c3');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c2',
				key: 'ArrowUp',
			})
		).toBe('r1-c2');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c2',
				key: 'ArrowDown',
			})
		).toBe('r3-c2');
	});

	it('stays on current item at vertical boundaries and wraps horizontally across rows and ends', () => {
		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r1-c1',
				key: 'ArrowUp',
			})
		).toBe('r1-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r3-c3',
				key: 'ArrowDown',
			})
		).toBe('r3-c3');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r1-c3',
				key: 'ArrowRight',
			})
		).toBe('r2-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r2-c1',
				key: 'ArrowLeft',
			})
		).toBe('r1-c3');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r3-c3',
				key: 'ArrowRight',
			})
		).toBe('r1-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r1-c1',
				key: 'ArrowLeft',
			})
		).toBe('r3-c3');
	});

	it('respects sameRowMaxDeltaY before wrapping to the next row on horizontal movement', () => {
		const angledNodes = [
			makeNode({
				id: 'left-flat',
				x: ANGLED_ROW_COORDS.leftX,
				y: ANGLED_ROW_COORDS.flatY,
			}),
			makeNode({
				id: 'center',
				x: ANGLED_ROW_COORDS.centerX,
				y: ANGLED_ROW_COORDS.flatY,
			}),
			makeNode({
				id: 'next-row-left',
				x: ANGLED_ROW_COORDS.leftX,
				y: ANGLED_ROW_COORDS.driftedY,
			}),
			makeNode({
				id: 'right-drifted',
				x: ANGLED_ROW_COORDS.rightX,
				y: ANGLED_ROW_COORDS.driftedY,
			}),
		];

		expect(
			getNextFocusedItemId({
				items: angledNodes,
				currentId: 'center',
				key: 'ArrowRight',
			})
		).toBe('next-row-left');

		expect(
			getNextFocusedItemId({
				items: angledNodes,
				currentId: 'center',
				key: 'ArrowRight',
				sameRowMaxDeltaY: ANGLED_ROW_COORDS.relaxedSameRowMaxDeltaY,
			})
		).toBe('right-drifted');
	});

	it('weights cross-axis drift when choosing vertical candidates', () => {
		const verticalChoiceNodes = [
			makeNode({
				id: 'origin',
				x: VERTICAL_CHOICE_COORDS.originX,
				y: VERTICAL_CHOICE_COORDS.originY,
			}),
			makeNode({
				id: 'offset-closer',
				x: VERTICAL_CHOICE_COORDS.offsetX,
				y: VERTICAL_CHOICE_COORDS.closerY,
			}),
			makeNode({
				id: 'aligned-farther',
				x: VERTICAL_CHOICE_COORDS.originX,
				y: VERTICAL_CHOICE_COORDS.fartherY,
			}),
		];

		expect(
			getNextFocusedItemId({
				items: verticalChoiceNodes,
				currentId: 'origin',
				key: 'ArrowDown',
			})
		).toBe('aligned-farther');
	});

	it('skips unreachable items when isReachable is provided, and reaches them when omitted', () => {
		const nodesWithDisabledMiddle = [
			makeNode({
				id: 'n1',
				x: GRID_COORDS.col1X,
				y: GRID_COORDS.row1Y,
				enabled: true,
			}),
			makeNode({
				id: 'n2-disabled',
				x: GRID_COORDS.col2X,
				y: GRID_COORDS.row1Y,
				enabled: false,
			}),
			makeNode({
				id: 'n3',
				x: GRID_COORDS.col3X,
				y: GRID_COORDS.row1Y,
				enabled: true,
			}),
		];

		expect(
			getNextFocusedItemId({
				items: nodesWithDisabledMiddle,
				currentId: 'n1',
				key: 'ArrowRight',
				isReachable: (node) => node.enabled,
			})
		).toBe('n3');

		expect(
			getNextFocusedItemId({
				items: nodesWithDisabledMiddle,
				currentId: 'n1',
				key: 'ArrowRight',
			})
		).toBe('n2-disabled');
	});

	it('recovers cleanly if currentId is null or no longer reachable', () => {
		const nodes = [
			makeNode({
				id: 'left-ok',
				x: RECOVERY_COORDS.leftX,
				y: RECOVERY_COORDS.rowY,
				enabled: true,
			}),
			makeNode({
				id: 'filtered-center',
				x: RECOVERY_COORDS.centerX,
				y: RECOVERY_COORDS.rowY,
				enabled: false,
			}),
			makeNode({
				id: 'right-ok',
				x: RECOVERY_COORDS.rightX,
				y: RECOVERY_COORDS.rowY,
				enabled: true,
			}),
		];

		expect(
			getNextFocusedItemId({
				items: nodes,
				currentId: null,
				key: 'ArrowRight',
				isReachable: (node) => node.enabled,
			})
		).toBe('left-ok');

		expect(
			getNextFocusedItemId({
				items: nodes,
				currentId: 'filtered-center',
				key: 'ArrowRight',
				isReachable: (node) => node.enabled,
			})
		).toBe('right-ok');
	});

	it('snaps to the spatially closest reachable item when an unreachable item has no directional neighbor', () => {
		const nodes = [
			makeNode({
				id: 'filtered-top-left',
				x: SNAP_FALLBACK_COORDS.originX,
				y: SNAP_FALLBACK_COORDS.originY,
				enabled: false,
			}),
			makeNode({
				id: 'far-below',
				x: SNAP_FALLBACK_COORDS.farX,
				y: SNAP_FALLBACK_COORDS.farY,
				enabled: true,
			}),
			makeNode({
				id: 'closer-below',
				x: SNAP_FALLBACK_COORDS.closerX,
				y: SNAP_FALLBACK_COORDS.closerY,
				enabled: true,
			}),
		];

		expect(
			getNextFocusedItemId({
				items: nodes,
				currentId: 'filtered-top-left',
				key: 'ArrowUp',
				isReachable: (node) => node.enabled,
			})
		).toBe('closer-below');

		expect(
			getNextFocusedItemId({
				items: nodes,
				currentId: 'filtered-top-left',
				key: 'ArrowLeft',
				isReachable: (node) => node.enabled,
			})
		).toBe('closer-below');
	});

	it('traverses multi-cluster offset row bands cleanly without sideways vertical capture', () => {
		// Left cluster at y = 300, 342, 384; Center cluster offset by -8px at y = 296, 338, 380;
		// Right cluster at y = 300, 342, 384; Bottom cluster below at y = 545.
		const multiClusterNodes = [
			makeNode({ id: 'west-r1-1', x: 155, y: 300, group: 'west' }),
			makeNode({ id: 'west-r1-2', x: 197, y: 300, group: 'west' }),
			makeNode({ id: 'west-r2-1', x: 155, y: 342, group: 'west' }),
			makeNode({ id: 'west-r3-2', x: 197, y: 384, group: 'west' }),
			makeNode({ id: 'center-r1-1', x: 370, y: 296, group: 'center' }),
			makeNode({ id: 'center-r3-1', x: 370, y: 380, group: 'center' }),
			makeNode({ id: 'east-r1-1', x: 715, y: 300, group: 'east' }),
			makeNode({ id: 'bottom-r1-1', x: 370, y: 545, group: 'bottom' }),
		];

		const ordered = sortItemsInReadingOrder(multiClusterNodes);
		const expectedIds = ordered.map((node) => node.id);

		// Forward ArrowRight walks every item once and loops last -> first
		const forwardWalk: string[] = [];
		let currentId: string | null = expectedIds[0];
		for (let i = 0; i < expectedIds.length; i++) {
			forwardWalk.push(currentId!);
			currentId = getNextFocusedItemId({
				items: multiClusterNodes,
				currentId,
				key: 'ArrowRight',
			});
		}
		expect(forwardWalk).toEqual(expectedIds);
		expect(currentId).toBe(expectedIds[0]);

		// Cross-cluster row edge wrap: east row 1 -> west row 2
		expect(
			getNextFocusedItemId({
				items: multiClusterNodes,
				currentId: 'east-r1-1',
				key: 'ArrowRight',
			})
		).toBe('west-r2-1');

		// Vertical ArrowDown from center row 3 (y=380) skips west row 3 (y=384, within ROW_BAND_TOLERANCE)
		// and lands directly on bottom row 1 (y=545)
		expect(
			getNextFocusedItemId({
				items: multiClusterNodes,
				currentId: 'center-r3-1',
				key: 'ArrowDown',
			})
		).toBe('bottom-r1-1');

		// Vertical ArrowUp from west row 3 (y=384) goes up to west row 2 (y=342), not sideways to center row 3 (y=380)
		expect(
			getNextFocusedItemId({
				items: multiClusterNodes,
				currentId: 'west-r3-2',
				key: 'ArrowUp',
			})
		).toBe('west-r2-1');
	});

	it('wraps ArrowLeft and ArrowRight cleanly across a filtered two-item subset', () => {
		const subsetPredicate = (node: TestNode) =>
			node.id === 'r3-c1' || node.id === 'r3-c3';

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r3-c3',
				key: 'ArrowRight',
				isReachable: subsetPredicate,
			})
		).toBe('r3-c1');

		expect(
			getNextFocusedItemId({
				items: gridNodes,
				currentId: 'r3-c1',
				key: 'ArrowLeft',
				isReachable: subsetPredicate,
			})
		).toBe('r3-c3');
	});
});
