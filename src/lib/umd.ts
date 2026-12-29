import spawn from 'cross-spawn-cb';
import { safeRm } from 'fs-remove-compat';
import { installSync } from 'install-optional';
import debounce from 'lodash.debounce';
import { bind } from 'node-version-call';
import path from 'path';
import Queue from 'queue-cb';
import resolveBin from 'resolve-bin-sync';
import type { CommandCallback, CommandOptions } from 'tsds-lib';
import url from 'url';

const major = +process.versions.node.split('.')[0];
// `node -e`, `node -p` and stdin scripts define require and __filename as globals, so a typeof check alone
// sends the ESM build down the CJS branch there; only the CJS build has module-scoped bindings that differ from the globals.
const __dirname = path.dirname(typeof __filename !== 'undefined' && __filename !== global.__filename ? __filename : url.fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '..', '..');

const installSyncRollup = debounce(installSync as unknown as (...args: unknown[]) => void, 300, { leading: true, trailing: false }) as unknown as typeof installSync;

function run(_args: string[], options: CommandOptions, callback: CommandCallback) {
  const cwd: string = (options.cwd as string) || process.cwd();
  const dest = path.join(cwd, 'dist', 'umd');
  const configRoot = path.join(dist, 'esm', 'rollup');

  try {
    installSyncRollup('rollup', `${process.platform}-${process.arch}`, { cwd });
    const rollup = resolveBin('rollup');

    const queue = new Queue(1);
    queue.defer((cb) => safeRm(dest, (err) => cb(err)));
    queue.defer(spawn.bind(null, rollup, ['--config', path.join(configRoot, 'config.js')], options));
    queue.defer(spawn.bind(null, rollup, ['--config', path.join(configRoot, 'config.min.js')], options));
    queue.await(callback);
  } catch (err) {
    return callback(err instanceof Error ? err : new Error(String(err)));
  }
}

type umdFunction = (args: string[], options: CommandOptions, callback: CommandCallback) => void;

const worker = (major >= 20 ? run : bind('>=20', path.join(dist, 'cjs', 'lib', 'umd.js'), { callbacks: true })) as umdFunction;

export default function umd(args: string[], options: CommandOptions, callback: CommandCallback): void {
  worker(args, options, callback);
}
