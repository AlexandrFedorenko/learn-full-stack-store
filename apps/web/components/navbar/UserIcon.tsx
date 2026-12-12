import { UserIcon as UserGlyph } from '@/components/icons';
import { getCurrentUser } from '@/lib/session';

async function UserAvatar() {
  const user = await getCurrentUser();
  if (user?.avatarUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt={user.name} className='w-7 h-7 rounded-full object-cover' />;
  return <UserGlyph weight='bold' className='w-7 h-7 p-1.5 bg-primary rounded-full text-primary-foreground' />;
}
export default UserAvatar;
