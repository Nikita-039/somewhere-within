// Starts Somewhere Within if it isn't running yet, then opens it in its own window.
// If a newer version has been built since it was started, the old one is swapped for it first.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, openSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), online = existsSync(path.join(root, '.env.local'));
const read = f => { try { return readFileSync(path.join(root, f), 'utf8').trim(); } catch { return ''; } };
// The online space and the laptop-only one are built and run separately. ".next-current" names the newest online build.
const build = online ? read('.next-current') || '.next-online' : '.next', port = process.env.WORLD_PORT || (online ? '4129' : '4128'), url = `http://localhost:${port}/`;
process.env.WORLD_BUILD = build;
const next = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), wait = ms => new Promise(r => setTimeout(r, ms));
const page = async () => { try { const t = await (await fetch(url, { signal: AbortSignal.timeout(2500) })).text(); return t.includes('Somewhere Within') ? t : ''; } catch { return ''; } };

if (!existsSync(path.join(root, build, 'BUILD_ID')) && spawnSync(process.execPath, [next, 'build'], { cwd: root, stdio: 'inherit', windowsHide: true }).status) process.exit(1);
const newest = read(path.join(build, 'BUILD_ID'));
let now = await page();
if (now && !now.includes(newest)) {
  // Only ever stops this app's own server: it must hold this port and have been started from this folder.
  const find = `$c = Get-NetTCPConnection -State Listen -LocalPort ${Number(port)} -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)"; "$($p.ProcessId)|$($p.CommandLine)" }`;
  const [pid, line = ''] = spawnSync('powershell', ['-NoProfile', '-Command', find], { encoding: 'utf8', windowsHide: true }).stdout.trim().split('|');
  if (Number(pid) && line.toLowerCase().includes(next.toLowerCase())) {
    process.kill(Number(pid));
    for (let i = 0; i < 20 && (now = await page()); i++) await wait(250);
  }
}
if (!now) {
  const log = openSync(path.join(root, build, 'server.log'), 'a');
  spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', port], { cwd: root, detached: true, windowsHide: true, stdio: ['ignore', log, log] }).unref();
  for (let i = 0; i < 60 && !await page(); i++) await wait(500);
}
if (!process.env.WORLD_NO_OPEN) {
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(Boolean).map(p => path.join(p, 'Microsoft/Edge/Application/msedge.exe')).find(p => existsSync(p));
  spawn(edge ?? 'explorer.exe', edge ? [`--app=${url}`, '--window-size=1360,900'] : [url], { detached: true, stdio: 'ignore' }).unref();
}
process.exit(0);
