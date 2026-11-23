#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/90d926577b615490edfee80d36673fa0e5a7dc8625192f690a0dc5abaf63c14f/contract';
import endContract from '../../snapshots/90d926577b615490edfee80d36673fa0e5a7dc8625192f690a0dc5abaf63c14f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d13950742d49e804b30a22887bbd7183c4e28c4268bbd5fcee1281ea10308ed5/contract';
import startContract from '../../snapshots/d13950742d49e804b30a22887bbd7183c4e28c4268bbd5fcee1281ea10308ed5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'SaleItem',
        column: col('costPrice', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
