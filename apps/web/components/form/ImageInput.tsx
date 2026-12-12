import { Label } from '../ui/label';
import { Input } from '../ui/input';

function ImageInput({ required = true, label = 'Image' }: { required?: boolean; label?: string }) {
  return (
    <div className='mb-2'>
      <Label htmlFor='image' className='capitalize'>
        {label}
      </Label>
      <Input id='image' name='image' type='file' required={required} accept='image/*' />
    </div>
  );
}
export default ImageInput;
