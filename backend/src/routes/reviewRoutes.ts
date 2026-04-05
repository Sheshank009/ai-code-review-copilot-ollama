import { Router } from 'express';
import { z } from 'zod';
import { startReview } from '../services/reviewService.js';
import { reviewStore } from '../services/store.js';

const router = Router();

const createReviewSchema = z.object({
  repoUrl: z.string().url(),
  branch: z.string().optional(),
  accessToken: z.string().optional()
});

router.post('/', async (req, res) => {
  try {
    const parsed = createReviewSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid request',
        details: parsed.error.flatten()
      });
    }

    const report = await startReview(parsed.data);
    return res.status(202).json(report);
  } catch (error) {
    console.error('POST /api/reviews failed:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown server error'
    });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const report = await reviewStore.get(req.params.id);

    if (!report) {
      return res.status(404).json({ error: 'Review not found' });
    }

    return res.json(report);
  } catch (error) {
    console.error('GET /api/reviews/:id failed:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown server error'
    });
  }
});

export default router;