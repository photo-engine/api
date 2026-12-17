// Installs Git hooks for local development.
// Skipped in CI and in production installs, where husky is not needed
// (and may not be installed at all with --omit=dev).
if (process.env.CI === 'true' || process.env.NODE_ENV === 'production') {
  process.exit(0);
}
const husky = (await import('husky')).default;
console.log(husky());
