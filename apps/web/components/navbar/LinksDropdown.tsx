import { ListIcon } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { Button } from '../ui/button';
import { links } from '@/utils/links';
import UserIcon from './UserIcon';
import SignOutLink from './SingOutLink';
import { getCurrentUser } from '@/lib/session';

async function LinksDropdown() {
  const user = await getCurrentUser();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' className='flex gap-2 rounded-full pl-3 pr-1.5 h-10' aria-label='User menu'>
          <ListIcon className='w-4 h-4' />
          <UserIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-52' align='start' sideOffset={10}>
        {!user ? (
          <>
            <DropdownMenuItem asChild>
              <Link href='/login'>Login</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href='/register'>Register</Link>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuLabel className='font-normal'>
              <p className='text-sm font-medium'>{user.name}</p>
              <p className='text-xs text-muted-foreground truncate'>{user.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {user.role === 'ADMIN' && (
              <DropdownMenuItem asChild>
                <Link href='/admin' className='w-full font-medium text-primary'>
                  Admin dashboard
                </Link>
              </DropdownMenuItem>
            )}
            {links.map((link) => (
              <DropdownMenuItem key={link.href} asChild>
                <Link href={link.href} className='capitalize w-full'>
                  {link.label}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <SignOutLink />
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export default LinksDropdown;
