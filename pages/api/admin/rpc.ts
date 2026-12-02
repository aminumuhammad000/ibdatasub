import type { NextApiRequest, NextApiResponse } from 'next';
import { handleCors } from '../../../lib/server/cors';
import { getAuthenticatedUser } from '../../../lib/server/authMiddleware';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';
import { createAdminService } from '../../../lib/adminService';

const service = createAdminService(supabaseAdmin);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (handleCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const user = await getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }

  const { action, args } = req.body || {};
  if (!action || typeof action !== 'string' || !(action in service)) {
    return res.status(400).json({ success: false, message: `Unknown admin action: ${String(action)}` });
  }

  try {
    const fn = (service as Record<string, (...a: any[]) => Promise<any>>)[action];
    const result = await fn.apply(service, Array.isArray(args) ? args : []);
    return res.status(200).json({ success: true, result });
  } catch (err: any) {
    console.error(`[admin/rpc] ${action} failed:`, err?.message || err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Admin operation failed',
    });
  }
}
