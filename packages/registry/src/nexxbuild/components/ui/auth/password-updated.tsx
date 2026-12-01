'use client';
// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Needs keel-auth.css and auth-kit.tsx.
import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { AuthLayout, Field, FormError, PasswordField, PrimaryButton, TextLink, rise, type AuthBrand } from './auth-kit';

export type PasswordUpdatedProps = AuthBrand & { signInHref?: string };

/** Shown after a password reset. */
export function PasswordUpdated({ signInHref = '/auth/login', ...brand }: PasswordUpdatedProps) {
  return (
    <AuthLayout {...brand} icon={CircleCheck} title="Password updated" subtitle="You have been signed out everywhere. Sign in with your new password.">
      <a href={signInHref} className="press auth-rise flex h-11 w-full items-center justify-center rounded-xl bg-kauth-primary-solid text-[15px] font-medium text-kauth-primary-foreground" style={rise(1)}>
        Go to sign in
      </a>
    </AuthLayout>
  );
}
