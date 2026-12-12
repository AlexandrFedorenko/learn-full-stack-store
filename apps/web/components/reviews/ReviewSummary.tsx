import { SparkleIcon, ThumbsDownIcon, ThumbsUpIcon } from '@/components/icons';
import { fetchReviewSummary } from '@/lib/data';

/** AI digest generated in a BullMQ worker whenever reviews change */
export default async function ReviewSummary({ productId }: { productId: string }) {
  const s = await fetchReviewSummary(productId);
  if (!s.summary) return null;
  return (
    <div className='mt-10 rounded-xl border bg-gradient-to-br from-primary/5 to-transparent p-6'>
      <p className='flex items-center gap-2 text-sm font-semibold text-primary'>
        <SparkleIcon /> AI summary of {s.reviewCount} reviews
      </p>
      <p className='mt-3 leading-7'>{s.summary}</p>
      <div className='mt-4 grid gap-4 sm:grid-cols-2'>
        {s.pros.length > 0 && (
          <ul className='space-y-1 text-sm'>
            {s.pros.map((p) => (
              <li key={p} className='flex items-start gap-2'>
                <ThumbsUpIcon className='mt-0.5 shrink-0 text-emerald-600' /> {p}
              </li>
            ))}
          </ul>
        )}
        {s.cons.length > 0 && (
          <ul className='space-y-1 text-sm'>
            {s.cons.map((c) => (
              <li key={c} className='flex items-start gap-2'>
                <ThumbsDownIcon className='mt-0.5 shrink-0 text-red-500' /> {c}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
