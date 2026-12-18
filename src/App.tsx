import { useState } from 'react';
import { Modal } from './components/Modal';

export function App() {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<div className="min-h-screen bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-50">
			<main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center gap-6 p-8">
				<div className="space-y-2">
					<h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
						accessible-ui-primitives
					</h1>
					<p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
						WAI-ARIA APG compliant React 19 primitives and hooks.
						Run{' '}
						<code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100">
							npm run storybook
						</code>{' '}
						to browse interactive documentation.
					</p>
				</div>

				<button
					type="button"
					onClick={() => setIsOpen(true)}
					className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
				>
					Open Demo Modal
				</button>

				<Modal
					isOpen={isOpen}
					onClose={() => setIsOpen(false)}
					title="Accessible Modal Primitive"
					description="Press Escape, click outside, or use the Close button to restore focus to the trigger."
				>
					<div className="flex justify-end gap-3 pt-2">
						<button
							type="button"
							onClick={() => setIsOpen(false)}
							className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
						>
							Close
						</button>
					</div>
				</Modal>
			</main>
		</div>
	);
}

export default App;
