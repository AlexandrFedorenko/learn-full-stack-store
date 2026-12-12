'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SubmitButton } from '@/components/form/Buttons';
import { loginAction, registerAction } from '@/utils/actions';

export default function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const [state, action] = useActionState(mode === 'login' ? loginAction : registerAction, { message: '' });
  const isLogin = mode === 'login';
  const nextQs = next ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <Card className='mx-auto max-w-md'>
      <CardHeader>
        <CardTitle className='text-2xl'>{isLogin ? 'Welcome back' : 'Create an account'}</CardTitle>
        <CardDescription>{isLogin ? 'Sign in to your account to continue' : 'It takes less than a minute'}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className='grid gap-4'>
          <input type='hidden' name='next' value={next ?? '/'} />
          {!isLogin && (
            <div className='grid gap-2'>
              <Label htmlFor='name'>Name</Label>
              <Input id='name' name='name' required minLength={2} autoComplete='name' />
            </div>
          )}
          <div className='grid gap-2'>
            <Label htmlFor='email'>Email</Label>
            <Input id='email' name='email' type='email' required autoComplete='email' />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='password'>Password</Label>
            <Input id='password' name='password' type='password' required autoComplete={isLogin ? 'current-password' : 'new-password'} />
            {!isLogin && <p className='text-xs text-muted-foreground'>At least 8 characters with a letter and a digit</p>}
          </div>
          {state.message && (
            <p role='alert' className='rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive'>
              {state.message}
            </p>
          )}
          <SubmitButton text={isLogin ? 'Sign in' : 'Create account'} size='default' className='w-full' />
        </form>
        <p className='mt-6 text-center text-sm text-muted-foreground'>
          {isLogin ? "Don't have an account? " : 'Already registered? '}
          <Link href={`/${isLogin ? 'register' : 'login'}${nextQs}`} className='text-primary underline-offset-4 hover:underline'>
            {isLogin ? 'Register' : 'Sign in'}
          </Link>
        </p>
        {isLogin && process.env.NODE_ENV !== 'production' && (
          <div className='mt-6 rounded-md border border-dashed p-3 text-xs text-muted-foreground'>
            <p className='font-medium mb-1'>Demo accounts</p>
            <p>admin@store.local · Admin12345</p>
            <p>demo@store.local · Demo12345</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
