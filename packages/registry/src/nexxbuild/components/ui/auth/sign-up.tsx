'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { CircleAlert, Lock, Mail, UserPlus, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type SignUpValues = { name: string; email: string; password: string; terms: boolean };
export type SignUpProps = AuthBrand & { onSubmit?: (values: SignUpValues) => void; loading?: boolean; error?: string; nameError?: string; emailError?: string; passwordError?: string; termsError?: string; signInHref?: string; social?: ReactNode };

const PASSWORD_RULE = "At least 12 characters, with upper and lower case letters and a number.";

/** Create an account: name, e-mail, a confirmed password and the terms. */
export function SignUp({ onSubmit, loading, error, nameError, emailError, passwordError, termsError, signInHref = '/auth/login', social, ...brand }: SignUpProps) {
  const [mismatch, setMismatch] = useState(false);
  return (
    <AuthLayout {...brand} icon={UserPlus} title="Create your account" subtitle={`One account for every ${(brand.brand ?? 'Keel AI')} tool.`}
      footer={<>Already have an account? <TextLink to={signInHref}>Sign in</TextLink></>}>
      <form noValidate className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const password = String(f.get('password') ?? ''), confirmation = String(f.get('password_confirmation') ?? '');
        setMismatch(password !== confirmation);
        if (password !== confirmation) return;
        onSubmit?.({ name: String(f.get('name') ?? '').trim(), email: String(f.get('email') ?? '').trim(), password, terms: f.get('terms') === 'on' });
      }}>
        <Field className="auth-rise" style={rise(1)} name="name" label="Full name" icon={UserRound} autoComplete="name" required placeholder="Ama Mensah" error={nameError} />
        <Field className="auth-rise" style={rise(2)} name="email" type="email" label="Email address" icon={Mail} autoComplete="email" inputMode="email" required placeholder="you@company.com" error={emailError} />
        <PasswordField className="auth-rise" style={rise(3)} name="password" label="Password" icon={Lock} autoComplete="new-password" required hint={PASSWORD_RULE} error={passwordError} />
        <PasswordField className="auth-rise" style={rise(4)} name="password_confirmation" label="Confirm password" icon={Lock} autoComplete="new-password" required error={mismatch ? 'The two passwords do not match.' : undefined} />
        <div className="auth-rise" style={rise(5)}>
          <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-sm leading-snug">
            <input type="checkbox" name="terms" required aria-describedby={termsError ? 'terms-error' : undefined} className="mt-0.5 size-4 shrink-0 rounded border-kauth-border accent-[#3b3b3b]" />
            I agree to the Terms of Service and Privacy Policy.
          </label>
          {termsError && (
            <p id="terms-error" className="mt-1 flex items-start gap-1.5 text-xs text-kauth-destructive">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {termsError}
            </p>
          )}
        </div>
        <div className="auth-rise space-y-3" style={rise(6)}>
          <FormError>{error}</FormError>
          <PrimaryButton type="submit" loading={loading} loadingLabel="Creating account">Create account</PrimaryButton>
        </div>
      </form>
      {social && <div className="mt-6">{social}</div>}
    </AuthLayout>
  );
}
