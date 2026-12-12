import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ReindexButton from '@/components/admin/ReindexButton';
import { fetchAiStatus } from '@/lib/data';

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className='flex justify-between border-b py-2 text-sm last:border-0'>
      <span className='text-muted-foreground'>{label}</span>
      <span className='font-medium'>{value}</span>
    </div>
  );
}

const Health = ({ ok, error, latencyMs }: { ok?: boolean; error?: string; latencyMs?: number }) =>
  ok ? <span className='text-emerald-600'>● online · {latencyMs} ms</span> : <span className='text-red-600' title={error}>● offline</span>;

export default async function AiSettingsPage() {
  const s = await fetchAiStatus();
  return (
    <section className='grid gap-6'>
      <h1 className='text-2xl font-semibold'>AI settings</h1>
      <p className='text-sm text-muted-foreground max-w-2xl'>
        Providers are configured in <code className='rounded bg-muted px-1'>apps/api/.env</code>: <code>AI_PROVIDER</code> /{' '}
        <code>AI_EMBED_PROVIDER</code> = <code>ollama</code> (local) or <code>openrouter</code> (cloud). Chat and embeddings can use different
        providers.
      </p>
      <div className='grid gap-6 md:grid-cols-2'>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Chat model</CardTitle>
            <CardDescription>Shopping assistant · review summaries</CardDescription>
          </CardHeader>
          <CardContent>
            <Row label='Provider' value={s.chat.provider} />
            <Row label='Model' value={s.chat.model ?? '—'} />
            <Row label='Status' value={s.chat.provider === 'none' ? 'disabled' : <Health {...s.chat} />} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Embeddings</CardTitle>
            <CardDescription>Semantic search · similar products (pgvector)</CardDescription>
          </CardHeader>
          <CardContent>
            <Row label='Provider' value={s.embeddings.provider} />
            <Row label='Model' value={s.embeddings.model ?? '—'} />
            <Row label='Status' value={s.embeddings.provider === 'none' ? 'disabled' : <Health {...s.embeddings} />} />
            <Row label='Indexed products' value={`${s.embeddings.indexed ?? 0} / ${s.embeddings.total ?? 0}`} />
            <div className='mt-4'>
              <ReindexButton />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
