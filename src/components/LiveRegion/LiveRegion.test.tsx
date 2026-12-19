import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { LiveRegion } from './LiveRegion';

describe('LiveRegion', () => {
	it('renders container, polite status region, and assertive alert region with default id', async () => {
		render(
			<LiveRegion
				politeMessage="18 matching items shown."
				assertiveMessage=""
			/>
		);

		const politeRegion = await screen.findByRole('status');
		const assertiveRegion = await screen.findByRole('alert');
		const container = politeRegion.parentElement;

		expect(container).toHaveAttribute('id', 'live-region');
		expect(container).toHaveAttribute('data-testid', 'live-region');
		expect(politeRegion).not.toHaveAttribute('aria-live');
		expect(politeRegion).toHaveAttribute('aria-atomic', 'true');
		expect(politeRegion).toHaveAttribute(
			'data-testid',
			'live-region-polite'
		);
		expect(politeRegion).toHaveTextContent('18 matching items shown.');

		expect(assertiveRegion).not.toHaveAttribute('aria-live');
		expect(assertiveRegion).toHaveAttribute('aria-atomic', 'true');
		expect(assertiveRegion).toHaveAttribute(
			'data-testid',
			'live-region-assertive'
		);
		expect(assertiveRegion).toHaveTextContent('');
	});

	it('supports a custom id across container and child regions', async () => {
		render(
			<LiveRegion
				id="app-announcer"
				politeMessage="Changes saved."
				assertiveMessage="Connection lost."
			/>
		);

		const politeRegion = await screen.findByRole('status');
		const assertiveRegion = await screen.findByRole('alert');

		expect(politeRegion.parentElement).toHaveAttribute(
			'id',
			'app-announcer'
		);
		expect(politeRegion).toHaveAttribute(
			'data-testid',
			'app-announcer-polite'
		);
		expect(politeRegion).toHaveTextContent('Changes saved.');
		expect(assertiveRegion).toHaveAttribute(
			'data-testid',
			'app-announcer-assertive'
		);
		expect(assertiveRegion).toHaveTextContent('Connection lost.');
	});

	it('applies screen-reader-safe visually hidden styles without display:none or visibility:hidden', async () => {
		render(
			<LiveRegion
				politeMessage="Polite text"
				assertiveMessage="Assertive text"
			/>
		);

		const regions = [
			await screen.findByRole('status'),
			await screen.findByRole('alert'),
		];

		for (const el of regions) {
			expect(el).toHaveClass('sr-only');
			expect(el).not.toHaveClass('hidden', 'invisible');
			expect(el).not.toHaveStyle({ display: 'none' });
			expect(el).not.toHaveStyle({ visibility: 'hidden' });
		}
	});

	it('updates live region text dynamically on rerender and clears when messages become empty', async () => {
		const { rerender } = render(
			<LiveRegion
				politeMessage="5 matching results out of 40 total."
				assertiveMessage=""
			/>
		);

		const politeRegion = await screen.findByRole('status');
		const assertiveRegion = await screen.findByRole('alert');

		expect(politeRegion).toHaveTextContent(
			'5 matching results out of 40 total.'
		);
		expect(assertiveRegion).toHaveTextContent('');

		rerender(
			<LiveRegion
				politeMessage=""
				assertiveMessage="No results match the current filters."
			/>
		);

		expect(politeRegion).toHaveTextContent('');
		expect(assertiveRegion).toHaveTextContent(
			'No results match the current filters.'
		);
	});

	it('announces interactive polite and assertive updates triggered by user controls', async () => {
		const user = userEvent.setup();

		function InteractiveHarness() {
			const [politeMessage, setPoliteMessage] = useState('');
			const [assertiveMessage, setAssertiveMessage] = useState('');

			return (
				<div>
					<button
						type="button"
						onClick={() => {
							setAssertiveMessage('');
							setPoliteMessage('Draft saved.');
						}}
					>
						Save Draft
					</button>
					<button
						type="button"
						onClick={() => {
							setPoliteMessage('');
							setAssertiveMessage('Unable to reach server.');
						}}
					>
						Trigger Error
					</button>
					<LiveRegion
						politeMessage={politeMessage}
						assertiveMessage={assertiveMessage}
					/>
				</div>
			);
		}

		render(<InteractiveHarness />);

		const politeRegion = await screen.findByRole('status');
		const assertiveRegion = await screen.findByRole('alert');

		await user.click(
			await screen.findByRole('button', { name: 'Save Draft' })
		);
		expect(politeRegion).toHaveTextContent('Draft saved.');
		expect(assertiveRegion).toHaveTextContent('');

		await user.click(
			await screen.findByRole('button', { name: 'Trigger Error' })
		);
		expect(politeRegion).toHaveTextContent('');
		expect(assertiveRegion).toHaveTextContent('Unable to reach server.');
	});

	it('passes automated jest-axe audit with zero accessibility violations', async () => {
		const { baseElement } = render(
			<LiveRegion
				politeMessage="Filter updated: 12 items shown."
				assertiveMessage=""
			/>
		);

		const results = await axe(baseElement);
		expect(results).toHaveNoViolations();
	});
});
