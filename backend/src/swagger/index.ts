import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from './openapi';

export function setupSwagger(app: Express): void {
  app.get('/api/doc.json', (_req, res) => {
    res.json(openApiSpec);
  });

  app.use('/api/doc', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}
