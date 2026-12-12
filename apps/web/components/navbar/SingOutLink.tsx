import { logoutAction } from '@/utils/actions';

function SignOutLink() {
  return (
    <form action={logoutAction} className='w-full'>
      <button type='submit' className='w-full text-left'>
        Logout
      </button>
    </form>
  );
}
export default SignOutLink;
