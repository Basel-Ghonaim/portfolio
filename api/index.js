// Vercel's one function: every path the CDN does not hold is rewritten to it (vercel.json). It runs
// the API's built entry, never its source (docs/development/deployment.md).
export { default } from '../apps/api/dist/function.js';
