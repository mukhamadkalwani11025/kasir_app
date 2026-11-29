#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1a877088fd05234df2f538d70980da661c17a24d36c57c6db9c7e4f016cd0d5a/contract';
import endContract from '../../snapshots/1a877088fd05234df2f538d70980da661c17a24d36c57c6db9c7e4f016cd0d5a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/bacc0d2d6e196648a54787ac4684729d597b4d3ce90a79275213b8eaa4759c46/contract';
import startContract from '../../snapshots/bacc0d2d6e196648a54787ac4684729d597b4d3ce90a79275213b8eaa4759c46/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Setting',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('value', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Setting',
        constraint: 'Setting_key_key',
        columns: ['key'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
