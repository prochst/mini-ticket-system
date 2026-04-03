import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('tickets', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('title', 255).notNullable();
    table.text('description').nullable();

    table
      .string('status', 20)
      .notNullable()
      .defaultTo('open')
      .checkIn(['open', 'in_progress', 'resolved', 'closed']);

    table
      .string('priority', 20)
      .notNullable()
      .defaultTo('medium')
      .checkIn(['low', 'medium', 'high', 'critical']);

    table
      .uuid('organization_id')
      .notNullable()
      .references('id')
      .inTable('organizations')
      .onDelete('CASCADE');

    table
      .uuid('created_by_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('RESTRICT');

    table
      .uuid('assigned_to_id')
      .nullable()
      .references('id')
      .inTable('users')
      .onDelete('SET NULL');

    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['organization_id'], 'idx_tickets_organization_id');
    table.index(['created_by_id'], 'idx_tickets_created_by_id');
    table.index(['assigned_to_id'], 'idx_tickets_assigned_to_id');
    table.index(['status'], 'idx_tickets_status');
    table.index(['priority'], 'idx_tickets_priority');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('tickets');
}
