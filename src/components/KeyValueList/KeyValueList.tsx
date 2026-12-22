export interface KeyValueListItem {
	/** Optional stable React key; falls back to `label` when omitted. */
	id?: string;
	/** Visible row label (left column) and default prefix of the screen-reader text. */
	label: string;
	/** Visible row value (right column) and default suffix of the screen-reader text. */
	value: string;
	/**
	 * Optional custom screen-reader announcement for this row.
	 * Defaults to `${label}: ${value}` when omitted.
	 */
	srText?: string;
	/**
	 * Highlights the row as a summary or total line with a top border and bold emphasis.
	 * Defaults to `false`.
	 */
	emphasized?: boolean;
	/** Optional `data-testid` applied to the visual value `<span>`. */
	valueTestId?: string;
	/** Optional `data-testid` applied to the `<li>` row element. */
	rowTestId?: string;
}

export interface KeyValueListProps {
	/** Ordered list of label/value rows to render. */
	items: readonly KeyValueListItem[];
	/**
	 * Optional accessible name for the `<ul>` list.
	 * Omit when a visible heading immediately precedes the list to avoid
	 * redundant screen-reader announcements.
	 */
	ariaLabel?: string;
	/** Optional element ID labeling the `<ul>` via `aria-labelledby`. */
	ariaLabelledBy?: string;
	/** Optional `data-testid` applied to the `<ul>` list element. */
	testId?: string;
	/** Optional Tailwind utility classes merged onto the `<ul>` element. */
	className?: string;
}

const BASE_LIST_CLASSES = 'm-0 flex list-none flex-col gap-1.5 p-0 text-sm';
const BASE_ROW_CLASSES = 'relative flex items-center justify-between gap-4';
const EMPHASIZED_ROW_CLASSES =
	'relative flex items-center justify-between gap-4 border-t border-slate-300 pt-2 text-base font-bold';

function getRowClassName(emphasized: boolean): string {
	return emphasized ? EMPHASIZED_ROW_CLASSES : BASE_ROW_CLASSES;
}

function getLabelClassName(emphasized: boolean): string | undefined {
	return emphasized ? undefined : 'text-slate-700';
}

function getValueClassName(emphasized: boolean): string | undefined {
	return emphasized ? undefined : 'font-medium';
}

/**
 * Screen-reader-hardened two-column key/value list primitive.
 *
 * Each `<li>` pairs a single `<span role="none" className="sr-only">` summary
 * (`"${label}: ${value}"`) with `aria-hidden="true"` visual columns so Windows
 * Narrator and NVDA read each row in a single uninterrupted stop instead of
 * splitting label and value across separate browse/scan stops.
 */
export function KeyValueList({
	items,
	ariaLabel,
	ariaLabelledBy,
	testId,
	className,
}: KeyValueListProps) {
	const listClassName = className
		? `${BASE_LIST_CLASSES} ${className}`
		: BASE_LIST_CLASSES;

	return (
		<ul
			aria-label={ariaLabel}
			aria-labelledby={ariaLabelledBy}
			data-testid={testId}
			className={listClassName}
		>
			{items.map((item) => {
				const isEmphasized = Boolean(item.emphasized);
				const srSummary = item.srText ?? `${item.label}: ${item.value}`;

				return (
					<li
						key={item.id ?? item.label}
						data-testid={item.rowTestId}
						className={getRowClassName(isEmphasized)}
					>
						<span role="none" className="sr-only">
							{srSummary}
						</span>
						<span
							aria-hidden="true"
							className={getLabelClassName(isEmphasized)}
						>
							{item.label}
						</span>
						<span
							aria-hidden="true"
							data-testid={item.valueTestId}
							className={getValueClassName(isEmphasized)}
						>
							{item.value}
						</span>
					</li>
				);
			})}
		</ul>
	);
}
