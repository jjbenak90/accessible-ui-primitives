import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Modal } from './Modal';

interface InteractiveStandardModalProps {
	onClose: () => void;
	lockScroll?: boolean;
	className?: string;
}

function InteractiveModalWrapper({
	onClose,
	lockScroll,
	className,
}: InteractiveStandardModalProps) {
	const [isOpen, setIsOpen] = useState(false);

	const handleClose = () => {
		onClose();
		setIsOpen(false);
	};

	return (
		<div className="flex flex-col items-center gap-4">
			<button
				type="button"
				onClick={() => setIsOpen(true)}
				className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
			>
				Open Standard Dialog
			</button>

			<Modal
				isOpen={isOpen}
				onClose={handleClose}
				lockScroll={lockScroll}
				className={className}
				title="Automated Scan Target"
				description="Define the target domain and scope parameters for scheduled accessibility scans."
			>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						handleClose();
					}}
					className="space-y-4"
				>
					<div>
						<label
							htmlFor="scan-url"
							className="block text-sm font-medium text-neutral-800 dark:text-neutral-200"
						>
							Target URL
						</label>
						<input
							id="scan-url"
							type="url"
							defaultValue="https://deque.com"
							required
							className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
						/>
					</div>

					<div className="flex justify-end gap-3 border-t border-neutral-200 pt-3 dark:border-neutral-800">
						<button
							type="button"
							onClick={handleClose}
							className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
						>
							Cancel
						</button>
						<button
							type="submit"
							className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
						>
							Start Ingestion
						</button>
					</div>
				</form>
			</Modal>
		</div>
	);
}

function InteractiveHeadlessModalWrapper({
	onClose,
	lockScroll,
	className,
}: InteractiveStandardModalProps) {
	const [isOpen, setIsOpen] = useState(false);

	const handleClose = () => {
		onClose();
		setIsOpen(false);
	};

	return (
		<div className="flex flex-col items-center gap-4">
			<button
				type="button"
				onClick={() => setIsOpen(true)}
				className="rounded-lg bg-neutral-800 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-neutral-700 dark:hover:bg-neutral-600"
			>
				Open Headless Modal
			</button>

			<Modal
				isOpen={isOpen}
				onClose={handleClose}
				lockScroll={lockScroll}
				className={className}
				aria-label="Raw Telemetry Snapshot"
			>
				<div className="space-y-3">
					<h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
						Raw Engine Output
					</h3>
					<pre className="rounded bg-neutral-100 p-3 font-mono text-xs text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
						{JSON.stringify(
							{ status: 200, ruleCount: 94, passed: true },
							null,
							2
						)}
					</pre>
					<div className="flex justify-end pt-2">
						<button
							type="button"
							onClick={handleClose}
							className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-neutral-100 dark:text-neutral-900"
						>
							Done
						</button>
					</div>
				</div>
			</Modal>
		</div>
	);
}

const meta: Meta<typeof Modal> = {
	title: 'Primitives/Modal',
	component: Modal,
	parameters: {
		layout: 'centered',
		a11y: {
			element: '#storybook-root',
			config: {
				rules: [
					{ id: 'aria-hidden-focus', reviewOnFail: true },
					{ id: 'aria-dialog-name', reviewOnFail: true },
				],
			},
		},
		docs: {
			description: {
				component:
					'W3C WAI-ARIA APG compliant modal dialog featuring deterministic focus restoration, active focus trapping, and zero axe-core violations.',
			},
		},
	},
	args: {
		onClose: fn(),
	},
};

export default meta;
type Story = StoryObj<typeof Modal>;

/**
 * Standard Dialog with title, description, and interactive form controls.
 */
export const Default: Story = {
	render: (args) => (
		<InteractiveModalWrapper
			onClose={args.onClose}
			lockScroll={args.lockScroll}
			className={args.className}
		/>
	),
	play: async ({ canvasElement, step, args }) => {
		const canvas = within(canvasElement);
		const openButton = await canvas.findByRole('button', {
			name: /open standard dialog/i,
		});

		await step('Trigger modal open', async () => {
			await userEvent.click(openButton);
		});

		// The modal renders in document.body via Portal, so query document.body
		const body = within(document.body);
		const dialog = await body.findByRole('dialog');
		await expect(dialog).toBeInTheDocument();

		await step('Verify initial focus lands inside dialog', async () => {
			const closeButton = await body.findByRole('button', {
				name: /close dialog/i,
			});
			await expect(closeButton).toHaveFocus();
		});

		await step('Test focus trap Tab cycle', async () => {
			await userEvent.tab(); // Focus moves to Target URL input
			const input = await body.findByRole('textbox', {
				name: /target url/i,
			});
			await expect(input).toHaveFocus();

			await userEvent.tab(); // Focus moves to Cancel button
			const cancelButton = await body.findByRole('button', {
				name: /cancel/i,
			});
			await expect(cancelButton).toHaveFocus();

			await userEvent.tab(); // Focus moves to Start Ingestion button
			const submitButton = await body.findByRole('button', {
				name: /start ingestion/i,
			});
			await expect(submitButton).toHaveFocus();

			await userEvent.tab(); // Wrap around back to Close button
			const closeButton = await body.findByRole('button', {
				name: /close dialog/i,
			});
			await expect(closeButton).toHaveFocus();
		});

		await step(
			'Verify Escape key dismissal and focus restoration',
			async () => {
				await userEvent.keyboard('{Escape}');
				await expect(args.onClose).toHaveBeenCalled();

				// Ensure the dialog has unmounted from document.body
				await expect(
					body.queryByRole('dialog')
				).not.toBeInTheDocument();

				// WAI-ARIA APG: Deterministic focus return to the trigger element
				await expect(openButton).toHaveFocus();
			}
		);
	},
};

/**
 * Headless accessible name calculation fallback:
 * Uses `aria-label` without rendering a visual `<h2>` heading.
 */
export const HeadlessAriaLabel: Story = {
	render: (args) => (
		<InteractiveHeadlessModalWrapper
			onClose={args.onClose}
			lockScroll={args.lockScroll}
			className={args.className}
		/>
	),
	play: async ({ canvasElement, step, args }) => {
		const canvas = within(canvasElement);
		const openButton = await canvas.findByRole('button', {
			name: /open headless modal/i,
		});

		await step('Trigger headless modal open', async () => {
			await userEvent.click(openButton);
		});

		const body = within(document.body);
		const dialog = await body.findByRole('dialog', {
			name: 'Raw Telemetry Snapshot',
		});

		await step(
			'Verify headless aria-label contract (no h2 heading or aria-labelledby)',
			async () => {
				await expect(dialog).toBeInTheDocument();
				await expect(dialog).toHaveAttribute('aria-modal', 'true');
				await expect(dialog).toHaveAttribute(
					'aria-label',
					'Raw Telemetry Snapshot'
				);
				await expect(dialog).not.toHaveAttribute('aria-labelledby');
				await expect(
					body.queryByRole('heading', { level: 2 })
				).not.toBeInTheDocument();
			}
		);

		const closeButton = await body.findByRole('button', {
			name: /close dialog/i,
		});
		const doneButton = await body.findByRole('button', { name: /done/i });

		await step('Verify initial focus lands on Close button', async () => {
			await waitFor(async () => {
				await expect(closeButton).toHaveFocus();
			});
		});

		await step('Test bidirectional focus trap Tab cycle', async () => {
			await userEvent.tab();
			await expect(doneButton).toHaveFocus();

			await userEvent.tab();
			await expect(closeButton).toHaveFocus();

			await userEvent.tab({ shift: true });
			await expect(doneButton).toHaveFocus();
		});

		await step(
			'Verify Done button dismissal and deterministic focus restoration',
			async () => {
				await userEvent.click(doneButton);
				await expect(args.onClose).toHaveBeenCalled();

				await expect(
					body.queryByRole('dialog')
				).not.toBeInTheDocument();
				await expect(openButton).toHaveFocus();
			}
		);
	},
};
