import { demo } from './mode.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { seedIncidents } from './seed.js';

const file = fileURLToPath(new URL(demo ? './data/demo.json' : './data/sandbox.json', import.meta.url));
let queue = Promise.resolve();

async function write(items) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID();
  await fs.writeFile(temp, JSON.stringify(items, null, 2), { mode: 0o600 });
  await fs.rename(temp, file);
}

async function read() {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const initial = demo ? seedIncidents : [];
    await write(initial);
    return structuredClone(initial);
  }
}

function serialized(operation) {
  const result = queue.then(operation);
  queue = result.catch(() => {});
  return result;
}

export const listIncidents = () => serialized(read);

export function updateIncidents(change) {
  return serialized(async () => {
    const items = await read();
    const result = change(items);
    await write(items);
    return result;
  });
}
