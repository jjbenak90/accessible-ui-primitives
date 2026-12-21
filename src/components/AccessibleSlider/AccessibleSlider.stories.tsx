import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { AccessibleSlider } from './AccessibleSlider';

const BUDGET_SLIDER_BOUNDS = {
	min: 50,
	max: 600,
	step: 10,
} as const;

const VOLUME_SLIDER_BOUNDS = {
	min: 0,
	max: 100,
	step: 5,
	initial: 65,
} as const;

function InteractiveBudgetSliderWrapper() {
	const [value, setValue] = useState<number>(BUDGET_SLIDER_BOUNDS.max);
	const isUncapped = value >= BUDGET_SLIDER_BOUNDS.max;

	return (
		<div className="mx-auto max-w-md rounded-lg border border-slate-300 bg-white p-5 font-sans">
			<AccessibleSlider
				label="Max all-in price"
				min={BUDGET_SLIDER_BOUNDS.min}
				max={BUDGET_SLIDER_BOUNDS.max}
				step={BUDGET_SLIDER_BOUNDS.step}
				value={value}
				displayValue={isUncapped ? 'No cap' : `$${value}`}
				valueText={
					isUncapped
						? 'No maximum price cap'
						: `Up to $${value} all-in`
				}
				hint="Includes base ticket price, service fee, and facility charge."
				onChange={setValue}
			/>
		</div>
	);
}

function InteractiveVolumeSliderWrapper() {
	const [volume, setVolume] = useState<number>(VOLUME_SLIDER_BOUNDS.initial);

	return (
		<div className="mx-auto max-w-md rounded-lg border border-slate-300 bg-white p-5 font-sans">
			<AccessibleSlider
				label="Output volume"
				min={VOLUME_SLIDER_BOUNDS.min}
				max={VOLUME_SLIDER_BOUNDS.max}
				step={VOLUME_SLIDER_BOUNDS.step}
				value={volume}
				displayValue={`${volume}%`}
				valueText={volume === 0 ? 'Muted' : `${volume} percent`}
				onChange={setVolume}
			/>
		</div>
	);
}

const meta: Meta<typeof AccessibleSlider> = {
	title: 'Primitives/AccessibleSlider',
	component: AccessibleSlider,
	parameters: {
		layout: 'padded',
	},
	args: {
		label: 'Max all-in price',
		min: BUDGET_SLIDER_BOUNDS.min,
		max: BUDGET_SLIDER_BOUNDS.max,
		step: BUDGET_SLIDER_BOUNDS.step,
		value: BUDGET_SLIDER_BOUNDS.max,
		onChange: () => undefined,
	},
};

export default meta;
type Story = StoryObj<typeof AccessibleSlider>;

export const InteractiveBudgetSlider: Story = {
	render: () => <InteractiveBudgetSliderWrapper />,
};

export const VolumeControl: Story = {
	render: () => <InteractiveVolumeSliderWrapper />,
};

export const Disabled: Story = {
	args: {
		label: 'Max all-in price',
		value: 250,
		displayValue: '$250',
		valueText: 'Up to $250 all-in',
		hint: 'Slider is locked while results are loading.',
		disabled: true,
	},
	render: (args) => (
		<div className="mx-auto max-w-md rounded-lg border border-slate-300 bg-white p-5 font-sans">
			<AccessibleSlider {...args} />
		</div>
	),
};
