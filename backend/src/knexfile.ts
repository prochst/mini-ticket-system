import type { Knex } from 'knex';
import path from 'path';
import { config } from './config';

const knexConfig: Record<string, Knex.Config> = {
  development: {
    client: 'pg',
    connection: {
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: config.database.user,
      password: config.database.password,
    },
    pool: { min: 2, max: 10 },
    migrations: {
      directory: path.join(__dirname, 'database/migrations'),
      extension: 'ts',
    },
    seeds: {
      directory: path.join(__dirname, 'database/seeds'),
      extension: 'ts',
    },
  },
  test: {
    client: 'pg',
    connection: {
      host: config.database.host,
      port: config.database.port,
      database: `${config.database.name}_test`,
      user: config.database.user,
      password: config.database.password,
    },
    pool: { min: 1, max: 5 },
    migrations: {
      directory: path.join(__dirname, 'database/migrations'),
      extension: 'ts',
    },
    seeds: {
      directory: path.join(__dirname, 'database/seeds'),
      extension: 'ts',
    },
  },
};

export default knexConfig;
