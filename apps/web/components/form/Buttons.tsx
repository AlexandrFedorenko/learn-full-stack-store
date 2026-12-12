'use client';
import { CircleNotchIcon, HeartIcon, PencilSimpleIcon, TrashIcon } from '@/components/icons';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';

type btnSize = 'default' | 'lg' | 'sm';

type SubmitButtonProps = {
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  className?: string;
  text?: string;
  size?: btnSize;
};

export function SubmitButton({
  className = '',
  text = 'submit',
  size = 'lg',
  variant = 'default',
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type='submit'
      disabled={pending}
      variant={variant}
      className={cn('capitalize', className)}
      size={size}
    >
      {pending ? (
        <>
          <CircleNotchIcon className='mr-2 h-4 w-4 animate-spin' />
          Please wait...
        </>
      ) : (
        text
      )}
    </Button>
  );
}

type actionType = 'edit' | 'delete';

export const IconButton = ({ actionType }: { actionType: actionType }) => {
  const { pending } = useFormStatus();

  const renderIcon = () => {
    switch (actionType) {
      case 'edit':
        return <PencilSimpleIcon />;
      case 'delete':
        return <TrashIcon />;
      default:
        const never: never = actionType;
        throw new Error(`Invalid action type: ${never}`);
    }
  };

  return (
    <Button
      type='submit'
      size='icon'
      variant='link'
      className='p-2 cursor-pointer'
    >
      {pending ? <CircleNotchIcon className=' animate-spin' /> : renderIcon()}
    </Button>
  );
};

export const CardSignInButton = () => (
  <Button size='icon' variant='outline' className='p-2 cursor-pointer' asChild aria-label='Login to add to favorites'>
    <Link href='/login'>
      <HeartIcon />
    </Link>
  </Button>
);

export const CardSubmitButton = ({ isFavorite }: { isFavorite: boolean }) => {
  const { pending } = useFormStatus();
  return (
    <Button type='submit' size='icon' variant='outline' className='p-2 cursor-pointer' aria-label='Toggle favorite'>
      {pending ? <CircleNotchIcon className='animate-spin' /> : isFavorite ? <HeartIcon weight='fill' className='text-red-500' /> : <HeartIcon />}
    </Button>
  );
};

export const ProductSignInButton = ({ next }: { next?: string }) => (
  <Button asChild size='default' className='mt-8'>
    <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}>Please Sign In</Link>
  </Button>
);
