import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useInert } from './useInert';

function PortalDialog({
	isOpen,
	label,
	children,
}: {
	isOpen: boolean;
	label: string;
	children?: React.ReactNode;
}) {
	const portalRef = useRef<HTMLDivElement | null>(null);
	useInert(isOpen, portalRef);

	if (!isOpen) return null;

	return createPortal(
		<div ref={portalRef}>
			<div role="dialog" aria-label={label}>
				{children}
			</div>
		</div>,
		document.body
	);
}

function NestedInertHarness() {
	const [parentOpen, setParentOpen] = useState(false);
	const [childOpen, setChildOpen] = useState(false);

	return (
		<div>
			<button type="button" onClick={() => setParentOpen(true)}>
				Open Parent
			</button>

			<PortalDialog isOpen={parentOpen} label="Parent Dialog">
				<button type="button" onClick={() => setChildOpen(true)}>
					Open Child
				</button>
				<button type="button" onClick={() => setParentOpen(false)}>
					Close Parent
				</button>
				<PortalDialog isOpen={childOpen} label="Child Dialog">
					<button type="button" onClick={() => setChildOpen(false)}>
						Close Child
					</button>
				</PortalDialog>
			</PortalDialog>
		</div>
	);
}

describe('useInert', () => {
	let appRoot: HTMLDivElement;

	beforeEach(() => {
		document.body.innerHTML = '';
		appRoot = document.createElement('div');
		appRoot.id = 'root';
		document.body.appendChild(appRoot);
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('marks sibling background roots inert while open and restores them on close', async () => {
		const user = userEvent.setup();
		render(<NestedInertHarness />, { container: appRoot });

		expect(appRoot).not.toHaveAttribute('inert');

		await user.click(
			await screen.findByRole('button', { name: /open parent/i })
		);
		expect(appRoot).toHaveAttribute('inert');

		await user.click(
			await screen.findByRole('button', { name: /close parent/i })
		);
		expect(appRoot).not.toHaveAttribute('inert');
	});

	it('preserves inert on background roots when closing a nested child dialog while parent stays open', async () => {
		const user = userEvent.setup();
		render(<NestedInertHarness />, { container: appRoot });

		await user.click(
			await screen.findByRole('button', { name: /open parent/i })
		);
		expect(appRoot).toHaveAttribute('inert');

		await user.click(
			await screen.findByRole('button', { name: /open child/i })
		);
		expect(appRoot).toHaveAttribute('inert');

		// Closing the nested child dialog must NOT remove inert while parent is still open
		await user.click(
			await screen.findByRole('button', { name: /close child/i })
		);
		expect(appRoot).toHaveAttribute('inert');

		// Closing the parent dialog finally releases the inert lock
		await user.click(
			await screen.findByRole('button', { name: /close parent/i })
		);
		expect(appRoot).not.toHaveAttribute('inert');
	});

	it('does not strip an inert attribute that was already set externally', async () => {
		const user = userEvent.setup();
		const externalSibling = document.createElement('div');
		externalSibling.setAttribute('inert', '');
		document.body.appendChild(externalSibling);

		render(<NestedInertHarness />, { container: appRoot });

		await user.click(
			await screen.findByRole('button', { name: /open parent/i })
		);
		expect(externalSibling).toHaveAttribute('inert');
		expect(appRoot).toHaveAttribute('inert');

		await user.click(
			await screen.findByRole('button', { name: /close parent/i })
		);
		expect(appRoot).not.toHaveAttribute('inert');
		expect(externalSibling).toHaveAttribute('inert');
	});
});
