'use client';
import FormContainer from '../form/FormContainer';
import { SubmitButton } from '../form/Buttons';
import { reindexAiAction } from '@/utils/actions';

export default function ReindexButton() {
  return (
    <FormContainer action={reindexAiAction}>
      <SubmitButton text='Re-index catalog' size='default' />
    </FormContainer>
  );
}
