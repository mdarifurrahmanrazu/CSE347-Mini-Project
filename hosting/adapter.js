import session from "express-session";
import { createHmac } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { createApp } from "../server/app.js";
import { createSeed } from "../server/mock-data/seed.js";
import { attachMarketplace } from "./marketplace.js";
const table = "campus_sync_spaces";
let instance;
export function hosted(db) {
  if (instance) return instance;
  class HostedSessions extends session.Store {
    get(sid, cb) {
      db.from(table)
        .select("payload")
        .eq("id", "session:" + sid)
        .maybeSingle()
        .then(({ data, error }) =>
          cb(
            error,
            data && new Date(data.payload.cookie.expires) > new Date()
              ? data.payload
              : null,
          ),
        );
    }
    set(sid, data, cb) {
      db.from(table)
        .upsert({ id: "session:" + sid, payload: data, revision: 0 })
        .select("id")
        .then(({ error }) => cb?.(error));
    }
    destroy(sid, cb) {
      db.from(table)
        .delete()
        .eq("id", "session:" + sid)
        .then(({ error }) => cb?.(error));
    }
  }
  const repository = {
    async run(space, fn, includeMarketplace = true) {
      const key = "workspace:" + space;
      let { data: row, error } = await db
        .from(table)
        .select("revision,payload")
        .eq("id", key)
        .maybeSingle();
      if (error) throw error;
      if (!row) {
        const { data: config, error: e } = await db
          .from(table)
          .select("payload")
          .eq("id", "university")
          .single();
        if (e) throw e;
        const seed = createSeed(config.payload);
        const { data, error: insertError } = await db
          .from(table)
          .insert({ id: key, revision: 0, payload: seed })
          .select("payload,revision")
          .single();
        if (insertError) throw insertError;
        row = data;
      }
      const before = structuredClone(row.payload);
      let finish;
      if (includeMarketplace) {
        const catalogues = [];
        for (let offset = 0; ; offset += 100) {
          const { data, error } = await db
            .from(table)
            .select("id,exchange:payload->exchange")
            .like("id", "workspace:%")
            .neq("id", key)
            .not("payload->exchange", "is", null)
            .order("id")
            .range(offset, offset + 99);
          if (error) throw error;
          catalogues.push(...data.map((r) => r.exchange).filter(Boolean));
          if (data.length < 100) break;
        }
        finish = attachMarketplace(row.payload, space, catalogues);
      }
      let result, committedError;
      try {
        result = await fn(row.payload);
      } catch (e) {
        if (!e.commit) throw e;
        committedError = e;
      }
      finish?.();
      if (!isDeepStrictEqual(before, row.payload)) {
        const { data, error } = await db
          .from(table)
          .update({ payload: row.payload, revision: row.revision + 1 })
          .eq("id", key)
          .eq("revision", row.revision)
          .select("id");
        if (error) throw error;
        if (!data.length)
          throw Object.assign(
            new Error(
              "Another action just updated this workspace. Please retry.",
            ),
            { status: 409 },
          );
      }
      if (committedError) throw committedError;
      return result;
    },
  };
  const bucket = (key) =>
    db.storage.from(
      key.endsWith(".pdf") ? "campus-protected-pdfs" : "campus-note-pages",
    );
  const media = {
    async put(k, b) {
      const { error } = await bucket(k).upload(k, b, {
        contentType: k.endsWith(".pdf") ? "application/pdf" : "image/jpeg",
        upsert: false,
      });
      if (error) throw error;
    },
    async get(k) {
      const { data, error } = await bucket(k).download(k);
      if (error) throw error;
      return Buffer.from(await data.arrayBuffer());
    },
    async remove(k) {
      await bucket(k).remove([k]);
    },
  };
  instance = createApp({
    repository,
    media,
    hosted: true,
    sessionStore: new HostedSessions(),
    secret: createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY)
      .update("campus-sync-session-v1")
      .digest("hex"),
    verifyIdentity: async (token) => {
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user?.email_confirmed_at)
        throw Object.assign(new Error("Invalid university identity."), {
          status: 401,
        });
      return data.user.email;
    },
  });
  return instance;
}
