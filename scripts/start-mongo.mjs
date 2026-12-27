import { readdir, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mongoRoot = path.join(root, '.local', 'mongodb');
let entries;
try {
  entries = await readdir(mongoRoot, { withFileTypes: true });
} catch {
  console.error('Portable MongoDB was not found. See README.md for database setup.');
  process.exit(1);
}
const folder = entries.find(entry => entry.isDirectory() && entry.name.startsWith('mongodb-'));
if (!folder) {
  console.error('MongoDB archive directory was not found.');
  process.exit(1);
}
const executable = path.join(mongoRoot, folder.name, 'bin', 'mongod.exe');
const dataPath = path.join(root, '.local', 'data');
await mkdir(dataPath, { recursive: true });
const child = spawn(executable, ['--dbpath', dataPath, '--port', '27027'], { stdio: 'inherit' });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 0; });
