import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useFocusReturn } from './useFocusReturn';

function FocusReturnHarness() {
	const [isOpen, setIsOpen] = useState(false);
	useFocusReturn(isOpen);

	return (
		<div>
			<button type="button" onClick={() => setIsOpen(true)}>
				Open Panel
			</button>
			<button type="button" onClick={() => setIsOpen(true)}>
				Second Trigger
			</button>
			{isOpen ? (
				<div role="dialog" aria-label="Sample Panel">
					<button type="button" onClick={() => setIsOpen(false)}>
						Close Panel
					</button>
				</div>
			) : null}
		</div>
	);
}

function MountedWhileOpenChild() {
	useFocusReturn(true);
	return (
		<div role="dialog" aria-label="Inline Open Dialog">
			<button type="button">Inside Action</button>
		</div>
	);
}

describe('useFocusReturn', () => {
	it('does not prematurely restore focus when opening and restores focus to trigger on close', async () => {
		const user = userEvent.setup();
		render(<FocusReturnHarness />);

		const openButton = await screen.findByRole('button', {
			name: /open panel/i,
		});
		openButton.focus();
		const focusSpy = vi.spyOn(openButton, 'focus');

		// Activate via Enter so clicking does not issue an extra native focus() call
		await user.keyboard('{Enter}');
		expect(document.activeElement).toBe(openButton);

		// Opening should not trigger a spurious focus() call from cleanup
		expect(focusSpy).not.toHaveBeenCalled();

		const closeButton = await screen.findByRole('button', {
			name: /close panel/i,
		});
		await user.click(closeButton);

		expect(
			screen.queryByRole('dialog', { name: /sample panel/i })
		).not.toBeInTheDocument();
		expect(document.activeElement).toBe(openButton);
		expect(focusSpy).toHaveBeenCalledTimes(1);
	});

	it('tracks the latest trigger across repeated open and close cycles', async () => {
		const user = userEvent.setup();
		render(<FocusReturnHarness />);

		const firstTrigger = await screen.findByRole('button', {
			name: /open panel/i,
		});
		const secondTrigger = await screen.findByRole('button', {
			name: /second trigger/i,
		});

		await user.click(firstTrigger);
		await user.click(
			await screen.findByRole('button', { name: /close panel/i })
		);
		expect(document.activeElement).toBe(firstTrigger);

		await user.click(secondTrigger);
		await user.click(
			await screen.findByRole('button', { name: /close panel/i })
		);
		expect(document.activeElement).toBe(secondTrigger);
	});

	it('restores focus to the trigger when unmounting while still open', async () => {
		const user = userEvent.setup();

		function UnmountWhileOpenHost() {
			const [mounted, setMounted] = useState(false);
			return (
				<div>
					<button type="button" onClick={() => setMounted(true)}>
						Mount Dialog
					</button>
					<button type="button" onClick={() => setMounted(false)}>
						Force Unmount
					</button>
					{mounted ? <MountedWhileOpenChild /> : null}
				</div>
			);
		}

		render(
			<StrictMode>
				<UnmountWhileOpenHost />
			</StrictMode>
		);

		const mountButton = await screen.findByRole('button', {
			name: /mount dialog/i,
		});
		await user.click(mountButton);

		const insideButton = await screen.findByRole('button', {
			name: /inside action/i,
		});
		insideButton.focus();
		expect(document.activeElement).toBe(insideButton);

		const unmountButton = await screen.findByRole('button', {
			name: /force unmount/i,
		});
		await user.click(unmountButton);

		expect(
			screen.queryByRole('dialog', { name: /inline open dialog/i })
		).not.toBeInTheDocument();
		expect(document.activeElement).toBe(mountButton);
	});

	it('restores focus to a focusable SVGElement trigger on close', async () => {
		const user = userEvent.setup();

		function SvgTriggerHarness() {
			const [isOpen, setIsOpen] = useState(false);
			useFocusReturn(isOpen);

			return (
				<div>
					<svg
						width="40"
						height="40"
						aria-label="Interactive graphic"
					>
						<g
							role="button"
							tabIndex={0}
							aria-label="Interactive SVG node"
							onKeyDown={(event) => {
								if (event.key === '?') {
									setIsOpen(true);
								}
							}}
						>
							<circle cx="20" cy="20" r="10" />
						</g>
					</svg>
					{isOpen ? (
						<div role="dialog" aria-label="SVG Help Dialog">
							<button
								type="button"
								onClick={() => setIsOpen(false)}
							>
								Close SVG Dialog
							</button>
						</div>
					) : null}
				</div>
			);
		}

		render(<SvgTriggerHarness />);

		const svgNode = await screen.findByRole('button', {
			name: /interactive svg node/i,
		});
		(svgNode as unknown as SVGElement).focus();
		expect(document.activeElement).toBe(svgNode);

		await user.keyboard('?');

		const closeButton = await screen.findByRole('button', {
			name: /close svg dialog/i,
		});
		await user.click(closeButton);

		expect(
			screen.queryByRole('dialog', { name: /svg help dialog/i })
		).not.toBeInTheDocument();
		expect(document.activeElement).toBe(svgNode);
	});
});
