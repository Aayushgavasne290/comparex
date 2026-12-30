import { useState } from 'react';
import { Link } from 'react-router-dom';
import { updateMyProfile } from '../api/profile';
import { IdentityBuilder } from '../components/auth/IdentityBuilder';
import { Navbar } from '../components/Navbar';
import { Alert } from '../components/ui/Alert';
import { Card } from '../components/ui/Card';
import { CompareXAvatar } from '../components/ui/CompareXAvatar';
import { useAuth } from '../context/AuthContext';
import { UpdateProfileInput } from '../types/auth';
import {
  getPersonaOption,
  getUserDisplayName,
  resolveAvatarConfig,
} from '../utils/identity';

export function ProfilePage() {
  const { user, updateCurrentUser } = useAuth();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const personaOption = getPersonaOption(user.persona);
  const avatarConfig = resolveAvatarConfig(user);
  const displayName = getUserDisplayName(user);

  const handleSave = async (payload: UpdateProfileInput) => {
    setSavedNotice(null);
    const result = await updateMyProfile(payload);
    updateCurrentUser(result.user);
    setSavedNotice(result.message);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-7 sm:px-6 lg:py-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#155eef]">
              Profile &amp; Identity
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Edit your CompareX identity
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Update your financial persona, custom SVG character, or display name anytime.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Back to Dashboard
          </Link>
        </div>

        {savedNotice && <Alert variant="success">{savedNotice}</Alert>}

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.6fr]">
          <Card className="h-fit space-y-4 p-6">
            <div className="flex items-center gap-4">
              <CompareXAvatar
                config={avatarConfig}
                size="xl"
                shape="rounded"
                label={`${displayName} avatar`}
                className="ring-2 ring-slate-200/80 shadow-sm"
              />
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
                {personaOption && (
                  <span
                    className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${personaOption.badgeClass}`}
                  >
                    {personaOption.label}
                  </span>
                )}
              </div>
            </div>

            <dl className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Account name</dt>
                <dd className="font-semibold text-slate-800 dark:text-slate-200">
                  {user.name}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Mobile number</dt>
                <dd className="font-semibold text-slate-800 dark:text-slate-200">
                  {user.phoneNumber ?? 'Not added'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Verification</dt>
                <dd className="font-semibold text-emerald-700">
                  {user.emailVerified && user.phoneVerified
                    ? 'Email & Phone Verified'
                    : user.emailVerified
                      ? 'Email Verified'
                      : user.phoneVerified
                        ? 'Phone Verified'
                        : 'Pending'}
                </dd>
              </div>
            </dl>

            <Link
              to="/verify-account"
              className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Manage Contact Verification
            </Link>
          </Card>

          <Card className="p-6">
            <IdentityBuilder
              mode="edit"
              fullName={user.name}
              initialPersona={user.persona}
              initialAvatar={avatarConfig}
              initialDisplayName={user.displayName ?? displayName}
              onSave={handleSave}
            />
          </Card>
        </div>
      </main>
    </div>
  );
}
