'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { Lock, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type ResetPasswordProps = AuthBrand & { email?: string; onSubmit?: (password: string) => void; loading?: boolean; error?: string; passwordError?: string };

/** Set a new password from the emailed link. */
export function ResetPassword({ email = 'you@company.com', onSubmit, loading, error, passwordError, ...brand }: ResetPasswordProps) {
  const [mismatch, setMismatch] = useState(false);
  return (
    <AuthLayout {...brand} icon={LockKeyhole} title="Reset your password" subtitle={`Choose a new password for ${email}.`}>
      <form noValidate className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const password = String(f.get('password') ?? ''), confirmation = String(f.get('password_confirmation') ?? '');
        setMismatch(password !== confirmation);
        if (password !== confirmation) return;
        onSubmit?.(password);
      }}>
        <PasswordField className="auth-rise" style={rise(1)} name="password" label="New password" icon={Lock} autoComplete="new-password" required hint="At least 12 characters, with upper and lower case letters and a number." error={passwordError} />
        <PasswordField className="auth-rise" style={rise(2)} name="password_confirmation" label="Confirm password" icon={Lock} autoComplete="new-password" required error={mismatch ? 'The two passwords do not match.' : undefined} />
        <div className="auth-rise space-y-3" style={rise(3)}>
          <FormError>{error}</FormError>
          <PrimaryButton type="submit" loading={loading} loadingLabel="Updating">Reset password</PrimaryButton>
        </div>
      </form>
    </AuthLayout>
  );
}
