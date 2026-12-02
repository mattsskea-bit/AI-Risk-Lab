import express from 'express';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes.js';

const app = express();

app.disable('x-powered-by');

app.use(helmet());

app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);

app.use((_req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: 'The requested resource was not found.',
        },
    });
});

export default app;
