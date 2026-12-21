import { useId } from 'react';

export interface AccessibleSliderProps {
	/** Static human-readable label for the range control (e.g. `"Volume"` or `"Max price"`). */
	label: string;
	/** Current numeric value of the slider. */
	value: number;
	/** Minimum slider value. */
	min: number;
	/** Maximum slider value. */
	max: number;
	/** Step increment. Defaults to `1`. */
	step?: number;
	/** Called with the parsed numeric value whenever the user adjusts the slider. */
	onChange: (nextValue: number) => void;
	/**
	 * Live human-readable value announced by screen readers via `aria-valuetext`
	 * (for example, `"No maximum cap"` or `"75 percent"`).
	 */
	valueText?: string;
	/**
	 * Optional formatted value displayed beside the visible label.
	 * The `<input>` keeps a static `aria-label` so screen readers do not re-read
	 * the full label and hint on every value tick.
	 */
	displayValue?: string;
	/**
	 * Optional helper text rendered visually below the slider (`aria-hidden="true"`)
	 * and folded into the slider's static `aria-label` so assistive technologies
	 * announce it once on focus instead of duplicating it across label and slider.
	 */
	hint?: string;
	/** Optional explicit `id` for the `<input type="range">` (generated via `useId()` when omitted). */
	id?: string;
	/** Disables the slider when `true`. */
	disabled?: boolean;
	/** Optional `data-testid` applied to the `<input type="range">` element. */
	inputTestId?: string;
	/** Optional `data-testid` applied to the formatted visual value `<span>`. */
	valueTestId?: string;
	/** Optional Tailwind utility classes merged onto the outer wrapper `<div>`. */
	className?: string;
}

const DEFAULT_STEP = 1;

/**
 * Screen-reader-hardened range slider primitive that pairs a static `aria-label`
 * (folding in optional helper text once) with dynamic `aria-valuetext`, avoiding
 * verbose label/hint re-announcements in Windows Narrator and NVDA.
 */
export function AccessibleSlider({
	label,
	value,
	min,
	max,
	step = DEFAULT_STEP,
	onChange,
	valueText,
	displayValue,
	hint,
	id,
	disabled = false,
	inputTestId,
	valueTestId,
	className,
}: AccessibleSliderProps) {
	const generatedId = useId();
	const inputId = id ?? generatedId;
	const ariaLabel = hint ? `${label} — ${hint}` : label;
	const wrapperClassName = className
		? `flex flex-col gap-1 ${className}`
		: 'flex flex-col gap-1';

	const handleChange = (rawValue: string) => {
		const parsed = Number(rawValue);
		if (Number.isFinite(parsed)) {
			onChange(parsed);
		}
	};

	return (
		<div className={wrapperClassName}>
			<label
				htmlFor={inputId}
				className="text-sm font-semibold text-slate-900"
			>
				{displayValue !== undefined ? (
					<>
						{label}:{' '}
						<span data-testid={valueTestId}>{displayValue}</span>
					</>
				) : (
					label
				)}
			</label>
			<input
				id={inputId}
				data-testid={inputTestId}
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				disabled={disabled}
				aria-label={ariaLabel}
				aria-valuetext={valueText}
				onChange={(event) => handleChange(event.target.value)}
				className="w-full cursor-pointer accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
			/>
			{hint ? (
				<span aria-hidden="true" className="text-xs text-slate-600">
					{hint}
				</span>
			) : null}
		</div>
	);
}
