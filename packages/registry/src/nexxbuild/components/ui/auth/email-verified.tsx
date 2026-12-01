'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { MailCheck, MailX } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type EmailVerifiedProps = AuthBrand & { kind?: 'verified' | 'failed'; continueHref?: string; signInHref?: string };

/** Where the e-mail verification link lands: it worked, or it did not. */
export function EmailVerified({ kind = 'verified', continueHref = '/', signInHref = '/auth/login', ...brand }: EmailVerifiedProps) {
  const button = 'press auth-rise flex h-11 w-full items-center justify-center rounded-xl bg-kauth-primary-solid text-[15px] font-medium text-kauth-primary-foreground';
  if (kind === 'verified') {
    return (
      <AuthLayout {...brand} icon={MailCheck} title="Email verified" subtitle="Thank you. Your email address is confirmed.">
        <a href={continueHref} className={button} style={rise(1)}>Continue</a>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout {...brand} icon={MailX} title="This link did not work" subtitle="It may have expired or been changed. Sign in and we will send you a new one.">
      <a href={signInHref} className={button} style={rise(1)}>Sign in</a>
    </AuthLayout>
  );
}
