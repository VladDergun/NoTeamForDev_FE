# Readability

Use `$code-humanizer` for a final pass on handwritten code and tests you change.
If the skill is unavailable, follow the same essentials. Group related statements,
leave a blank line between distinct steps, and briefly explain non-obvious constraints
or ordering. Keep simple code free of narration. Preserve behavior and avoid unrelated
formatting or changes to generated files.

Use Prettier and Oxlint. Keep the generated API schema in `src/shared/api/schema.d.ts` untouched.
