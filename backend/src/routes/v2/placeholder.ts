import express from 'express';
import { info } from '../../controllers/v2/placeholder-controller.js';

const router = express.Router();

// Simple health/info endpoint for v2 placeholder
router.get('/', info);

export default router;

// TODO: add real v2 endpoints (assignments, submissions, evaluations) per OpenAPI