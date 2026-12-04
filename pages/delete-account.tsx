import React, { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';

export default function DeleteAccountPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!identifier.trim() || !password) {
      setError('Please enter your email or phone number and your password.');
      return;
    }

    if (!confirmed) {
      setError('Please confirm that you want to permanently delete your account and data.');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          reason: reason.trim(),
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };

      if (!resp.ok || !json?.success) {
        setError(json?.message || 'Unable to process deletion request.');
      } else {
        setSuccessMessage(
          json.message ||
            'Your account has been deactivated and your data deletion request has been processed.'
        );
        setIdentifier('');
        setPassword('');
        setReason('');
        setConfirmed(false);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Delete Account &amp; User Data | Murabusdata</title>
        <meta
          name="description"
          content="Request deletion of your Murabusdata account and associated personal data."
        />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-blue-800 transition-colors"
            >
              &larr; Back to Home
            </Link>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Delete Account &amp; User Data
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Use this page to request the deletion of your <strong>Murabusdata</strong> account and
            associated personal data.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 text-sm text-slate-700 space-y-2">
            <p className="font-semibold text-slate-900">What happens when you submit this request:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Your account is immediately deactivated and you will no longer be able to log in.</li>
              <li>
                Personal profile information (name, email, phone number, address, and credentials)
                is queued for permanent removal within 30 days.
              </li>
              <li>
                Financial transaction records required for regulatory, anti-fraud, or accounting
                compliance may be retained in anonymized form as required by law.
              </li>
            </ul>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email Address or Phone Number
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. user@example.com or 08012345678"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Account Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password to verify ownership"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Reason for deletion (optional)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Let us know why you are leaving..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span>
                I understand that this action will deactivate my account and delete my personal data.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm transition-colors"
            >
              {loading ? 'Processing Request...' : 'Delete My Account & Data'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
