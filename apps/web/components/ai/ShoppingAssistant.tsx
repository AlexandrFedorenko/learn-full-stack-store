'use client';
import { PaperPlaneRightIcon, SparkleIcon, XIcon } from '@/components/icons';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ProductDto } from '@store/shared';
import { Button } from '../ui/button';
import { formatCurrency } from '@/utils/format';
import { cn } from '@/lib/utils';

type Msg = { role: 'user' | 'assistant'; content: string; products?: ProductDto[] };

const SUGGESTIONS = ['A cozy sofa for a small apartment', 'Lighting for reading in bed', 'Chair for working from home under $300'];

/** Renders [text](/products/id) links from the model; everything else stays plain text */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/products\/[0-9a-f-]{36}\))/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[([^\]]+)\]\((\/products\/[0-9a-f-]{36})\)$/);
        if (m)
          return (
            <Link key={i} href={m[2]} className='font-medium text-primary underline underline-offset-2'>
              {m[1]}
            </Link>
          );
        return <span key={i}>{p.replace(/\*\*(.+?)\*\*/g, '$1')}</span>;
      })}
    </>
  );
}

/**
 * RAG shopping assistant. The API embeds the question, retrieves matching
 * products from pgvector and streams the LLM answer back as Server-Sent Events.
 */
export default function ShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const history: Msg[] = [...messages, { role: 'user', content }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    const abort = new AbortController();
    abortRef.current = abort;

    const patchLast = (fn: (m: Msg) => Msg) => setMessages((ms) => [...ms.slice(0, -1), fn(ms[ms.length - 1])]);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
        signal: abort.signal,
      });
      if (res.status === 429) throw new Error('Too many questions – please wait a minute.');
      if (!res.ok || !res.body) throw new Error('The assistant is unavailable right now.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const ev of events) {
          if (!ev.startsWith('data:')) continue;
          const data = JSON.parse(ev.slice(5));
          if (data.type === 'products') patchLast((m) => ({ ...m, products: data.products }));
          if (data.type === 'delta') patchLast((m) => ({ ...m, content: m.content + data.text }));
          if (data.type === 'error') throw new Error(data.message);
        }
      }
    } catch (e) {
      if (!abort.signal.aborted) patchLast((m) => ({ ...m, content: (e as Error).message, products: undefined }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close assistant' : 'Open shopping assistant'}
        className='fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition hover:scale-105'
      >
        {open ? <XIcon className='h-6 w-6' /> : <SparkleIcon className='h-6 w-6' />}
      </button>

      {open && (
        <div className='fixed bottom-24 right-4 z-50 flex h-[min(600px,calc(100vh-8rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl animate-in slide-in-from-bottom-4 fade-in'>
          <div className='border-b bg-gradient-to-r from-primary/10 to-transparent px-4 py-3'>
            <p className='flex items-center gap-2 font-semibold'>
              <SparkleIcon className='text-primary' /> Shopping assistant
            </p>
            <p className='text-xs text-muted-foreground'>Ask anything – I only recommend what&apos;s in stock here</p>
          </div>

          <div className='flex-1 space-y-4 overflow-y-auto p-4'>
            {messages.length === 0 && (
              <div className='space-y-2'>
                <p className='text-sm text-muted-foreground'>Try one of these:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className='block w-full rounded-lg border px-3 py-2 text-left text-sm transition hover:border-primary hover:bg-primary/5'>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-6 whitespace-pre-wrap', m.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-muted rounded-bl-sm')}>
                  {m.content ? <RichText text={m.content} /> : <span className='inline-flex gap-1 py-1'>{[0, 1, 2].map((d) => <span key={d} className='h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground' style={{ animationDelay: `${d * 120}ms` }} />)}</span>}
                  {m.products && m.products.length > 0 && m.content && (
                    <div className='mt-3 grid grid-cols-2 gap-2 whitespace-normal'>
                      {m.products.slice(0, 4).map((p) => (
                        <Link key={p.id} href={`/products/${p.id}`} className='overflow-hidden rounded-lg border bg-background transition hover:border-primary'>
                          <div className='relative h-16'>
                            <Image src={p.image} alt={p.name} fill sizes='160px' className='object-cover' />
                          </div>
                          <p className='truncate px-2 pt-1 text-xs capitalize'>{p.name}</p>
                          <p className='px-2 pb-1 text-xs text-muted-foreground'>{formatCurrency(p.price)}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form
            className='flex gap-2 border-t p-3'
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='What are you looking for?'
              maxLength={2000}
              className='flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-primary/40'
            />
            <Button type='submit' size='icon' className='rounded-full' disabled={busy || !input.trim()} aria-label='Send'>
              <PaperPlaneRightIcon />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
