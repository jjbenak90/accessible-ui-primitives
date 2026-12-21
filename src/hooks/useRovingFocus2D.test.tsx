import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SpatialItem } from '../lib/rovingFocus2D';
import { useRovingFocus2D } from './useRovingFocus2D';

interface GridNode extends SpatialItem {
	enabled: boolean;
	tier: 'high' | 'low';
}

const GRID_COORDS = {
	col1X: 100,
	col2X: 150,
	col3X: 200,
	row1Y: 100,
	row2Y: 140,
	driftedRowY: 130,
	relaxedSameRowMaxDeltaY: 35,
} as const;

const RECOVERY_COORDS = {
	highX: 100,
	highY: 100,
	low1X: 120,
	low2X: 170,
	lowY: 140,
} as const;

const TAB_INDEX = {
	active: 0,
	inactive: -1,
} as const;

function makeNode(
	overrides: Partial<GridNode> & { id: string; x: number; y: number }
): GridNode {
	return {
		id: overrides.id,
		x: overrides.x,
		y: overrides.y,
		enabled: overrides.enabled ?? true,
		tier: overrides.tier ?? 'low',
	};
}

function makeFakeEvent(key: string) {
	return {
		key,
		preventDefault: vi.fn(),
	};
}

describe('useRovingFocus2D', () => {
	const gridNodes: GridNode[] = [
		makeNode({ id: 'n-1-1', x: GRID_COORDS.col1X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'n-1-2', x: GRID_COORDS.col2X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'n-1-3', x: GRID_COORDS.col3X, y: GRID_COORDS.row1Y }),
		makeNode({ id: 'n-2-1', x: GRID_COORDS.col1X, y: GRID_COORDS.row2Y }),
		makeNode({ id: 'n-2-2', x: GRID_COORDS.col2X, y: GRID_COORDS.row2Y }),
		makeNode({ id: 'n-2-3', x: GRID_COORDS.col3X, y: GRID_COORDS.row2Y }),
	];

	it('initializes activeItemId to first reachable item in reading order and assigns roving tabindex', () => {
		const unsorted = [
			gridNodes[4],
			gridNodes[0],
			gridNodes[2],
			gridNodes[1],
		];
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: unsorted,
			})
		);

		expect(result.current.activeItemId).toBe('n-1-1');
		expect(result.current.getItemTabIndex('n-1-1')).toBe(TAB_INDEX.active);
		expect(result.current.getItemTabIndex('n-1-2')).toBe(
			TAB_INDEX.inactive
		);
		expect(result.current.getItemTabIndex('n-2-2')).toBe(
			TAB_INDEX.inactive
		);
	});

	it('respects a valid selectedId and falls back to first reachable item when selectedId is unreachable', () => {
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
				selectedId: 'n-2-2',
			})
		);

		expect(result.current.activeItemId).toBe('n-2-2');
		expect(result.current.getItemTabIndex('n-2-2')).toBe(TAB_INDEX.active);
		expect(result.current.getItemTabIndex('n-1-1')).toBe(
			TAB_INDEX.inactive
		);

		const disabledNode = makeNode({
			id: 'n-disabled',
			x: GRID_COORDS.col2X,
			y: GRID_COORDS.row1Y,
			enabled: false,
		});
		const { result: fallbackResult } = renderHook(() =>
			useRovingFocus2D({
				items: [gridNodes[0], disabledNode],
				isReachable: (node) => node.enabled,
				selectedId: 'n-disabled',
			})
		);

		expect(fallbackResult.current.activeItemId).toBe('n-1-1');
	});

	it('sets activeItemId to null when no items are reachable and safely handles container Home/End', () => {
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
				isReachable: () => false,
			})
		);

		expect(result.current.activeItemId).toBeNull();
		expect(result.current.getItemTabIndex('n-1-1')).toBe(
			TAB_INDEX.inactive
		);

		const homeEvent = makeFakeEvent('Home');
		act(() => {
			result.current.handleContainerKeyDown(homeEvent);
		});
		expect(homeEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBeNull();
	});

	it('moves roving focus with arrow keys, row wrapping, Home, and End and calls preventDefault', () => {
		const onFocusChange = vi.fn();
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
				onFocusChange,
			})
		);

		const rightEvent = makeFakeEvent('ArrowRight');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[0], rightEvent);
		});
		expect(rightEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-1-2');
		expect(result.current.getItemTabIndex('n-1-2')).toBe(TAB_INDEX.active);
		expect(result.current.getItemTabIndex('n-1-1')).toBe(
			TAB_INDEX.inactive
		);
		expect(onFocusChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ id: 'n-1-2' })
		);

		const downEvent = makeFakeEvent('ArrowDown');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[1], downEvent);
		});
		expect(downEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-2-2');

		const leftEvent = makeFakeEvent('ArrowLeft');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[4], leftEvent);
		});
		expect(result.current.activeItemId).toBe('n-2-1');

		const upEvent = makeFakeEvent('ArrowUp');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[3], upEvent);
		});
		expect(result.current.activeItemId).toBe('n-1-1');

		const wrapLeftEvent = makeFakeEvent('ArrowLeft');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[0], wrapLeftEvent);
		});
		expect(result.current.activeItemId).toBe('n-2-3');

		const wrapRightEvent = makeFakeEvent('ArrowRight');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[5], wrapRightEvent);
		});
		expect(result.current.activeItemId).toBe('n-1-1');

		const endEvent = makeFakeEvent('End');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[0], endEvent);
		});
		expect(endEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-2-3');

		const homeEvent = makeFakeEvent('Home');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[5], homeEvent);
		});
		expect(homeEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-1-1');
	});

	it('forwards sameRowMaxDeltaY to horizontal row matching', () => {
		const angledNodes = [
			makeNode({
				id: 'left',
				x: GRID_COORDS.col1X,
				y: GRID_COORDS.row1Y,
			}),
			makeNode({
				id: 'center',
				x: GRID_COORDS.col2X,
				y: GRID_COORDS.row1Y,
			}),
			makeNode({
				id: 'next-row-left',
				x: GRID_COORDS.col1X,
				y: GRID_COORDS.driftedRowY,
			}),
			makeNode({
				id: 'right-drifted',
				x: GRID_COORDS.col3X,
				y: GRID_COORDS.driftedRowY,
			}),
		];

		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: angledNodes,
				sameRowMaxDeltaY: GRID_COORDS.relaxedSameRowMaxDeltaY,
			})
		);

		act(() => {
			result.current.handleItemKeyDown(
				angledNodes[1],
				makeFakeEvent('ArrowRight')
			);
		});
		expect(result.current.activeItemId).toBe('right-drifted');
	});

	it('supports Home and End on handleContainerKeyDown and ignores unrelated keys', () => {
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
			})
		);

		const endEvent = makeFakeEvent('End');
		act(() => {
			result.current.handleContainerKeyDown(endEvent);
		});
		expect(endEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-2-3');

		const homeEvent = makeFakeEvent('Home');
		act(() => {
			result.current.handleContainerKeyDown(homeEvent);
		});
		expect(homeEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-1-1');

		const tabEvent = makeFakeEvent('Tab');
		act(() => {
			result.current.handleContainerKeyDown(tabEvent);
			result.current.handleItemKeyDown(gridNodes[0], tabEvent);
		});
		expect(tabEvent.preventDefault).not.toHaveBeenCalled();
		expect(result.current.activeItemId).toBe('n-1-1');
	});

	it('triggers onActivate on Enter and Space for reachable items and updates activeItemId', () => {
		const onActivate = vi.fn();
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
				onActivate,
			})
		);

		const enterEvent = makeFakeEvent('Enter');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[1], enterEvent);
		});
		expect(enterEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-1-2');
		expect(onActivate).toHaveBeenCalledWith(gridNodes[1]);

		const spaceEvent = makeFakeEvent(' ');
		act(() => {
			result.current.handleItemKeyDown(gridNodes[4], spaceEvent);
		});
		expect(spaceEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(result.current.activeItemId).toBe('n-2-2');
		expect(onActivate).toHaveBeenCalledWith(gridNodes[4]);
	});

	it('does not activate unreachable items on Enter/Space when isReachable excludes them', () => {
		const disabledNode = makeNode({
			id: 'n-disabled',
			x: GRID_COORDS.col2X,
			y: GRID_COORDS.row1Y,
			enabled: false,
		});
		const onActivate = vi.fn();

		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: [gridNodes[0], disabledNode, gridNodes[2]],
				isReachable: (node) => node.enabled,
				onActivate,
			})
		);

		const enterEvent = makeFakeEvent('Enter');
		act(() => {
			result.current.handleItemKeyDown(disabledNode, enterEvent);
		});

		expect(enterEvent.preventDefault).not.toHaveBeenCalled();
		expect(onActivate).not.toHaveBeenCalled();
	});

	it('allows navigating to and activating all items when isReachable is omitted', () => {
		const disabledNode = makeNode({
			id: 'n-disabled',
			x: GRID_COORDS.col2X,
			y: GRID_COORDS.row1Y,
			enabled: false,
		});
		const onActivate = vi.fn();

		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: [gridNodes[0], disabledNode, gridNodes[2]],
				onActivate,
			})
		);

		act(() => {
			result.current.handleItemKeyDown(
				gridNodes[0],
				makeFakeEvent('ArrowRight')
			);
		});
		expect(result.current.activeItemId).toBe('n-disabled');

		const enterEvent = makeFakeEvent('Enter');
		act(() => {
			result.current.handleItemKeyDown(disabledNode, enterEvent);
		});
		expect(enterEvent.preventDefault).toHaveBeenCalledTimes(1);
		expect(onActivate).toHaveBeenCalledWith(disabledNode);
	});

	it('focusItem focuses registered DOM element with preventScroll, defers if unmounted, and cancels stale pending focus', () => {
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
			})
		);

		const deferredFocusSpy = vi.fn();
		const deferredElement = {
			focus: deferredFocusSpy,
		} as unknown as Element;

		act(() => {
			result.current.focusItem('n-2-3');
		});
		expect(result.current.activeItemId).toBe('n-2-3');
		expect(deferredFocusSpy).not.toHaveBeenCalled();

		act(() => {
			result.current.registerItemElement('n-2-3')(deferredElement);
		});
		expect(deferredFocusSpy).toHaveBeenCalledTimes(1);
		expect(deferredFocusSpy).toHaveBeenCalledWith({ preventScroll: true });

		const staleFocusSpy = vi.fn();
		const activeFocusSpy = vi.fn();
		act(() => {
			result.current.registerItemElement('n-2-3')(null);
			result.current.registerItemElement('n-1-2')({
				focus: activeFocusSpy,
			} as unknown as Element);
			result.current.focusItem('n-2-1');
			result.current.focusItem('n-1-2');
			result.current.registerItemElement('n-2-1')({
				focus: staleFocusSpy,
			} as unknown as Element);
		});

		expect(activeFocusSpy).toHaveBeenCalledTimes(1);
		expect(activeFocusSpy).toHaveBeenCalledWith({ preventScroll: true });
		expect(staleFocusSpy).not.toHaveBeenCalled();
	});

	it('ignores focusItem calls for unknown item IDs', () => {
		const onFocusChange = vi.fn();
		const { result } = renderHook(() =>
			useRovingFocus2D({
				items: gridNodes,
				onFocusChange,
			})
		);

		act(() => {
			result.current.focusItem('missing-node');
		});

		expect(result.current.activeItemId).toBe('n-1-1');
		expect(onFocusChange).not.toHaveBeenCalled();
	});

	it('recovers activeItemId when reachability excludes the focused item, clears all items, and restores them', () => {
		const nodes = [
			makeNode({
				id: 'high-node',
				x: RECOVERY_COORDS.highX,
				y: RECOVERY_COORDS.highY,
				tier: 'high',
			}),
			makeNode({
				id: 'low-node-1',
				x: RECOVERY_COORDS.low1X,
				y: RECOVERY_COORDS.lowY,
				tier: 'low',
			}),
			makeNode({
				id: 'low-node-2',
				x: RECOVERY_COORDS.low2X,
				y: RECOVERY_COORDS.lowY,
				tier: 'low',
			}),
		];

		const onFocusChange = vi.fn();
		const allowAll: (node: GridNode) => boolean = () => true;
		const allowLowOnly = (node: GridNode) => node.tier === 'low';
		const allowNone: (node: GridNode) => boolean = () => false;

		const { result, rerender } = renderHook(
			({ isReachable }: { isReachable: (node: GridNode) => boolean }) =>
				useRovingFocus2D({
					items: nodes,
					isReachable,
					onFocusChange,
				}),
			{ initialProps: { isReachable: allowAll } }
		);

		act(() => {
			result.current.focusItem('high-node');
		});
		expect(result.current.activeItemId).toBe('high-node');

		rerender({ isReachable: allowLowOnly });
		expect(result.current.activeItemId).toBe('low-node-1');
		expect(onFocusChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ id: 'low-node-1' })
		);

		rerender({ isReachable: allowNone });
		expect(result.current.activeItemId).toBeNull();
		expect(onFocusChange).toHaveBeenLastCalledWith(null);

		rerender({ isReachable: allowAll });
		expect(result.current.activeItemId).toBe('high-node');
		expect(onFocusChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ id: 'high-node' })
		);
	});
});
