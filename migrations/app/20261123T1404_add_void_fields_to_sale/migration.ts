#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0b85bbc8f8ff3f1c0f08a5c3f6009caa958cac230728e88f5f6dff6f7585ee2a/contract';
import endContract from '../../snapshots/0b85bbc8f8ff3f1c0f08a5c3f6009caa958cac230728e88f5f6dff6f7585ee2a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/90d926577b615490edfee80d36673fa0e5a7dc8625192f690a0dc5abaf63c14f/contract';
import startContract from '../../snapshots/90d926577b615490edfee80d36673fa0e5a7dc8625192f690a0dc5abaf63c14f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Sale',
        column: col('voidReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Sale',
        column: col('voidedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Sale',
        column: col('voidedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
