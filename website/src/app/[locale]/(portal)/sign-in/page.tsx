import type { Metadata } from 'next';
import { Suspense } from 'react';
import { localeOf, type LocaleParams } from '@/app/document';
import { SignIn } from '@/components/portal/sign-in';

export const generateMetadata = async ({ params }: LocaleParams): Promise<Metadata> => ({ title: (await localeOf(params)) === 'ar' ? 'الدخول' : 'Sign in' });
export default function SignInPage() { return <Suspense><SignIn /></Suspense>; }
