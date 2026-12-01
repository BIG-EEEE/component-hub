'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type TwoStepProps = AuthBrand & { onSubmit?: (value: { code?: string; recoveryCode?: string }) => void; onBack?: () => void; loading?: boolean; error?: string; codeError?: string };

/** The second step of sign-in: a 6-digit authenticator code, or a recovery code. */
export function TwoStepVerification({ onSubmit, onBack, loading, error, codeError, ...brand }: TwoStepProps) {
  const [useRecovery, setUseRecovery] = useState(false);
  return (
    <AuthLayout {...brand} icon={ShieldCheck} title="Two-step verification"
      subtitle={useRecovery ? 'Enter one of your recovery codes.' : 'Enter the 6-digit code from your authenticator app.'}
      footer={<button type="button" onClick={onBack} className="font-medium text-kauth-foreground underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline">Back to sign in</button>}>
      <form noValidate className="space-y-4" key={useRecovery ? 'recovery' : 'code'} onSubmit={(e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get('code') ?? '').trim();
        onSubmit?.(useRecovery ? { recoveryCode: value } : { code: value });
      }}>
        <Field className="auth-rise" style={rise(1)} name="code" label={useRecovery ? 'Recovery code' : 'Verification code'} icon={useRecovery ? KeyRound : ShieldCheck}
          inputMode={useRecovery ? 'text' : 'numeric'} autoComplete="one-time-code" required placeholder={useRecovery ? 'xxxxx-xxxxx' : '123 456'} error={codeError} />
        <div className="auth-rise space-y-3" style={rise(2)}>
          <FormError>{error}</FormError>
          <PrimaryButton type="submit" loading={loading} loadingLabel="Verifying">Verify and sign in</PrimaryButton>
        </div>
        <button type="button" onClick={() => setUseRecovery((v) => !v)} className="auth-rise block w-full text-center text-sm text-kauth-muted-foreground underline-offset-4 [@media(hover:hover)_and_(pointer:fine)]:hover:underline" style={rise(3)}>
          {useRecovery ? 'Use my authenticator app instead' : 'Use a recovery code instead'}
        </button>
      </form>
    </AuthLayout>
  );
}
