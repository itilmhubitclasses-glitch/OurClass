import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env'), quiet: true });

const port = Number(process.env.PORT) || 5000;
const serverUrl = `http://127.0.0.1:${port}/api/auth/me`;

async function isServerUp(timeoutMs = 500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(serverUrl, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function waitForServer(maxWaitMs = 3000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (await isServerUp(300)) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

async function main() {
  const alreadyRunning = await isServerUp();
  if (alreadyRunning) {
    console.log(`Backend server already running on port ${port}`);
  } else {
    const serverChild = spawn(
      process.execPath,
      [path.join(rootDir, 'server', 'index.js')],
      { cwd: rootDir, stdio: 'inherit' },
    );
    children.push(serverChild);
    serverChild.on('exit', (code) => {
      if (!shuttingDown && code) {
        shutdown(code);
      }
    });
    await waitForServer();
  }

  const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
  const viteChild = spawn(
    process.execPath,
    [viteBin, ...process.argv.slice(2)],
    { cwd: rootDir, stdio: 'inherit' },
  );
  children.push(viteChild);
  viteChild.on('exit', (code) => {
    shutdown(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  shutdown(1);
});
