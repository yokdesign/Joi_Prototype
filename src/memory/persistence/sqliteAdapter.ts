/**
 * SQLite Persistence Adapter — skeleton for future implementation.
 *
 * Requires `better-sqlite3` dependency (not yet added).
 * All methods throw "not_implemented" to satisfy the interface contract.
 */

import type {
  MemoryPersistenceAdapter,
  MemorySnapshot,
  PersistenceOp,
} from "../memoryTypes.js";

export class SqlitePersistenceAdapter implements MemoryPersistenceAdapter {
  private readonly dbPath: string;

  constructor(dbPath = "artifacts/memory.db") {
    this.dbPath = dbPath;
  }

  async loadAll(): Promise<MemorySnapshot> {
    throw new Error(`SqlitePersistenceAdapter.loadAll not_implemented (db: ${this.dbPath})`);
  }

  async persist(_delta: PersistenceOp): Promise<void> {
    throw new Error(`SqlitePersistenceAdapter.persist not_implemented (db: ${this.dbPath})`);
  }

  async flush(): Promise<void> {
    throw new Error(`SqlitePersistenceAdapter.flush not_implemented (db: ${this.dbPath})`);
  }
}
