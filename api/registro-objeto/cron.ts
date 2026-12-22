import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import {
  getBrasiliaScheduleParts,
  runRegistroObjetoCheck,
} from '../../src/server/registroObjetoService';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) {
    return res.status(503).json({ error: 'CRON_SECRET não configurado no servidor.' });
  }

  const authHeader = String(req.headers.authorization || '');
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const a = Buffer.from(provided);
  const b = Buffer.from(expectedSecret);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }

  try {
    const { dateKey } = getBrasiliaScheduleParts(new Date());
    const snapshot = await runRegistroObjetoCheck({ sendEmail: true, weeklyRunKey: dateKey });
    return res.status(200).json({
      ok: true,
      monitoredCount: snapshot.records.length,
      changesCount: snapshot.lastChanges.length,
      email: snapshot.lastEmailResult,
      lastCheckAt: snapshot.lastCheckAt,
    });
  } catch (err) {
    console.error('Erro no cron Vercel de Registro de Objeto:', err);
    return res.status(500).json({ error: 'Erro ao executar rotina semanal.' });
  }
}
