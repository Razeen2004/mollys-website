// Runs after `astro build`: for non-production builds, add an X-Robots-Tag header to
// every asset response (belt and braces with the noindex meta + Disallow robots.txt).
import { appendFileSync, existsSync } from 'node:fs';
const production = process.env.DEPLOY_ENV === 'production';
const file = 'dist/_headers';
if (!existsSync(file)) throw new Error('dist/_headers missing');
if (!production) {
  appendFileSync(file, '\n# Staging/non-production only\n/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n');
  console.log('postbuild: non-production build -> X-Robots-Tag noindex added');
} else console.log('postbuild: production build -> indexing allowed');
