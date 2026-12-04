/**
 * 단위 테스트용 D1 대역. Node 22 내장 SQLite(node:sqlite)에 migrations/*.sql을 모두 적용해,
 * 핸들러가 쓰는 SQL(ON CONFLICT·RETURNING 등)을 실제 SQLite로 돌린다. 배포 코드에서는 쓰지 않는다.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};

export function sqliteD1() {
  const sqlite = new DatabaseSync(":memory:");
  const dir = path.resolve(import.meta.dirname, "../../../migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(path.join(dir, f), "utf8"));
  }

  // 같은 SQL은 한 번만 준비해 다시 쓴다(공감·의견 제한 테스트가 요청 수백 번을 보낸다: 매번 준비하면
  // 바쁜 컴퓨터에서 5초 제한을 넘던 원인, 2026-12-04)
  const cache = new Map<string, ReturnType<typeof sqlite.prepare>>();
  const prepared = (sql: string) => {
    let st = cache.get(sql);
    if (!st) cache.set(sql, (st = sqlite.prepare(sql)));
    return st;
  };

  const db = {
    prepare(sql: string): Stmt {
      let args: SQLInputValue[] = [];
      const stmt: Stmt = {
        bind(...v: unknown[]) {
          args = v as SQLInputValue[];
          return stmt;
        },
        async all<T>() {
          return { results: prepared(sql).all(...args) as T[] };
        },
        async run() {
          return prepared(sql).run(...args);
        },
      };
      return stmt;
    },
  };
  /** 테스트에서 표를 직접 들여다볼 때 */
  const rows = <T>(sql: string, ...args: SQLInputValue[]) => sqlite.prepare(sql).all(...args) as T[];
  return { db, rows };
}
