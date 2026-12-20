import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useRef } from 'react';
import { useArgs } from 'storybook/preview-api';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useLiveAnnouncement } from '../../hooks/useLiveAnnouncement';
import { LiveRegion, type LiveRegionProps } from './LiveRegion';

const BUTTON_CLASSES =
	'cursor-pointer rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

const ALERT_BUTTON_CLASSES =
	'cursor-pointer rounded-md border border-red-300 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-800 transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

function ChannelInspector({
	politeMessage,
	assertiveMessage,
}: Pick<LiveRegionProps, 'politeMessage' | 'assertiveMessage'>) {
	const politeTextClass = politeMessage ? 'text-slate-900' : 'text-slate-500';
	const assertiveTextClass = assertiveMessage
		? 'text-red-800'
		: 'text-slate-500';

	return (
		<div
			aria-hidden="true"
			className="mt-4 grid gap-3 rounded-lg border border-slate-300 bg-slate-50 p-4 font-sans text-sm text-slate-900"
		>
			<div>
				<strong className="text-sky-700">
					Polite channel (role=&quot;status&quot;):
				</strong>
				<div
					className={`mt-1 min-h-6 rounded-md border border-slate-200 bg-white px-3 py-2 ${politeTextClass}`}
				>
					{politeMessage || '(empty)'}
				</div>
			</div>

			<div>
				<strong className="text-red-700">
					Assertive channel (role=&quot;alert&quot;):
				</strong>
				<div
					className={`mt-1 min-h-6 rounded-md border border-slate-200 bg-white px-3 py-2 ${assertiveTextClass}`}
				>
					{assertiveMessage || '(empty)'}
				</div>
			</div>
		</div>
	);
}

interface InteractiveLiveRegionWrapperProps extends LiveRegionProps {
	onSyncArgs: (
		next: Partial<
			Pick<LiveRegionProps, 'politeMessage' | 'assertiveMessage'>
		>
	) => void;
}

function InteractiveLiveRegionWrapper({
	id,
	politeMessage: controlPoliteMessage,
	assertiveMessage: controlAssertiveMessage,
	onSyncArgs,
}: InteractiveLiveRegionWrapperProps) {
	const { politeMessage, assertiveMessage, announce, clearAnnouncements } =
		useLiveAnnouncement();

	const lastSyncedRef = useRef({ polite: '', assertive: '' });
	const onSyncArgsRef = useRef(onSyncArgs);

	useEffect(() => {
		onSyncArgsRef.current = onSyncArgs;
	});

	// Push hook state updates outward into Storybook Controls
	useEffect(() => {
		if (
			lastSyncedRef.current.polite === politeMessage &&
			lastSyncedRef.current.assertive === assertiveMessage
		) {
			return;
		}
		lastSyncedRef.current = {
			polite: politeMessage,
			assertive: assertiveMessage,
		};
		onSyncArgsRef.current({ politeMessage, assertiveMessage });
	}, [politeMessage, assertiveMessage]);

	// Forward direct edits made in the Storybook Controls panel into useLiveAnnouncement
	useEffect(() => {
		if (controlPoliteMessage !== lastSyncedRef.current.polite) {
			lastSyncedRef.current.polite = controlPoliteMessage;
			announce(controlPoliteMessage, 'polite');
		}
	}, [controlPoliteMessage, announce]);

	useEffect(() => {
		if (controlAssertiveMessage !== lastSyncedRef.current.assertive) {
			lastSyncedRef.current.assertive = controlAssertiveMessage;
			announce(controlAssertiveMessage, 'assertive');
		}
	}, [controlAssertiveMessage, announce]);

	return (
		<div className="mx-auto max-w-3xl font-sans">
			<p className="mt-0 mb-3 text-sm text-slate-700">
				Trigger announcements below with a screen reader (e.g. Windows
				Narrator or NVDA) active, or edit the Storybook Controls
				directly. The visual mirror is marked{' '}
				<code>aria-hidden=&quot;true&quot;</code> so only the real{' '}
				<code>LiveRegion</code> is spoken. Click{' '}
				<strong>Save Status (Polite)</strong> twice to test duplicate
				re-announcement via <code>useLiveAnnouncement</code>.
			</p>

			<div className="flex flex-wrap gap-2">
				<button
					type="button"
					className={BUTTON_CLASSES}
					onClick={() =>
						announce('Settings saved successfully.', 'polite')
					}
				>
					Save Status (Polite)
				</button>
				<button
					type="button"
					className={BUTTON_CLASSES}
					onClick={() =>
						announce(
							'5 matching items out of 40 total available.',
							'polite'
						)
					}
				>
					Filter Count (Polite)
				</button>
				<button
					type="button"
					className={ALERT_BUTTON_CLASSES}
					onClick={() =>
						announce(
							'No items match the current filters. Reset filters to view all items.',
							'assertive'
						)
					}
				>
					Zero Matches (Assertive)
				</button>
				<button
					type="button"
					className={BUTTON_CLASSES}
					onClick={clearAnnouncements}
				>
					Clear All
				</button>
			</div>

			<ChannelInspector
				politeMessage={politeMessage}
				assertiveMessage={assertiveMessage}
			/>

			<LiveRegion
				id={id}
				politeMessage={politeMessage}
				assertiveMessage={assertiveMessage}
			/>
		</div>
	);
}

function InteractiveAnnouncerStory(args: LiveRegionProps) {
	const [, updateArgs] = useArgs<LiveRegionProps>();

	return (
		<InteractiveLiveRegionWrapper
			{...args}
			onSyncArgs={(next) => updateArgs(next)}
		/>
	);
}

const meta: Meta<typeof LiveRegion> = {
	title: 'Primitives/LiveRegion',
	component: LiveRegion,
	parameters: {
		layout: 'padded',
	},
	args: {
		id: 'live-region',
		politeMessage: '',
		assertiveMessage: '',
	},
};

export default meta;
type Story = StoryObj<typeof LiveRegion>;

export const InteractiveAnnouncer: Story = {
	render: InteractiveAnnouncerStory,
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const politeRegion = await canvas.findByRole('status');
		const assertiveRegion = await canvas.findByRole('alert');

		await step(
			'Verify both live regions mount empty with implicit roles and sr-only',
			async () => {
				await expect(politeRegion).toHaveAttribute(
					'aria-atomic',
					'true'
				);
				await expect(politeRegion).not.toHaveAttribute('aria-live');
				await expect(politeRegion).toHaveClass('sr-only');
				await expect(politeRegion).toHaveTextContent('');

				await expect(assertiveRegion).toHaveAttribute(
					'aria-atomic',
					'true'
				);
				await expect(assertiveRegion).not.toHaveAttribute('aria-live');
				await expect(assertiveRegion).toHaveClass('sr-only');
				await expect(assertiveRegion).toHaveTextContent('');
			}
		);

		await step(
			'Trigger polite save status and duplicate re-announcement without moving focus',
			async () => {
				const saveButton = await canvas.findByRole('button', {
					name: /save status \(polite\)/i,
				});
				await userEvent.click(saveButton);
				await expect(politeRegion).toHaveTextContent(
					'Settings saved successfully.'
				);
				await expect(saveButton).toHaveFocus();

				// Clicking again triggers the 20ms clear-and-restore re-announcement cycle
				await userEvent.click(saveButton);
				await waitFor(async () => {
					await expect(politeRegion).toHaveTextContent(
						'Settings saved successfully.'
					);
				});
				await expect(saveButton).toHaveFocus();
			}
		);

		await step('Update polite filter count announcement', async () => {
			const filterButton = await canvas.findByRole('button', {
				name: /filter count \(polite\)/i,
			});
			await userEvent.click(filterButton);
			await expect(politeRegion).toHaveTextContent(
				'5 matching items out of 40 total available.'
			);
			await expect(filterButton).toHaveFocus();
		});

		await step('Trigger assertive zero-match alert', async () => {
			const alertButton = await canvas.findByRole('button', {
				name: /zero matches \(assertive\)/i,
			});
			await userEvent.click(alertButton);
			await expect(assertiveRegion).toHaveTextContent(
				'No items match the current filters. Reset filters to view all items.'
			);
			await expect(alertButton).toHaveFocus();
		});

		await step(
			'Clear all announcements while keeping both regions mounted',
			async () => {
				const clearButton = await canvas.findByRole('button', {
					name: /clear all/i,
				});
				await userEvent.click(clearButton);
				await expect(politeRegion).toBeInTheDocument();
				await expect(assertiveRegion).toBeInTheDocument();
				await expect(politeRegion).toHaveTextContent('');
				await expect(assertiveRegion).toHaveTextContent('');
			}
		);
	},
};

export const PoliteStatus: Story = {
	args: {
		politeMessage: '5 matching items out of 40 total available.',
		assertiveMessage: '',
	},
	render: (args) => (
		<div className="mx-auto max-w-3xl">
			<ChannelInspector
				politeMessage={args.politeMessage}
				assertiveMessage={args.assertiveMessage}
			/>
			<LiveRegion {...args} />
		</div>
	),
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const politeRegion = await canvas.findByRole('status');
		const assertiveRegion = await canvas.findByRole('alert');

		await expect(politeRegion).toHaveAttribute('aria-atomic', 'true');
		await expect(politeRegion).not.toHaveAttribute('aria-live');
		await expect(politeRegion).toHaveClass('sr-only');
		await expect(politeRegion).toHaveTextContent(args.politeMessage);
		await expect(assertiveRegion).toHaveTextContent(args.assertiveMessage);
	},
};

export const AssertiveAlert: Story = {
	args: {
		politeMessage: '',
		assertiveMessage:
			'No items match the current filters. Reset filters to view all items.',
	},
	render: (args) => (
		<div className="mx-auto max-w-3xl">
			<ChannelInspector
				politeMessage={args.politeMessage}
				assertiveMessage={args.assertiveMessage}
			/>
			<LiveRegion {...args} />
		</div>
	),
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const politeRegion = await canvas.findByRole('status');
		const assertiveRegion = await canvas.findByRole('alert');

		await expect(assertiveRegion).toHaveAttribute('aria-atomic', 'true');
		await expect(assertiveRegion).not.toHaveAttribute('aria-live');
		await expect(assertiveRegion).toHaveClass('sr-only');
		await expect(assertiveRegion).toHaveTextContent(args.assertiveMessage);
		await expect(politeRegion).toHaveTextContent(args.politeMessage);
	},
};
