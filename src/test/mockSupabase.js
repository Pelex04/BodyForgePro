// A stand-in for the Supabase client. Every query resolves to an empty
// result, nobody is logged in, and realtime channels do nothing.

const tables = {};

/** Lets a test decide what a table returns. Call with no rows to reset. */
export function setTable(name, rows) {
  if (rows) tables[name] = rows;
  else delete tables[name];
}

function queryBuilder(table) {
  const rows = tables[table] ?? [];
  const emptyResult = { data: rows, error: null, count: rows.length };
  const builder = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "then") {
          return (resolve) => resolve(emptyResult);
        }
        if (prop === "single" || prop === "maybeSingle") {
          return () => Promise.resolve({ data: rows[0] ?? null, error: null });
        }
        return () => builder;
      },
    }
  );
  return builder;
}

const channel = {
  on() {
    return channel;
  },
  subscribe() {
    return channel;
  },
  unsubscribe() {},
};

export const supabase = {
  from: (table) => queryBuilder(table),
  channel: () => channel,
  removeChannel: () => {},
  functions: { invoke: async () => ({ data: null, error: null }) },
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe() {} } },
    }),
    signInWithPassword: async () => ({ data: {}, error: { message: "mock" } }),
    signUp: async () => ({ data: {}, error: { message: "mock" } }),
    signOut: async () => ({ error: null }),
    resetPasswordForEmail: async () => ({ error: null }),
  },
};
