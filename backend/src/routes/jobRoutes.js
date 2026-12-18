import { Router } from 'express';
import { generateTweet, generateThread, scheduleJob, getJobs, getAISuggestions, generateDraft, updateJob, publishJob, deleteJob } from '../controllers/jobController.js';
import { verifyToken, roleCheck } from '../middleware/authMiddleware.js';
import { validate, jobSchemas } from '../middleware/validationMiddleware.js';

const router = Router();

// Apply auth middleware to all job routes
router.use(verifyToken);

router.post('/generate-tweet', validate(jobSchemas.generate), generateTweet);
router.post('/generate-thread', validate(jobSchemas.generate), generateThread);
router.post('/suggest', getAISuggestions);
router.post('/generate-draft', generateDraft);
router.post('/schedule', validate(jobSchemas.schedule), scheduleJob);
router.put('/:id', updateJob);
router.post('/:id/publish', publishJob);
router.delete('/:id', deleteJob);

// Jobs monitoring
router.get('/', getJobs);

export default router;
