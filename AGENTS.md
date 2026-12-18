# AGENTS.md — accessible-ui-primitives

## Architectural Boundary

- **100% domain-agnostic**: `accessible-ui-primitives` provides reusable, accessible React 19 UI primitives and hooks. Never import or encode application-specific domain concepts (such as ticketing, seat listings, pricing, or venue filters).

## Stack & Project Layout

- **Runtime & tooling**: React 19, TypeScript 7 (`@typescript/native` for `tsc` + `@typescript/typescript6` side-by-side for Storybook/ESLint; `strict: true`, `jsx: "react-jsx"`), Vite 8 (`@vitejs/plugin-react`), Tailwind CSS v4 (`@tailwindcss/vite`, imported via `@import 'tailwindcss';` in `src/index.css`), ESLint 9 flat config (`eslint.config.js` with `typescript-eslint`, `jsx-a11y`, `react-hooks`, `react-refresh`, `eslint-plugin-playwright`, and `eslint-config-prettier`), Vitest 5 (`jsdom`), Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom/vitest`, `jest-axe`), Playwright + `@axe-core/playwright` (`e2e/`), and Storybook (`@storybook/react-vite`, `@storybook/addon-docs`, `remark-gfm`).
- **Directory layout & colocation** (never create a separate `src/tests/` or `src/test/` directory):
    - `src/components/<ComponentName>/`: colocates `<Name>.tsx`, `<Name>.types.ts` (when needed), `<Name>.test.tsx`, `<Name>.stories.tsx`, `<Name>.mdx`, and `index.ts`.
    - `src/hooks/`: `use<Name>.ts` colocated with `use<Name>.test.{ts,tsx}`.
    - `src/lib/`: pure domain-agnostic utilities colocated with `<name>.test.ts`.
    - `src/index.ts`: public library entrypoint exporting all public components, hooks, utilities, and types.
    - `.storybook/`: `main.ts` and `preview.ts`.
    - `e2e/`: Playwright real-browser E2E and `@axe-core/playwright` WCAG 2.2 AA audit tests, configured by `playwright.config.ts`.
    - `vitest.setup.ts`: global Vitest + Testing Library + `jest-axe` setup.

## Naming Conventions

- **Files & directories**:
    - Component folders and files: `PascalCase` (`Modal/Modal.tsx`).
    - Custom hooks: `camelCase` prefixed with `use` (`useFocusTrap.ts`, `useFocusReturn.ts`, `useInert.ts`, `useScrollLock.ts`).
    - Pure utilities and helpers: `camelCase` (`modalStack.ts`).
    - Tests, stories, and docs: `<base>.test.{ts,tsx}`, `<base>.stories.tsx`, `<base>.mdx`.
- **Symbols & exports**:
    - Prefer named exports (`export function Modal`, `export type ModalProps`, `export function useFocusTrap`).
    - Callback props use `on<Event>` (`onClose`, `onActivate`); internal handlers use `handle<Action>`.
    - Constants use `SCREAMING_SNAKE_CASE` with `as const`.
    - Story interactive harnesses follow `Interactive<Component>Wrapper` (never call React hooks directly inside a CSF `render` arrow function).

## Formatting, Styling & Code Conventions

- **Prettier (`.prettierrc`)**: tabs (`useTabs: true`, `tabWidth: 4`), single quotes, semicolons, ES5 trailing commas, and automatic Tailwind class sorting via `prettier-plugin-tailwindcss` (`tailwindStylesheet: "./src/index.css"`). Always format `.ts`, `.tsx`, `.mdx`, `.md`, `.html`, `.css`, and `.json` files.
- **EditorConfig (`.editorconfig`)**: tabs (`indent_size = 4`), LF line endings; 4-space indentation for `.yml`, `.yaml`, `.md`, and `.mdx`.
- **Tailwind CSS v4 only**: do not use inline `style={{ ... }}` props in components or stories unless dynamic viewport geometry requires it (e.g., scrollbar gap compensation in `useScrollLock`).
- **No nested ternaries**: use flat early-return helper functions or typed `Record<...>` maps.
- **TypeScript & React discipline**:
    - Use `import type` (or inline `type` specifiers) for type-only imports (`@typescript-eslint/consistent-type-imports`).
    - Keep component modules exporting only React components so `react-refresh/only-export-components` stays satisfied; move non-component state/helpers into sibling `.ts` modules.
    - Never call `setState` synchronously inside `useEffect` (`react-hooks/set-state-in-effect`).
    - Use React `useId()` for collision-free ARIA linkages (`aria-labelledby`, `aria-describedby`, `<label htmlFor>`).

## Testing & Storybook Conventions

- **Vitest & Testing Library**:
    - Colocate tests matching `src/**/*.{test,spec}.{ts,tsx}` (configured in `vitest.config.ts`).
    - Simulate user interactions with `@testing-library/user-event` (`userEvent.setup()`) rather than `fireEvent`.
    - Prefer accessible queries (`findByRole`, `getByRole`, `findByText`) over `data-testid`; reserve `queryBy*` for asserting absence.
    - Run `jest-axe` (`expect(await axe(baseElement)).toHaveNoViolations()`) on rendered primitives.
- **Storybook & MDX**:
    - Use CSF3 (`Meta<typeof Component>`, `StoryObj<typeof Component>`) under `Primitives/<Name>`.
    - Pair every `.stories.tsx` with a colocated `.mdx` attached via `<Meta of={*Stories} />`, live `<Canvas of={...} />` blocks, and explicit GFM Markdown Props tables (`remark-gfm` is configured in `.storybook/main.ts`).

## Windows PowerShell 5.1 & Verification Commands

- PowerShell 5.1 does not support `&&` as a command separator; chain commands with `;` or check `$LASTEXITCODE`.
- Always run formatting, linting, typecheck, and tests before committing:
    - `npm run format; npm run format:check`
    - `npm run lint; npm run typecheck; npm test`
    - `npm run build-storybook`
    - `npm run test:e2e`
- Commit using Conventional Commits (`type(scope): concise summary`) with a concise body summarizing key changes.
