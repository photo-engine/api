// Installs Git hooks for local development.
// Skipped in CI, and wherever husky is not installed
// (e.g. `npm ci --omit=dev` in production), so `prepare` never breaks an install.
if (process.env.CI === 'true') {
  process.exit(0);
}

let husky;
try {
  husky = (await import('husky')).default;
} catch {
  process.exit(0);
}
console.log(husky());
