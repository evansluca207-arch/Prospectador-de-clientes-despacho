import {
  sendVercelPost,
  type VercelApiRequest,
  type VercelApiResponse,
} from './_lib/geminiServer.js';
import { handleTriggerRadar } from './_lib/triggerRadarServer.js';

export default async function handler(
  req: VercelApiRequest,
  res: VercelApiResponse
): Promise<void> {
  await sendVercelPost(req, res, handleTriggerRadar);
}
