'use client';

import { useActionState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import type { actionFunction } from '@/utils/types';

const initialState: { message: string; ok?: boolean } = { message: '' };

function FormContainer({ action, children, className }: { action: actionFunction; children: React.ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, initialState);
  const { toast } = useToast();
  useEffect(() => {
    if (state.message) toast({ description: state.message, variant: state.ok === false ? 'destructive' : 'default' });
  }, [state, toast]);
  return (
    <form action={formAction} className={className}>
      {children}
    </form>
  );
}
export default FormContainer;
