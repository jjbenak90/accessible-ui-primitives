export interface LiveRegionProps {
	/** Non-intrusive announcements (status updates, filter counts, confirmations) */
	politeMessage: string;
	/** Urgent announcements (validation errors, zero-match alerts, critical warnings) */
	assertiveMessage: string;
	/** Optional base id and data-testid prefix applied to the container and child regions */
	id?: string;
}

export function LiveRegion({
	politeMessage,
	assertiveMessage,
	id = 'live-region',
}: LiveRegionProps) {
	return (
		<div id={id} data-testid={id}>
			<div
				role="status"
				aria-atomic="true"
				className="sr-only"
				data-testid={`${id}-polite`}
			>
				{politeMessage}
			</div>
			<div
				role="alert"
				aria-atomic="true"
				className="sr-only"
				data-testid={`${id}-assertive`}
			>
				{assertiveMessage}
			</div>
		</div>
	);
}
