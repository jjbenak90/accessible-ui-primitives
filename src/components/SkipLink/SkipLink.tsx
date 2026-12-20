import type { MouseEvent, ReactNode } from 'react';

export interface SkipLinkProps {
	/** Hash target or destination URL to skip to (e.g. `#main-content`). */
	href: string;
	/** Link label announced by screen readers and revealed visually on keyboard focus. */
	children: ReactNode;
	/**
	 * Optional activation handler invoked when clicked or activated via Enter.
	 * Use this for custom focus handoff (for example, focusing an active `[tabindex="0"]`
	 * control inside a composite widget).
	 */
	onActivate?: (event: MouseEvent<HTMLAnchorElement>) => void;
	/**
	 * When `true` and `onActivate` is omitted, prevents default hash navigation and
	 * scrolls + focuses the element matching `href` (`#target-id`) directly.
	 * Defaults to `false` (native anchor navigation).
	 */
	focusTarget?: boolean;
	/** Optional additional Tailwind utility classes appended to the default styles. */
	className?: string;
	/** Optional `id` attribute applied to the anchor element. */
	id?: string;
}

const BASE_SKIP_LINK_CLASSES =
	'sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-blue-700 focus:px-4 focus:py-2 focus:font-bold focus:text-white focus:shadow-md focus:outline-2 focus:outline-offset-2 focus:outline-blue-300';

/**
 * WCAG 2.4.1 (Bypass Blocks) skip-navigation link that stays visually hidden until
 * focused via keyboard (`sr-only focus:not-sr-only focus:fixed`), revealing as a
 * high-contrast fixed overlay without shifting page layout.
 */
export function SkipLink({
	href,
	children,
	onActivate,
	focusTarget = false,
	className,
	id,
}: SkipLinkProps) {
	const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
		if (onActivate) {
			onActivate(event);
			return;
		}

		if (!focusTarget || !href.startsWith('#') || href.length <= 1) {
			return;
		}

		const targetElement = document.getElementById(href.slice(1));
		if (!targetElement) {
			return;
		}

		event.preventDefault();
		targetElement.scrollIntoView?.({ block: 'nearest' });
		targetElement.focus({ preventScroll: true });
	};

	const mergedClassName = className
		? `${BASE_SKIP_LINK_CLASSES} ${className}`
		: BASE_SKIP_LINK_CLASSES;

	return (
		<a
			id={id}
			href={href}
			onClick={handleClick}
			className={mergedClassName}
		>
			{children}
		</a>
	);
}
