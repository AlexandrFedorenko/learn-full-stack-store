'use client';
import { CircleNotchIcon } from '@/components/icons';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '../ui/button';
import { useToast } from '../ui/use-toast';
import { checkoutAction } from '@/utils/actions';

export default function CheckoutButton() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  return (
    <Button
      className='w-full mt-6 rounded-full h-12 text-base'
      size='lg'
      disabled={pending}
      onClick={() =>
        start(async () => {
          const { session, error } = await checkoutAction();
          if (!session) {
            toast({ variant: 'destructive', description: error });
            router.refresh();
            return;
          }
          // Stripe's client secret is short-lived and only needed by this tab
          if (session.clientSecret) sessionStorage.setItem(`checkout:${session.orderId}`, session.clientSecret);
          router.push(`/checkout/${session.orderId}`);
        })
      }
    >
      {pending ? (
        <>
          <CircleNotchIcon className='mr-2 h-4 w-4 animate-spin' /> Reserving items…
        </>
      ) : (
        'Place Order'
      )}
    </Button>
  );
}
