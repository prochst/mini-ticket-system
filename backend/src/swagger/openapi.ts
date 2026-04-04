const ticketStatuses = ['open', 'in_progress', 'resolved', 'closed'];
const ticketPriorities = ['low', 'medium', 'high', 'critical'];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Mini Ticket System API',
    version: '1.0.0',
    description: 'REST API for authentication and ticket management with multi-tenant isolation.',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Auth', description: 'Authentication operations' },
    { name: 'Tickets', description: 'Operations for managing tickets' },
    { name: 'Users', description: 'Organization-scoped user directory operations' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      SuccessResponse: {
        type: 'object',
        required: ['success', 'data', 'message'],
        properties: {
          success: { type: 'boolean', enum: [true] },
          data: {},
          message: { type: 'string' },
        },
      },
      ErrorResponse: {
        type: 'object',
        required: ['success', 'error', 'message'],
        properties: {
          success: { type: 'boolean', enum: [false] },
          error: {
            type: 'string',
            enum: [
              'TICKET_NOT_FOUND',
              'INVALID_STATUS_TRANSITION',
              'VALIDATION_ERROR',
              'FORBIDDEN',
              'INVALID_ASSIGNEE',
              'UNAUTHORIZED',
            ],
          },
          message: { type: 'string' },
          details: { nullable: true },
        },
      },
      AuthUser: {
        type: 'object',
        required: ['id', 'email', 'name', 'organization_id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          organization_id: { type: 'string', format: 'uuid' },
        },
      },
      PaginationMeta: {
        type: 'object',
        required: ['page', 'pageSize', 'total', 'totalPages'],
        properties: {
          page: { type: 'integer', minimum: 1, example: 1 },
          pageSize: { type: 'integer', enum: [10, 25, 50], example: 10 },
          total: { type: 'integer', minimum: 0, example: 2 },
          totalPages: { type: 'integer', minimum: 1, example: 1 },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 1 },
        },
      },
      LoginData: {
        type: 'object',
        required: ['accessToken', 'refreshToken', 'user'],
        properties: {
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
          user: { $ref: '#/components/schemas/AuthUser' },
        },
      },
      LoginSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/LoginData' },
            },
          },
        ],
      },
      RefreshRequest: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string', minLength: 1 },
        },
      },
      RefreshData: {
        type: 'object',
        required: ['accessToken'],
        properties: {
          accessToken: { type: 'string' },
        },
      },
      RefreshSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/RefreshData' },
            },
          },
        ],
      },
      MeData: {
        type: 'object',
        required: ['user'],
        properties: {
          user: { $ref: '#/components/schemas/AuthUser' },
        },
      },
      MeSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/MeData' },
            },
          },
        ],
      },
      Ticket: {
        type: 'object',
        required: ['id', 'title', 'status', 'priority', 'organization_id', 'created_by_id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string', maxLength: 255 },
          description: { type: 'string', nullable: true },
          status: { type: 'string', enum: ticketStatuses },
          priority: { type: 'string', enum: ticketPriorities },
          organization_id: { type: 'string', format: 'uuid' },
          created_by_id: { type: 'string', format: 'uuid' },
          assigned_to_id: { type: 'string', format: 'uuid', nullable: true },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
          creator: { $ref: '#/components/schemas/AuthUser' },
          assignee: {
            allOf: [{ $ref: '#/components/schemas/AuthUser' }],
            nullable: true,
          },
        },
      },
      PaginatedTickets: {
        type: 'object',
        required: ['items', 'meta'],
        properties: {
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/Ticket' },
          },
          meta: { $ref: '#/components/schemas/PaginationMeta' },
        },
      },
      CreateTicketRequest: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          description: { type: 'string', nullable: true },
          priority: { type: 'string', enum: ticketPriorities },
          assignedToId: { type: 'string', format: 'uuid', nullable: true },
        },
      },
      UpdateTicketRequest: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          description: { type: 'string', nullable: true },
          priority: { type: 'string', enum: ticketPriorities },
          assignedToId: { type: 'string', format: 'uuid', nullable: true },
        },
      },
      ChangeTicketStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ticketStatuses },
        },
      },
      TicketListSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/PaginatedTickets' },
            },
          },
        ],
      },
      UserListSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: {
                type: 'array',
                items: { $ref: '#/components/schemas/AuthUser' },
              },
            },
          },
        ],
      },
      TicketSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/Ticket' },
            },
          },
        ],
      },
      DeleteTicketSuccessResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessResponse' },
          {
            type: 'object',
            properties: {
              data: { type: 'null' },
            },
          },
        ],
      },
    },
    responses: {
      ValidationError: {
        description: 'Validation failed',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              success: false,
              error: 'VALIDATION_ERROR',
              message: 'Validation failed',
            },
          },
        },
      },
      Unauthorized: {
        description: 'Missing or invalid credentials/token',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              success: false,
              error: 'UNAUTHORIZED',
              message: 'Authentication required',
            },
          },
        },
      },
      TicketNotFound: {
        description: 'Ticket not found in current tenant scope',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              success: false,
              error: 'TICKET_NOT_FOUND',
              message: 'Ticket not found',
            },
          },
        },
      },
      Forbidden: {
        description: 'User is not authorized for this operation',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              success: false,
              error: 'FORBIDDEN',
              message: 'Only the ticket creator can delete this ticket',
            },
          },
        },
      },
      TicketBadRequest: {
        description: 'Business rule violation or invalid request payload',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            examples: {
              invalidAssignee: {
                value: {
                  success: false,
                  error: 'INVALID_ASSIGNEE',
                  message: 'Assigned user must belong to the same organization',
                },
              },
              invalidTransition: {
                value: {
                  success: false,
                  error: 'INVALID_STATUS_TRANSITION',
                  message: "Cannot transition from 'open' to 'closed'",
                },
              },
            },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        description: 'Authenticates a user and returns access and refresh tokens.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
              example: {
                email: 'alice@acme.com',
                password: 'password123',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Refresh access token',
        description: 'Generates a new access token using a valid refresh token.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RefreshRequest' },
              example: {
                refreshToken: '<refresh_token_from_login>',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Token refreshed successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RefreshSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get user profile',
        description: 'Returns the authenticated user profile information.',
        responses: {
          200: {
            description: 'User profile fetched successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MeSuccessResponse' },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/tickets': {
      get: {
        tags: ['Tickets'],
        summary: 'List tickets',
        description: 'Returns tickets scoped to the authenticated user organization.',
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ticketStatuses },
            description: 'Filter tickets by workflow status.',
          },
          {
            name: 'priority',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ticketPriorities },
            description: 'Filter tickets by priority.',
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, default: 1 },
            description: 'Page number for paginated results.',
          },
          {
            name: 'pageSize',
            in: 'query',
            required: false,
            schema: { type: 'integer', enum: [10, 25, 50], default: 10 },
            description: 'Number of tickets returned per page.',
          },
        ],
        responses: {
          200: {
            description: 'Tickets fetched successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TicketListSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Tickets'],
        summary: 'Create a ticket',
        description: 'Creates a new ticket in the authenticated user organization.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateTicketRequest' },
            },
          },
        },
        responses: {
          201: {
            description: 'Ticket created successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TicketSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/TicketBadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List organization users',
        description: 'Returns users from the authenticated user organization for assignee selection and related UI flows.',
        parameters: [
          {
            name: 'includeSelf',
            in: 'query',
            required: false,
            schema: { type: 'boolean', default: true },
            description: 'Whether to include the authenticated user in the response.',
          },
        ],
        responses: {
          200: {
            description: 'Users fetched successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserListSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/tickets/{id}': {
      get: {
        tags: ['Tickets'],
        summary: 'Get ticket detail',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          200: {
            description: 'Ticket fetched successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TicketSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/TicketNotFound' },
        },
      },
      patch: {
        tags: ['Tickets'],
        summary: 'Update ticket fields',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateTicketRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Ticket updated successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TicketSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/TicketBadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/TicketNotFound' },
        },
      },
      delete: {
        tags: ['Tickets'],
        summary: 'Delete ticket',
        description: 'Only ticket creator is allowed to delete the ticket.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          200: {
            description: 'Ticket deleted successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DeleteTicketSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/TicketNotFound' },
        },
      },
    },
    '/api/tickets/{id}/status': {
      patch: {
        tags: ['Tickets'],
        summary: 'Change ticket status',
        description: 'Changes status using server-side state machine validation.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ChangeTicketStatusRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Ticket status updated successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/TicketSuccessResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/TicketBadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/TicketNotFound' },
        },
      },
    },
  },
};
