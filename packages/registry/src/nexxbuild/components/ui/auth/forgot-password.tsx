'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { LockKeyhole, Mail, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type ForgotPasswordProps = AuthBrand & { onSubmit?: (email: string) => void; loading?: boolean; error?: string; emailError?: string; signInHref?: string };

/** Ask for a reset link. Once sent, the answer is the same for every address, so it cannot be used to find accounts. */
export function ForgotPassword({ onSubmit, loading, error, emailError, signInHref = '/auth/login', ...brand }: ForgotPasswordProps) {
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <AuthLayout {...brand} icon={MailCheck} title="Check your email"
        subtitle="If an account exists for that address, a link to reset your password is on its way. It expires in 60 minutes."
        footer={<TextLink to={signInHref}>Back to sign in</TextLink>}>
        <p className="auth-rise rounded-xl bg-kauth-muted px-4 py-3 text-sm text-kauth-muted-foreground" style={rise(1)}>
          Nothing arrived? Check your spam folder, then try again in a minute.
        </p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout {...brand} icon={LockKeyhole} title="Forgot your password?" subtitle="Enter your email and we will send you a link to reset it."
      footer={<>Remember it? <TextLink to={signInHref}>Sign in</TextLink></>}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSubmit?.(String(new FormData(e.currentTarget).get('email') ?? '').trim()); setSent(true); }}>
        <Field className="auth-rise" style={rise(1)} name="email" type="email" label="Email address" icon={Mail} autoComplete="email" inputMode="email" required placeholder="you@company.com" error={emailError} />
        <div className="auth-rise space-y-3" style={rise(2)}>
          <FormError>{error}</FormError>
          <PrimaryButton type="submit" loading={loading} loadingLabel="Sending">Send reset link</PrimaryButton>
        </div>
      </form>
    </AuthLayout>
  );
}
