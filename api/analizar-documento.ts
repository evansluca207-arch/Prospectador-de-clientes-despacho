import {
  sendVercelPost,
  type VercelApiRequest,
  type VercelApiResponse,
} from './_lib/geminiServer.js';
import { handleAnalizarDocumento } from './_lib/analizarDocumentoServer.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4.5mb',
    },
  },
};

export default async function handler(
  req: VercelApiRequest,
  res: VercelApiResponse
): Promise<void> {
  await sendVercelPost(req, res, handleAnalizarDocumento);
}
