import express from 'express';
import cors from 'cors';
import './database/connection';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { setupSwagger } from './swagger';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

setupSwagger(app);

app.use('/api', routes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;