import request from 'supertest';
import { describe, expect, it } from '@jest/globals';
import app from '../app';

const PASSWORD = 'password123';
const ACME_ORG_ID = 'a0000000-0000-0000-0000-000000000001';
const GLOBEX_TICKET_ID = '10000000-0000-0000-0000-000000000011';
const DIANA_ID = '00000000-0000-0000-0000-000000000004';

async function loginAs(email: string) {
  const response = await request(app).post('/api/auth/login').send({
    email,
    password: PASSWORD,
  });

  expect(response.status).toBe(200);

  return response.body.data.accessToken as string;
}

describe('Ticket multi-tenant isolation', () => {
  it('lists only tickets from the authenticated organization', async () => {
    const accessToken = await loginAs('alice@acme.com');

    const response = await request(app)
      .get('/api/tickets')
      .query({ page: 1, pageSize: 15 })
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items.length).toBeGreaterThan(0);
    expect(response.body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ organization_id: ACME_ORG_ID }),
      ])
    );
    expect(
      response.body.data.items.every(
        (ticket: { organization_id: string }) => ticket.organization_id === ACME_ORG_ID
      )
    ).toBe(true);
    expect(
      response.body.data.items.some((ticket: { id: string }) => ticket.id === GLOBEX_TICKET_ID)
    ).toBe(false);
  });

  it('denies cross-organization reads and mutations', async () => {
    const accessToken = await loginAs('alice@acme.com');

    const getResponse = await request(app)
      .get(`/api/tickets/${GLOBEX_TICKET_ID}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(getResponse.status).toBe(404);
    expect(getResponse.body).toMatchObject({
      success: false,
      error: 'TICKET_NOT_FOUND',
    });

    const updateResponse = await request(app)
      .patch(`/api/tickets/${GLOBEX_TICKET_ID}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Cross-org update attempt' });

    expect(updateResponse.status).toBe(404);
    expect(updateResponse.body.error).toBe('TICKET_NOT_FOUND');

    const deleteResponse = await request(app)
      .delete(`/api/tickets/${GLOBEX_TICKET_ID}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body.error).toBe('TICKET_NOT_FOUND');
  });

  it('rejects assigning a ticket to a user from another organization', async () => {
    const accessToken = await loginAs('alice@acme.com');

    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Cross-org assignment attempt',
        assignedToId: DIANA_ID,
      });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: 'INVALID_ASSIGNEE',
      message: 'Assigned user must belong to the same organization',
    });
  });
});