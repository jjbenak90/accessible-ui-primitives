import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import { KeyValueList, type KeyValueListItem } from './KeyValueList';

const SAMPLE_ORDER_ITEMS: readonly KeyValueListItem[] = [
	{
		id: 'subtotal',
		label: 'Subtotal',
		value: '$199.99',
		valueTestId: 'order-subtotal',
	},
	{
		id: 'fees',
		label: 'Fees & tax',
		value: '$41',
		valueTestId: 'order-fees',
	},
	{
		id: 'total',
		label: 'Order total',
		value: '$240.99',
		emphasized: true,
		valueTestId: 'order-total',
		rowTestId: 'order-total-row',
	},
];

describe('KeyValueList', () => {
	it('renders a single sr-only stop per listitem with aria-hidden visual columns', async () => {
		render(
			<KeyValueList items={SAMPLE_ORDER_ITEMS} testId="order-summary" />
		);

		const list = await screen.findByRole('list');
		expect(list).toHaveAttribute('data-testid', 'order-summary');
		expect(list).not.toHaveAttribute('aria-label');

		const listItems = await screen.findAllByRole('listitem');
		expect(listItems).toHaveLength(SAMPLE_ORDER_ITEMS.length);
		expect(
			listItems.map((item) => item.querySelector('.sr-only')?.textContent)
		).toEqual([
			'Subtotal: $199.99',
			'Fees & tax: $41',
			'Order total: $240.99',
		]);

		for (const item of listItems) {
			const srSpan = item.querySelector('.sr-only');
			expect(srSpan).toHaveAttribute('role', 'none');

			const hiddenSpans = item.querySelectorAll('[aria-hidden="true"]');
			expect(hiddenSpans).toHaveLength(2);
		}
	});

	it('applies emphasized divider styling and optional row/value test IDs', async () => {
		render(<KeyValueList items={SAMPLE_ORDER_ITEMS} />);

		const subtotalValue = await screen.findByTestId('order-subtotal');
		const feesValue = await screen.findByTestId('order-fees');
		const totalValue = await screen.findByTestId('order-total');
		const totalRow = await screen.findByTestId('order-total-row');

		expect(subtotalValue).toHaveTextContent('$199.99');
		expect(feesValue).toHaveTextContent('$41');
		expect(totalValue).toHaveTextContent('$240.99');
		expect(totalRow).toHaveClass('border-t', 'font-bold');
	});

	it('supports custom srText overrides per row without changing visual columns', async () => {
		render(
			<KeyValueList
				items={[
					{
						label: 'ETA',
						value: '4m',
						srText: 'Estimated arrival time: 4 minutes',
					},
				]}
			/>
		);

		const listItem = await screen.findByRole('listitem');
		expect(listItem.querySelector('.sr-only')).toHaveTextContent(
			'Estimated arrival time: 4 minutes'
		);

		const visualSpans = listItem.querySelectorAll('[aria-hidden="true"]');
		expect(visualSpans[0]).toHaveTextContent('ETA');
		expect(visualSpans[1]).toHaveTextContent('4m');
	});

	it('supports optional ariaLabel, ariaLabelledBy, and custom className', async () => {
		const { rerender } = render(
			<KeyValueList
				items={[{ label: 'Status', value: 'Active' }]}
				ariaLabel="Account summary"
				className="text-slate-900"
			/>
		);

		const labeledList = await screen.findByRole('list', {
			name: 'Account summary',
		});
		expect(labeledList).toHaveClass('text-slate-900');

		rerender(
			<div>
				<h2 id="specs-heading">Specifications</h2>
				<KeyValueList
					items={[{ label: 'Weight', value: '1.2 kg' }]}
					ariaLabelledBy="specs-heading"
				/>
			</div>
		);

		const headingLabeledList = await screen.findByRole('list', {
			name: 'Specifications',
		});
		expect(headingLabeledList).toHaveAttribute(
			'aria-labelledby',
			'specs-heading'
		);
	});

	it('passes automated jest-axe audit with zero accessibility violations', async () => {
		const { baseElement } = render(
			<main>
				<h2>Order Summary</h2>
				<KeyValueList items={SAMPLE_ORDER_ITEMS} />
			</main>
		);

		const results = await axe(baseElement);
		expect(results).toHaveNoViolations();
	});
});
