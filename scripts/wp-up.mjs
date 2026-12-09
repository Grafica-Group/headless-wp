#!/usr/bin/env node
// Start the Tallowmere CMS: WordPress Playground (PHP in WebAssembly, SQLite), no Docker needed.
// Mounts the mu-plugin and the seed, runs the blueprint (content + media), and stays in the foreground.
//
// Environment (all optional; without the secrets the webhook and previews stay off):
//   WP_PORT                       default 9400
//   FRONTEND_URL                  default http://127.0.0.1:3000
//   TALLOWMERE_REVALIDATE_SECRET  shared with the Next.js app
//   TALLOWMERE_PREVIEW_SECRET     shared with the Next.js app
// The secrets are passed as PHP constants on the command line and never written to disk.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.WP_PORT ?? '9400';
const frontend = process.env.FRONTEND_URL ?? 'http://127.0.0.1:3000';
const PLAYGROUND_CLI = '@wp-playground/cli@3.1.68';

const args = [
  '--yes', PLAYGROUND_CLI, 'server',
  '--port', port,
  '--php', '8.3',
  '--wp', '7.2',
  // One PHP worker: a session written by one worker was not always seen by the next request (08/12/2026).
  '--workers', process.env.WP_WORKERS ?? '1',
  '--blueprint', path.join(root, 'wordpress/blueprint.json'),
  '--mount', `${path.join(root, 'wordpress/mu-plugins')}:/wordpress/wp-content/mu-plugins`,
  '--mount', `${path.join(root, 'wordpress/seed')}:/tallowmere-seed`,
  '--define', 'TALLOWMERE_FRONTEND_URL', frontend,
];
for (const name of ['TALLOWMERE_REVALIDATE_SECRET', 'TALLOWMERE_PREVIEW_SECRET']) {
  if (process.env[name]) args.push('--define', name, process.env[name]);
}

const child = spawn('npx', args, { stdio: 'inherit', cwd: root });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code) => process.exit(code ?? 1));
