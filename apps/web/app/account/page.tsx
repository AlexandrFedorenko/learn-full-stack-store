import { DesktopIcon, DeviceMobileIcon } from '@/components/icons';
import { getCurrentUser } from '@/lib/session';
import { fetchSessions } from '@/lib/data';
import { revokeSessionAction, updateProfileAction } from '@/utils/actions';
import SectionTitle from '@/components/global/SectionTitle';
import FormContainer from '@/components/form/FormContainer';
import FormInput from '@/components/form/FormInput';
import ImageInput from '@/components/form/ImageInput';
import { SubmitButton } from '@/components/form/Buttons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

function deviceLabel(ua: string | null) {
  if (!ua) return 'Unknown device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
  return `${browser}${os ? ` on ${os}` : ''}`;
}

export default async function AccountPage() {
  const [user, sessions] = await Promise.all([getCurrentUser(), fetchSessions()]);
  if (!user) return null;

  return (
    <section className='grid gap-8'>
      <SectionTitle text='account' />
      <div className='grid gap-8 lg:grid-cols-2'>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='mb-6 flex items-center gap-4'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={user.avatarUrl ?? ''} alt={user.name} className='h-16 w-16 rounded-full object-cover border' />
              <span className='rounded-full bg-muted px-3 py-1 text-xs font-medium'>{user.role}</span>
            </div>
            <FormContainer action={updateProfileAction}>
              <FormInput name='name' type='text' label='name' defaultValue={user.name} />
              <ImageInput required={false} label='avatar' />
              <SubmitButton text='save' size='default' className='mt-4' />
            </FormContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
            <CardDescription>Every login has its own rotating refresh token. Revoke any device you don&apos;t recognise.</CardDescription>
          </CardHeader>
          <CardContent className='grid gap-3'>
            {sessions.map((s) => (
              <div key={s.id} className='flex items-center justify-between rounded-md border p-3'>
                <div className='flex items-center gap-3'>
                  {/Mobile|iPhone|Android/.test(s.userAgent ?? '') ? <DeviceMobileIcon className='h-5 w-5' /> : <DesktopIcon className='h-5 w-5' />}
                  <div>
                    <p className='text-sm font-medium'>
                      {deviceLabel(s.userAgent)}
                      {s.current && <span className='ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'>this device</span>}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {s.ip ?? 'unknown ip'} · signed in {new Date(s.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                {!s.current && (
                  <form action={revokeSessionAction.bind(null, s.id)}>
                    <Button variant='outline' size='sm' type='submit'>
                      Revoke
                    </Button>
                  </form>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
