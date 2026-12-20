import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useRef, type MouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
	it('renders an accessible link with zero-layout-shift sr-only and focus:fixed classes', async () => {
		render(
			<SkipLink
				id="app-skip-link"
				href="#main-content"
				className="custom-ring"
			>
				Skip to main content
			</SkipLink>
		);

		const link = await screen.findByRole('link', {
			name: 'Skip to main content',
		});

		expect(link).toHaveAttribute('id', 'app-skip-link');
		expect(link).toHaveAttribute('href', '#main-content');
		expect(link).toHaveClass(
			'sr-only',
			'focus:not-sr-only',
			'focus:fixed',
			'custom-ring'
		);
	});

	it('invokes custom onActivate handler for composite widget focus handoff', async () => {
		const user = userEvent.setup();
		const onActivateSpy = vi.fn();

		function CompositeWidgetHarness() {
			const widgetRef = useRef<HTMLElement | null>(null);

			const handleSkip = (event: MouseEvent<HTMLAnchorElement>) => {
				event.preventDefault();
				onActivateSpy();
				const activeControl =
					widgetRef.current?.querySelector<HTMLElement>(
						'[tabindex="0"]'
					);
				activeControl?.focus();
			};

			return (
				<div>
					<SkipLink href="#widget-region" onActivate={handleSkip}>
						Skip to interactive canvas
					</SkipLink>
					<nav aria-label="Primary">
						<a href="#one">Nav Link 1</a>
					</nav>
					<section
						ref={widgetRef}
						id="widget-region"
						tabIndex={-1}
						aria-label="Interactive canvas"
					>
						<button type="button" tabIndex={-1}>
							Item 1
						</button>
						<button type="button" tabIndex={0}>
							Active Item 2
						</button>
					</section>
				</div>
			);
		}

		render(<CompositeWidgetHarness />);

		await user.tab();
		const skipLink = await screen.findByRole('link', {
			name: 'Skip to interactive canvas',
		});
		expect(skipLink).toHaveFocus();

		await user.keyboard('{Enter}');
		expect(onActivateSpy).toHaveBeenCalledTimes(1);

		const activeItem = await screen.findByRole('button', {
			name: 'Active Item 2',
		});
		expect(activeItem).toHaveFocus();
	});

	it('scrolls and focuses the target element directly when focusTarget is true', async () => {
		const user = userEvent.setup();

		render(
			<div>
				<SkipLink href="#main-content" focusTarget>
					Skip to main content
				</SkipLink>
				<header>
					<a href="#about">About</a>
				</header>
				<main id="main-content" tabIndex={-1}>
					<h1>Dashboard</h1>
				</main>
			</div>
		);

		const skipLink = await screen.findByRole('link', {
			name: 'Skip to main content',
		});
		const main = await screen.findByRole('main');

		await user.click(skipLink);
		expect(main).toHaveFocus();
	});

	it('does not throw when focusTarget is true but the target element does not exist', async () => {
		const user = userEvent.setup();

		render(
			<SkipLink href="#missing-section" focusTarget>
				Skip to missing section
			</SkipLink>
		);

		const skipLink = await screen.findByRole('link', {
			name: 'Skip to missing section',
		});

		await expect(user.click(skipLink)).resolves.toBeUndefined();
	});

	it('passes automated jest-axe audit with zero accessibility violations', async () => {
		const { baseElement } = render(
			<div>
				<SkipLink href="#main-content" focusTarget>
					Skip to main content
				</SkipLink>
				<main id="main-content" tabIndex={-1}>
					<h1>Content Area</h1>
				</main>
			</div>
		);

		const results = await axe(baseElement);
		expect(results).toHaveNoViolations();
	});
});
