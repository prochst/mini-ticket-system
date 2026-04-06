import { beforeAll, beforeEach, afterAll, jest } from '@jest/globals';
import { Client } from 'pg';
import knex from '../database/connection';
import knexConfig from '../knexfile';

type TestConnection = {
	host: string;
	port: number;
	database: string;
	user: string;
	password: string;
};

const testConnection = knexConfig.test.connection as TestConnection;

async function ensureTestDatabase(): Promise<void> {
	const adminClient = new Client({
		host: testConnection.host,
		port: testConnection.port,
		database: 'postgres',
		user: testConnection.user,
		password: testConnection.password,
	});

	await adminClient.connect();

	try {
		const result = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [
			testConnection.database,
		]);

		if (result.rowCount === 0) {
			const escapedDatabaseName = testConnection.database.replace(/"/g, '""');
			await adminClient.query(`CREATE DATABASE "${escapedDatabaseName}"`);
		}
	} finally {
		await adminClient.end();
	}
}

async function resetTestData(): Promise<void> {
	await knex.raw('TRUNCATE TABLE tickets, users, organizations RESTART IDENTITY CASCADE');
	await knex.seed.run();
}

jest.setTimeout(30000);

beforeAll(async () => {
	await ensureTestDatabase();
	await knex.migrate.rollback(undefined, true);
	await knex.migrate.latest();
});

beforeEach(async () => {
	await resetTestData();
});

afterAll(async () => {
	await knex.destroy();
});
