import express from 'express';
import { createJob, getJob } from '../controllers/jobController.js';
const router = express.Router();

router.post('/', createJob);
router.get('/:jobId', getJob);

export default router;
