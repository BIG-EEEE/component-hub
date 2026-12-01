'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type CheckEmailProps = AuthBrand & { email?: string; signInHref?: string };

/** Shown after sign-up. The same message appears whether or not the address is new, so it cannot be probed. */
export function CheckEmail({ email = 'you@company.com', signInHref = '/auth/login', ...brand }: CheckEmailProps) {
  return (
    <AuthLayout {...brand} icon={MailCheck} title="Check your email"
      subtitle={<>If <span className="font-medium text-kauth-foreground">{email}</span> can be used, we have sent a link to verify it. It expires in 60 minutes.</>}
      footer={<>Already verified? <TextLink to={signInHref}>Sign in</TextLink></>}>
      <p className="auth-rise rounded-xl bg-kauth-muted px-4 py-3 text-sm text-kauth-muted-foreground" style={rise(1)}>
        Nothing arrived? Check your spam folder, or try registering again in a few minutes.
      </p>
    </AuthLayout>
  );
}
