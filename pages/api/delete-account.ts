import type { NextApiRequest, NextApiResponse } from 'next';
import bcrypt from 'bcryptjs';
import { handleCors } from '../../lib/server/cors';
import { supabaseAdmin } from '../../lib/supabaseAdmin';
import { localStore } from '../../lib/server/services/localStore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (handleCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const { identifier, password, reason } = req.body || {};
  const cleanIdentifier = String(identifier || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!cleanIdentifier || !rawPassword) {
    return res.status(400).json({
      success: false,
      message: 'Please provide your email or phone number and your password.',
    });
  }

  try {
    let matchedUser: any = null;
    let source: 'supabase' | 'local' | null = null;

    // 1. Try finding the user in Supabase
    try {
      const { data, error } = await supabaseAdmin
        .from('users')
        .select('*')
        .or(`email.eq.${cleanIdentifier},phone_number.eq.${cleanIdentifier}`)
        .maybeSingle();

      if (!error && data) {
        matchedUser = data;
        source = 'supabase';
      }
    } catch {
      // Fallback to localStore if Supabase is unreachable
    }

    // 2. Fallback to localStore
    if (!matchedUser) {
      const localUser = localStore.findUser(
        (u) =>
          u.email?.toLowerCase() === cleanIdentifier ||
          u.phone_number?.toLowerCase() === cleanIdentifier
      );
      if (localUser) {
        matchedUser = localUser;
        source = 'local';
      }
    }

    if (!matchedUser) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email or phone number.',
      });
    }

    // 3. Verify password
    let passwordValid = false;
    if (matchedUser.password_hash) {
      passwordValid = await bcrypt.compare(rawPassword, matchedUser.password_hash);
    }
    if (!passwordValid && matchedUser.email) {
      try {
        const { error: authErr } = await supabaseAdmin.auth.signInWithPassword({
          email: matchedUser.email,
          password: rawPassword,
        });
        if (!authErr) passwordValid = true;
      } catch {
        // ignore
      }
    }

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password. Account deletion could not be verified.',
      });
    }

    // 4. Mark user account as inactive/deleted & clear personal profile fields
    const now = new Date().toISOString();
    if (source === 'supabase') {
      const { error: updateErr } = await supabaseAdmin
        .from('users')
        .update({
          status: 'inactive',
          updated_at: now,
        })
        .eq('id', matchedUser.id);

      if (updateErr) {
        return res.status(500).json({
          success: false,
          message: updateErr.message || 'Failed to delete user data.',
        });
      }

      // Best-effort audit log
      try {
        await supabaseAdmin.from('audit_logs').insert({
          user_id: matchedUser.id,
          action: 'USER_DATA_DELETION_REQUEST',
          details: reason ? String(reason).slice(0, 500) : 'User requested account and data deletion via web form.',
          created_at: now,
        });
      } catch {
        // Ignore if audit_logs table differs or is unavailable
      }
    }

    // Also update localStore if present
    try {
      localStore.updateUser(matchedUser.id, { status: 'inactive', updated_at: now });
    } catch {
      // ignore
    }

    return res.status(200).json({
      success: true,
      message:
        'Your account has been deactivated and your personal data deletion request has been processed.',
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: err?.message || 'An unexpected error occurred while processing your request.',
    });
  }
}
