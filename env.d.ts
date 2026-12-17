/// <reference path=".astro/types.d.ts" />

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta: Record<string, unknown> }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

declare module 'cloudflare:workers' {
  export const env: {
    DB?: D1Database;
    HASH_SALT?: string;
    SITE_MODE?: string;
  };
}

interface ImportMetaEnv {
  readonly SITE_MODE?: 'production' | 'preview';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
