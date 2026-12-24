import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const PACKS_BUCKET = "discount-packs";

const getStatus = (error) => Number(error.status || error.statusCode || error.originalError?.status);

function isMissing(error) {
  return [400, 404].includes(getStatus(error)) || /not found|does not exist/i.test(error.message || "");
}

/** Small JSON files in a private Supabase bucket. `writeOnce` never replaces a file, so two requests cannot both win. */
export function createBucketStore(admin, bucket = PACKS_BUCKET) {
  const files = () => admin.storage.from(bucket);

  return {
    async prepare() {
      const { data } = await admin.storage.getBucket(bucket);
      if (data) return;
      const { error } = await admin.storage.createBucket(bucket, { public: false, fileSizeLimit: 64 * 1024 });
      if (error && !/already exists/i.test(error.message || "")) throw error;
    },

    async read(path) {
      const { data, error } = await files().download(path);
      if (!error) return JSON.parse(await data.text());
      if (isMissing(error)) return null;
      throw error;
    },

    /** Returns false when the file is already there. */
    async writeOnce(path, value) {
      const { error } = await files().upload(path, Buffer.from(JSON.stringify(value), "utf8"), {
        contentType: "application/json",
        upsert: false,
        cacheControl: "0",
      });
      if (!error) return true;
      if (getStatus(error) === 409 || /already exists|duplicate/i.test(error.message || "")) return false;
      throw error;
    },

    /** Names inside a folder, newest day first. */
    async list(folder, limit = 100) {
      const { data, error } = await files().list(folder, { limit, sortBy: { column: "name", order: "desc" } });
      if (!error) return (data || []).map((entry) => entry.name);
      if (isMissing(error)) return [];
      throw error;
    },

    async remove(path) {
      const { error } = await files().remove([path]);
      if (error) throw error;
    },
  };
}

/** The same files in this computer's temp folder, for trying packs out locally without touching the real store. */
export function createLocalStore() {
  const root = join(tmpdir(), "phantom-packs-test");

  return {
    async prepare() {},

    async read(path) {
      try {
        return JSON.parse(await readFile(join(root, path), "utf8"));
      } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
      }
    },

    async writeOnce(path, value) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      try {
        await writeFile(file, JSON.stringify(value), { flag: "wx" });
        return true;
      } catch (error) {
        if (error.code === "EEXIST") return false;
        throw error;
      }
    },

    async list(folder) {
      const names = await readdir(join(root, folder)).catch(() => []);
      return names.sort().reverse();
    },

    async remove(path) {
      await rm(join(root, path), { force: true });
    },
  };
}
