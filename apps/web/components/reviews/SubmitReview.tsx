'use client';
import { useState } from 'react';
import { SubmitButton } from '@/components/form/Buttons';
import FormContainer from '@/components/form/FormContainer';
import { Card } from '@/components/ui/card';
import RatingInput from '@/components/reviews/RatingInput';
import TextAreaInput from '@/components/form/TextAreaInput';
import { Button } from '@/components/ui/button';
import { createReviewAction } from '@/utils/actions';

function SubmitReview({ productId }: { productId: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <Button size='lg' className='capitalize' onClick={() => setVisible((v) => !v)}>
        leave review
      </Button>
      {visible && (
        <Card className='p-8 mt-8'>
          <FormContainer action={createReviewAction}>
            <input type='hidden' name='productId' value={productId} />
            <RatingInput name='rating' />
            <TextAreaInput name='comment' labelText='feedback' defaultValue='' />
            <SubmitButton className='mt-4' />
          </FormContainer>
        </Card>
      )}
    </div>
  );
}
export default SubmitReview;
