import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { loadConfig } from '../config';
import { DbService } from './db.service';

@Global()
@Module({
  providers: [
    {
      provide: DbService,
      useFactory: () => new DbService(new Pool({ connectionString: loadConfig().DATABASE_URL, max: 10 })),
    },
  ],
  exports: [DbService],
})
export class DbModule {}
