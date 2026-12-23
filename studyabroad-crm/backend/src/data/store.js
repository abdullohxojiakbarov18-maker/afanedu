const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const DB_PATH = path.resolve(__dirname, 'db.json');

let memoryCache = null;
let writeQueue = Promise.resolve();

const defaultState = {
  meta: {
    seededAt: null,
    version: 1,
  },
  users: [],
  teachers: [],
  groups: [],
  students: [],
  attendance: [],
  payments: [],
  programs: [],
  companyDocs: [],
  applications: [],
};

async function ensureDir(dirPath) {
  await fs.promises.mkdir(dirPath, { recursive: true });
}

async function readStore() {
  if (memoryCache) return memoryCache;

  try {
    const raw = await fs.promises.readFile(DB_PATH, 'utf-8');
    memoryCache = JSON.parse(raw);
    return memoryCache;
  } catch (err) {
    if (err.code === 'ENOENT') {
      memoryCache = structuredClone(defaultState);
      return memoryCache;
    }
    throw err;
  }
}

async function writeStore(data) {
  memoryCache = data;
  writeQueue = writeQueue.then(async () => {
    await ensureDir(path.dirname(DB_PATH));
    const tmpPath = `${DB_PATH}.tmp`;
    await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    await fs.promises.rename(tmpPath, DB_PATH);
  });
  await writeQueue;
  return memoryCache;
}

async function updateStore(mutator) {
  const db = await readStore();
  const result = await mutator(db);
  await writeStore(db);
  return result;
}

function getNextId(collection) {
  if (!Array.isArray(collection) || collection.length === 0) return 1;
  return Math.max(...collection.map((item) => Number(item.id) || 0)) + 1;
}

function hasDatabaseFile() {
  return fs.existsSync(DB_PATH);
}

function getUploadsDirs() {
  return [
    env.UPLOADS_DIR,
    path.join(env.UPLOADS_DIR, 'receipts'),
    path.join(env.UPLOADS_DIR, 'docs'),
    path.join(env.UPLOADS_DIR, 'avatars'),
    path.join(env.UPLOADS_DIR, 'applications'),
  ];
}

async function ensureUploadsDirs() {
  for (const dir of getUploadsDirs()) {
    await ensureDir(dir);
  }
}

module.exports = {
  DB_PATH,
  defaultState,
  readStore,
  writeStore,
  updateStore,
  getNextId,
  hasDatabaseFile,
  ensureUploadsDirs,
};

