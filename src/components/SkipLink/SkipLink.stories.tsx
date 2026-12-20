import type { Meta, StoryObj } from '@storybook/react';
import { useRef, type MouseEvent } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { SkipLink, type SkipLinkProps } from './SkipLink';

function StandardPageSkipWrapper(args: SkipLinkProps) {
	return (
		<div className="mx-auto max-w-3xl space-y-4 font-sans">
			<SkipLink
				id={args.id || undefined}
				href={args.href}
				focusTarget={args.focusTarget}
				className={args.className || undefined}
				onActivate={args.onActivate}
			>
				{args.children}
			</SkipLink>

			<p
				aria-hidden="true"
				className="m-0 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900"
			>
				Click anywhere in the canvas background and press{' '}
				<strong>Tab</strong> to reveal the skip link in the top-left
				corner without shifting page layout. Press{' '}
				<strong>Enter</strong> to jump straight past the navigation bar
				to <code>&lt;main&gt;</code>.
			</p>

			<header className="flex items-center justify-between rounded-lg border border-slate-300 bg-white px-4 py-3">
				<strong className="text-slate-900">Example App</strong>
				<nav
					aria-label="Primary navigation"
					className="flex gap-3 text-sm"
				>
					<a
						href="#events"
						className="text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
					>
						Events
					</a>
					<a
						href="#venues"
						className="text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
					>
						Venues
					</a>
					<a
						href="#help"
						className="text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
					>
						Help
					</a>
				</nav>
			</header>

			<main
				id="demo-main-content"
				tabIndex={-1}
				className="rounded-lg border border-slate-300 bg-white p-5 focus:outline-2 focus:outline-offset-2 focus:outline-blue-600"
			>
				<h1 className="m-0 text-lg font-bold text-slate-900">
					Main Content Landmark
				</h1>
				<p className="mt-2 mb-0 text-sm text-slate-700">
					Keyboard focus lands directly on this landmark when the skip
					link is activated.
				</p>
			</main>
		</div>
	);
}

function CompositeWidgetSkipWrapper(args: SkipLinkProps) {
	const regionRef = useRef<HTMLElement | null>(null);

	const handleSkipToWidget = (event: MouseEvent<HTMLAnchorElement>) => {
		event.preventDefault();
		const region = regionRef.current;
		if (!region) {
			return;
		}
		region.scrollIntoView?.({ block: 'nearest' });
		const activeControl =
			region.querySelector<HTMLElement>('[tabindex="0"]');
		if (activeControl) {
			activeControl.focus({ preventScroll: true });
		} else {
			region.focus();
		}
		args.onActivate?.(event);
	};

	return (
		<div className="mx-auto max-w-3xl space-y-4 font-sans">
			<SkipLink
				id={args.id || undefined}
				href={args.href}
				focusTarget={args.focusTarget}
				className={args.className || undefined}
				onActivate={handleSkipToWidget}
			>
				{args.children}
			</SkipLink>

			<p
				aria-hidden="true"
				className="m-0 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900"
			>
				Press <strong>Tab</strong> then <strong>Enter</strong> to bypass
				the filter controls and land directly on the active{' '}
				<code>tabindex=&quot;0&quot;</code> button inside the widget.
			</p>

			<div className="flex gap-2 rounded-lg border border-slate-300 bg-white p-4">
				<button
					type="button"
					className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
				>
					Filter 1
				</button>
				<button
					type="button"
					className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
				>
					Filter 2
				</button>
			</div>

			<section
				ref={regionRef}
				id="interactive-widget-region"
				tabIndex={-1}
				aria-label="Interactive widget"
				className="rounded-lg border border-slate-300 bg-white p-5"
			>
				<h2 className="m-0 mb-3 text-base font-bold text-slate-900">
					Roving-Tabindex Widget
				</h2>
				<div className="flex gap-2">
					<button
						type="button"
						tabIndex={-1}
						className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-600"
					>
						Item A (tabIndex -1)
					</button>
					<button
						type="button"
						tabIndex={0}
						className="rounded-md border border-blue-700 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
					>
						Active Item B (tabIndex 0)
					</button>
				</div>
			</section>
		</div>
	);
}

const meta: Meta<typeof SkipLink> = {
	title: 'Primitives/SkipLink',
	component: SkipLink,
	parameters: {
		layout: 'padded',
	},
	args: {
		href: '#demo-main-content',
		children: 'Skip to main content',
		focusTarget: true,
		className: '',
		id: '',
	},
};

export default meta;
type Story = StoryObj<typeof SkipLink>;

export const Default: Story = {
	render: (args) => <StandardPageSkipWrapper {...args} />,
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const skipLink = await canvas.findByRole('link', {
			name: /skip to main content/i,
		});
		const mainLandmark = await canvas.findByRole('main');

		await step(
			'Verify zero-layout-shift skip link classes and href contract',
			async () => {
				await expect(skipLink).toHaveAttribute(
					'href',
					'#demo-main-content'
				);
				await expect(skipLink).toHaveClass(
					'sr-only',
					'focus:not-sr-only',
					'focus:fixed'
				);
			}
		);

		await step('Tab to reveal and focus the skip link', async () => {
			await userEvent.tab();
			await expect(skipLink).toHaveFocus();
		});

		await step(
			'Press Enter to bypass navigation links and focus <main>',
			async () => {
				await userEvent.keyboard('{Enter}');
				await expect(mainLandmark).toHaveFocus();
			}
		);
	},
};

export const CustomCompositeFocusHandoff: Story = {
	args: {
		href: '#interactive-widget-region',
		children: 'Skip to interactive widget',
		focusTarget: false,
	},
	render: (args) => <CompositeWidgetSkipWrapper {...args} />,
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		const skipLink = await canvas.findByRole('link', {
			name: /skip to interactive widget/i,
		});
		const activeItem = await canvas.findByRole('button', {
			name: /active item b \(tabindex 0\)/i,
		});

		await step(
			'Verify skip link classes and composite widget href',
			async () => {
				await expect(skipLink).toHaveAttribute(
					'href',
					'#interactive-widget-region'
				);
				await expect(skipLink).toHaveClass(
					'sr-only',
					'focus:not-sr-only',
					'focus:fixed'
				);
			}
		);

		await step('Tab to reveal and focus the skip link', async () => {
			await userEvent.tab();
			await expect(skipLink).toHaveFocus();
		});

		await step(
			'Press Enter to bypass filters and focus Active Item B directly',
			async () => {
				await userEvent.keyboard('{Enter}');
				await expect(activeItem).toHaveFocus();
			}
		);
	},
};
