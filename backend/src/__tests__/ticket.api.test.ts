import request from 'supertest';
import { describe, expect, it } from '@jest/globals';
import app from '../app';

const ALICE_EMAIL = 'alice@acme.com';
const BOB_ID = '00000000-0000-0000-0000-000000000002';
const PASSWORD = 'password123';

async function loginAs(email: string) {
  const response = await request(app).post('/api/auth/login').send({
    email,
    password: PASSWORD,
  });

  expect(response.status).toBe(200);

  return response.body.data.accessToken as string;
}

describe('Ticket API', () => {
  it('supports ticket CRUD operations for an authenticated user', async () => {
    const accessToken = await loginAs(ALICE_EMAIL);

    const createResponse = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'API created ticket',
        description: 'Created through the integration test suite',
        priority: 'high',
        assignedToId: BOB_ID,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.success).toBe(true);
    expect(createResponse.body.data).toMatchObject({
      title: 'API created ticket',
      description: 'Created through the integration test suite',
      priority: 'high',
      status: 'open',
      created_by_id: '00000000-0000-0000-0000-000000000001',
      organization_id: 'a0000000-0000-0000-0000-000000000001',
      assigned_to_id: BOB_ID,
    });

    const ticketId = createResponse.body.data.id as string;

    const listResponse = await request(app)
      .get('/api/tickets')
      .query({ page: 1, pageSize: 15 })
      .set('Authorization', `Bearer ${accessToken}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: ticketId, title: 'API created ticket' })])
    );

    const getResponse = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(getResponse.status).toBe(200);
    expect(getResponse.body.data.id).toBe(ticketId);

    const updateResponse = await request(app)
      .patch(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'API updated ticket',
        priority: 'critical',
        description: 'Updated through PATCH',
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toMatchObject({
      id: ticketId,
      title: 'API updated ticket',
      priority: 'critical',
      description: 'Updated through PATCH',
    });

    const changeStatusResponse = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'in_progress' });

    expect(changeStatusResponse.status).toBe(200);
    expect(changeStatusResponse.body.data).toMatchObject({
      id: ticketId,
      status: 'in_progress',
    });

    const deleteResponse = await request(app)
      .delete(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body).toMatchObject({
      success: true,
      data: null,
      message: 'Ticket deleted successfully',
    });

    const afterDeleteResponse = await request(app)
      .get(`/api/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(afterDeleteResponse.status).toBe(404);
    expect(afterDeleteResponse.body).toMatchObject({
      success: false,
      error: 'TICKET_NOT_FOUND',
    });
  });
});