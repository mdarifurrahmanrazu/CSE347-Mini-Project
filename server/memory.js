import { createSeed } from "../mock-data/seed.js";
export function memoryRepository() {
  const spaces = new Map(),
    locks = new Map();
  return {
    async run(key, fn) {
      const prior = locks.get(key) || Promise.resolve();
      const task = prior
        .catch(() => {})
        .then(async () => {
          if (!spaces.has(key)) spaces.set(key, createSeed());
          const draft = structuredClone(spaces.get(key));
          try {
            const result = await fn(draft);
            spaces.set(key, draft);
            return result;
          } catch (e) {
            if (e.commit) spaces.set(key, draft);
            throw e;
          }
        });
      locks.set(key, task);
      try {
        return await task;
      } finally {
        if (locks.get(key) === task) locks.delete(key);
      }
    },
  };
}
export function memoryMedia() {
  const files = new Map();
  return {
    async put(k, b) {
      files.set(k, Buffer.from(b));
    },
    async get(k) {
      const b = files.get(k);
      if (!b) throw new Error("This image is unavailable.");
      return b;
    },
    async remove(k) {
      files.delete(k);
    },
  };
}
