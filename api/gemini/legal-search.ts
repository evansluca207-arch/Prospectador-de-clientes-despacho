import {
  handleLegalSearch,
  sendVercelPost,
  type VercelApiRequest,
  type VercelApiResponse,
} from '../_lib/geminiServer.js';

export default async function handler(
  req: VercelApiRequest,
  res: VercelApiResponse
): Promise<void> {
  await sendVercelPost(req, res, handleLegalSearch);
}
