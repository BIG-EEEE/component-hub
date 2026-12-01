'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { Lock, Mail, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type SignInValues = { email: string; password: string; remember: boolean };
export type SignInProps = AuthBrand & { onSubmit?: (values: SignInValues) => void; loading?: boolean; error?: string; emailError?: string; passwordError?: string; signUpHref?: string; forgotHref?: string; social?: ReactNode };

/** Sign in with an e-mail address and password. */
export function SignIn({ onSubmit, loading, error, emailError, passwordError, signUpHref = '/auth/register', forgotHref = '/auth/forgot-password', social, ...brand }: SignInProps) {
  return (
    <AuthLayout {...brand} icon={UserRound} title="Welcome back" subtitle={`Sign in to continue to ${(brand.brand ?? 'Keel AI')}.`}
      footer={<>Don&apos;t have an account? <TextLink to={signUpHref}>Create an account</TextLink></>}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); onSubmit?.({ email: String(f.get('email') ?? '').trim(), password: String(f.get('password') ?? ''), remember: f.get('remember') === 'on' }); }}>
        <Field className="auth-rise" style={rise(1)} name="email" type="email" label="Email address" icon={Mail} autoComplete="username" inputMode="email" required placeholder="you@company.com" error={emailError} />
        <PasswordField className="auth-rise" style={rise(2)} name="password" label="Password" icon={Lock} autoComplete="current-password" required placeholder="Your password" error={passwordError} />
        <div className="auth-rise flex items-center justify-between" style={rise(3)}>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" name="remember" className="size-4 rounded border-kauth-border accent-[#3b3b3b]" />
            Keep me signed in
          </label>
          <TextLink to={forgotHref}>Forgot password?</TextLink>
        </div>
        <div className="auth-rise space-y-3" style={rise(4)}>
          <FormError>{error}</FormError>
          <PrimaryButton type="submit" loading={loading} loadingLabel="Signing in">Sign in</PrimaryButton>
        </div>
      </form>
      {social && <div className="mt-6">{social}</div>}
    </AuthLayout>
  );
}
