import express from 'express';
import { submit } from '../../controllers/v2/assignments-controller.js';

const router = express.Router();

// POST /assignments/:id/submit
router.post('/:id/submit', submit);

export default router;
