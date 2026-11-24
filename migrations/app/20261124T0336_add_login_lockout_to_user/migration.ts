#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0b85bbc8f8ff3f1c0f08a5c3f6009caa958cac230728e88f5f6dff6f7585ee2a/contract';
import startContract from '../../snapshots/0b85bbc8f8ff3f1c0f08a5c3f6009caa958cac230728e88f5f6dff6f7585ee2a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bacc0d2d6e196648a54787ac4684729d597b4d3ce90a79275213b8eaa4759c46/contract';
import endContract from '../../snapshots/bacc0d2d6e196648a54787ac4684729d597b4d3ce90a79275213b8eaa4759c46/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('failedLogins', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('lockedUntil', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
