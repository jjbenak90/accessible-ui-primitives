import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { KeyValueList, type KeyValueListItem } from './KeyValueList';

const ORDER_SUMMARY_ITEMS: readonly KeyValueListItem[] = [
	{
		id: 'subtotal',
		label: 'Subtotal',
		value: '$199.99',
	},
	{
		id: 'shipping',
		label: 'Shipping & tax',
		value: '$41',
	},
	{
		id: 'total',
		label: 'Order total',
		value: '$240.99',
		emphasized: true,
	},
];

const METADATA_ITEMS: readonly KeyValueListItem[] = [
	{ label: 'Workspace', value: 'Production US-East' },
	{ label: 'Plan', value: 'Team Standard' },
	{ label: 'Region', value: 'us-east-1' },
	{ label: 'Uptime', value: '99.98%' },
];

const CUSTOM_SPEECH_ITEMS: readonly KeyValueListItem[] = [
	{
		id: 'eta',
		label: 'ETA',
		value: '4m',
		srText: 'Estimated time of arrival: 4 minutes',
	},
	{
		id: 'distance',
		label: 'Dist.',
		value: '1.8 mi',
		srText: 'Distance: 1.8 miles',
	},
	{
		id: 'fare',
		label: 'Total fare',
		value: '$18.50',
		emphasized: true,
	},
];

const meta: Meta<typeof KeyValueList> = {
	title: 'Primitives/KeyValueList',
	component: KeyValueList,
	parameters: {
		layout: 'padded',
	},
	args: {
		items: ORDER_SUMMARY_ITEMS,
	},
};

export default meta;
type Story = StoryObj<typeof KeyValueList>;

export const OrderSummary: Story = {
	render: (args) => (
		<div className="mx-auto max-w-sm rounded-lg border border-slate-300 bg-white p-5 font-sans text-slate-900">
			<h2 className="m-0 mb-2 text-sm font-bold">Order Summary</h2>
			<KeyValueList {...args} />
		</div>
	),
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const list = await canvas.findByRole('list');
		const listItems = await canvas.findAllByRole('listitem');

		await step(
			'Verify list omits redundant aria-label beneath visible heading',
			async () => {
				await expect(list).not.toHaveAttribute('aria-label');
				await expect(listItems).toHaveLength(3);
			}
		);

		await step(
			'Verify single sr-only stop and aria-hidden visual columns per row',
			async () => {
				const summaries = listItems.map(
					(item) => item.querySelector('.sr-only')?.textContent
				);
				await expect(summaries).toEqual([
					'Subtotal: $199.99',
					'Shipping & tax: $41',
					'Order total: $240.99',
				]);

				for (const item of listItems) {
					await expect(
						item.querySelector('.sr-only')
					).toHaveAttribute('role', 'none');
					await expect(
						item.querySelectorAll('[aria-hidden="true"]')
					).toHaveLength(2);
				}
			}
		);

		await step('Verify emphasized total row styling', async () => {
			await expect(listItems[2]).toHaveClass('border-t', 'font-bold');
		});
	},
};

export const MetadataSummary: Story = {
	args: {
		items: METADATA_ITEMS,
	},
	render: (args) => (
		<div className="mx-auto max-w-sm rounded-lg border border-slate-300 bg-white p-5 font-sans text-slate-900">
			<h2 className="m-0 mb-2 text-sm font-bold">Environment Details</h2>
			<KeyValueList {...args} />
		</div>
	),
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const listItems = await canvas.findAllByRole('listitem');

		await step(
			'Verify all metadata rows render single-stop sr-only summaries',
			async () => {
				await expect(listItems).toHaveLength(4);
				const summaries = listItems.map(
					(item) => item.querySelector('.sr-only')?.textContent
				);
				await expect(summaries).toEqual([
					'Workspace: Production US-East',
					'Plan: Team Standard',
					'Region: us-east-1',
					'Uptime: 99.98%',
				]);

				for (const item of listItems) {
					await expect(
						item.querySelector('.sr-only')
					).toHaveAttribute('role', 'none');
					await expect(
						item.querySelectorAll('[aria-hidden="true"]')
					).toHaveLength(2);
					await expect(item).not.toHaveClass('border-t');
				}
			}
		);
	},
};

export const CustomScreenReaderText: Story = {
	args: {
		items: CUSTOM_SPEECH_ITEMS,
		ariaLabel: 'Trip summary',
	},
	render: (args) => (
		<div className="mx-auto max-w-sm rounded-lg border border-slate-300 bg-white p-5 font-sans text-slate-900">
			<KeyValueList {...args} />
		</div>
	),
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const list = await canvas.findByRole('list', { name: 'Trip summary' });
		const listItems = await canvas.findAllByRole('listitem');

		await step(
			'Verify accessible list name via aria-label when no heading precedes list',
			async () => {
				await expect(list).toHaveAttribute(
					'aria-label',
					'Trip summary'
				);
				await expect(listItems).toHaveLength(3);
			}
		);

		await step(
			'Verify custom srText overrides while visual abbreviations remain aria-hidden',
			async () => {
				const summaries = listItems.map(
					(item) => item.querySelector('.sr-only')?.textContent
				);
				await expect(summaries).toEqual([
					'Estimated time of arrival: 4 minutes',
					'Distance: 1.8 miles',
					'Total fare: $18.50',
				]);

				const firstVisualSpans = listItems[0].querySelectorAll(
					'[aria-hidden="true"]'
				);
				await expect(firstVisualSpans[0]).toHaveTextContent('ETA');
				await expect(firstVisualSpans[1]).toHaveTextContent('4m');
				await expect(listItems[2]).toHaveClass('border-t', 'font-bold');
			}
		);
	},
};
