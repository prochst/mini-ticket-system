import express from 'express';
import cors from 'cors';
import './database/connection'; // Initialize Objection.js
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { config } from './config';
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

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});

export default app;
