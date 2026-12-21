import { act, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AccessibleSlider } from './AccessibleSlider';

const SLIDER_RANGE = {
	min: 50,
	max: 500,
	step: 10,
	initial: 500,
	updated: 220,
} as const;

function setRangeInputValue(input: HTMLInputElement, value: number) {
	const nativeSetter = Object.getOwnPropertyDescriptor(
		HTMLInputElement.prototype,
		'value'
	)?.set;
	act(() => {
		nativeSetter?.call(input, String(value));
		input.dispatchEvent(new Event('input', { bubbles: true }));
	});
}

describe('AccessibleSlider', () => {
	it('renders a labeled range slider folding hint into static aria-label while keeping hint out of <label>', async () => {
		render(
			<AccessibleSlider
				label="Max budget"
				min={SLIDER_RANGE.min}
				max={SLIDER_RANGE.max}
				step={SLIDER_RANGE.step}
				value={SLIDER_RANGE.initial}
				displayValue="No cap"
				valueText="No maximum budget cap"
				hint="Includes taxes and standard fees."
				inputTestId="budget-slider"
				valueTestId="budget-value"
				onChange={vi.fn()}
			/>
		);

		const slider = await screen.findByRole('slider', {
			name: 'Max budget — Includes taxes and standard fees.',
		});

		expect(slider).toHaveAttribute('data-testid', 'budget-slider');
		expect(slider).toHaveAttribute('min', String(SLIDER_RANGE.min));
		expect(slider).toHaveAttribute('max', String(SLIDER_RANGE.max));
		expect(slider).toHaveAttribute('step', String(SLIDER_RANGE.step));
		expect(slider).toHaveAttribute(
			'aria-valuetext',
			'No maximum budget cap'
		);

		const labelEl = slider.previousElementSibling;
		expect(labelEl?.tagName).toBe('LABEL');
		expect(labelEl).toHaveAttribute('for', slider.id);
		expect(labelEl?.textContent).toBe('Max budget: No cap');
		expect(labelEl?.textContent).not.toMatch(/Includes taxes/i);

		const hintEl = slider.nextElementSibling;
		expect(hintEl).toHaveAttribute('aria-hidden', 'true');
		expect(hintEl).toHaveTextContent('Includes taxes and standard fees.');
		expect(await screen.findByTestId('budget-value')).toHaveTextContent(
			'No cap'
		);
	});

	it('uses plain label as aria-label and omits hint node when hint is not provided', async () => {
		render(
			<AccessibleSlider
				label="Playback volume"
				min={0}
				max={100}
				value={60}
				valueText="60 percent"
				onChange={vi.fn()}
			/>
		);

		const slider = await screen.findByRole('slider', {
			name: 'Playback volume',
		});
		expect(slider).toHaveAttribute('aria-valuetext', '60 percent');
		expect(slider.nextElementSibling).toBeNull();
	});

	it('keeps aria-label static while updating aria-valuetext and displayValue on change', async () => {
		function ControlledHarness() {
			const [value, setValue] = useState<number>(SLIDER_RANGE.initial);
			const isUncapped = value >= SLIDER_RANGE.max;

			return (
				<AccessibleSlider
					label="Max budget"
					min={SLIDER_RANGE.min}
					max={SLIDER_RANGE.max}
					step={SLIDER_RANGE.step}
					value={value}
					displayValue={isUncapped ? 'No cap' : `$${value}`}
					valueText={
						isUncapped
							? 'No maximum budget cap'
							: `Up to $${value} total`
					}
					hint="Includes taxes and standard fees."
					onChange={setValue}
				/>
			);
		}

		render(<ControlledHarness />);

		const slider = (await screen.findByRole('slider', {
			name: 'Max budget — Includes taxes and standard fees.',
		})) as HTMLInputElement;
		const initialAriaLabel = slider.getAttribute('aria-label');

		setRangeInputValue(slider, SLIDER_RANGE.updated);

		expect(
			await screen.findByText(`$${SLIDER_RANGE.updated}`)
		).toBeInTheDocument();
		expect(slider).toHaveAttribute('aria-label', initialAriaLabel);
		expect(slider).toHaveAttribute(
			'aria-valuetext',
			`Up to $${SLIDER_RANGE.updated} total`
		);
	});

	it('generates distinct IDs across multiple instances and honors explicit id overrides', async () => {
		render(
			<>
				<AccessibleSlider
					label="First slider"
					min={0}
					max={10}
					value={5}
					onChange={vi.fn()}
				/>
				<AccessibleSlider
					label="Second slider"
					min={0}
					max={10}
					value={5}
					onChange={vi.fn()}
				/>
				<AccessibleSlider
					id="explicit-slider-id"
					label="Explicit slider"
					min={0}
					max={10}
					value={5}
					onChange={vi.fn()}
				/>
			</>
		);

		const first = await screen.findByRole('slider', {
			name: 'First slider',
		});
		const second = await screen.findByRole('slider', {
			name: 'Second slider',
		});
		const explicit = await screen.findByRole('slider', {
			name: 'Explicit slider',
		});

		expect(first.id).toBeTruthy();
		expect(second.id).toBeTruthy();
		expect(first.id).not.toBe(second.id);
		expect(explicit.id).toBe('explicit-slider-id');
	});

	it('invokes onChange with parsed numeric values and supports disabled state', async () => {
		const onChange = vi.fn();
		const { rerender } = render(
			<AccessibleSlider
				label="Opacity"
				min={0}
				max={100}
				step={5}
				value={50}
				onChange={onChange}
			/>
		);

		const slider = (await screen.findByRole('slider', {
			name: 'Opacity',
		})) as HTMLInputElement;
		expect(slider).toBeEnabled();

		setRangeInputValue(slider, 75);
		expect(onChange).toHaveBeenCalledWith(75);

		rerender(
			<AccessibleSlider
				label="Opacity"
				min={0}
				max={100}
				step={5}
				value={75}
				disabled
				onChange={onChange}
			/>
		);
		expect(slider).toBeDisabled();
	});

	it('passes automated jest-axe audit with zero accessibility violations', async () => {
		const { baseElement } = render(
			<main>
				<AccessibleSlider
					label="Max budget"
					min={SLIDER_RANGE.min}
					max={SLIDER_RANGE.max}
					step={SLIDER_RANGE.step}
					value={250}
					displayValue="$250"
					valueText="Up to $250 total"
					hint="Includes taxes and standard fees."
					onChange={vi.fn()}
				/>
			</main>
		);

		const results = await axe(baseElement);
		expect(results).toHaveNoViolations();
	});
});
