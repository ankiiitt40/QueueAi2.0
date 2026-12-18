import TwitterAccount from '../models/TwitterAccount.js';
import { runAgentTask } from '../services/agentService.js';
import { AppError } from '../utils/AppError.js';

/**
 * Executes a specialized agent task (Calendar, Adaptation, etc.)
 */
export const executeAgentTask = async (req, res, next) => {
  try {
    const { accountId, mode, taskData = {} } = req.body;

    if (!accountId || !mode) {
      return next(new AppError('AccountId and Mode are required for agent execution', 400));
    }

    const account = await TwitterAccount.findOne({ _id: accountId, user: req.user._id });
    if (!account) return next(new AppError('Account not found', 404));

    console.log(`[Agent Controller] Executing ${mode} for @${account.username}`);

    const result = await runAgentTask(mode, account, taskData);

    res.status(200).json({
      success: true,
      mode,
      result
    });
  } catch (error) {
    next(error);
  }
};
