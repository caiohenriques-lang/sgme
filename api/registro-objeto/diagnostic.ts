import type { VercelRequest, VercelResponse } from '@vercel/node';
import { diagnoseInmetroConnectivity } from '../../src/server/registroObjetoService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  res.setHeader('Cache-Control', 'no-store');

  try {
    const result = await diagnoseInmetroConnectivity();
    return res.status(200).json({
      reachable: result.reachable,
      httpStatus: result.httpStatus,
      elapsedMs: result.elapsedMs,
      errorCode: result.errorCode,
    });
  } catch {
    return res.status(200).json({
      reachable: false,
      httpStatus: null,
      elapsedMs: 0,
      errorCode: 'DIAGNOSTIC_FAILED',
    });
  }
}
