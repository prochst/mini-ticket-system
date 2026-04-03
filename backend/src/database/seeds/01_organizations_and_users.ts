import { Knex } from 'knex';
import bcrypt from 'bcrypt';

const ORGS = [
  { id: 'a0000000-0000-0000-0000-000000000001', name: 'Acme Corp' },
  { id: 'b0000000-0000-0000-0000-000000000002', name: 'Globex Inc' },
];

const PASSWORD = 'password123';

export async function seed(knex: Knex): Promise<void> {
  await knex('users').del();
  await knex('organizations').del();

  await knex('organizations').insert(ORGS);

  const hash = await bcrypt.hash(PASSWORD, 10);

  await knex('users').insert([
    { id: '00000000-0000-0000-0000-000000000001', email: 'alice@acme.com', name: 'Alice Johnson', password_hash: hash, organization_id: ORGS[0].id },
    { id: '00000000-0000-0000-0000-000000000002', email: 'bob@acme.com', name: 'Bob Smith', password_hash: hash, organization_id: ORGS[0].id },
    { id: '00000000-0000-0000-0000-000000000003', email: 'charlie@globex.com', name: 'Charlie Brown', password_hash: hash, organization_id: ORGS[1].id },
    { id: '00000000-0000-0000-0000-000000000004', email: 'diana@globex.com', name: 'Diana Prince', password_hash: hash, organization_id: ORGS[1].id },
  ]);
}
