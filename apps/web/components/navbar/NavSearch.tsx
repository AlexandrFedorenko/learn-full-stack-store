'use client';
import { MagnifyingGlassIcon } from '@/components/icons';
import { useSearchParams, useRouter } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import { useState, useEffect } from 'react';

function NavSearch() {
  const searchParams = useSearchParams();
  const { replace } = useRouter();
  const [search, setSearch] = useState(
    searchParams.get('search')?.toString() || ''
  );
  const handleSearch = useDebouncedCallback((value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set('search', value);
    } else {
      params.delete('search');
    }
    replace(`/products?${params.toString()}`);
  }, 300);

  const current = searchParams.get('search');
  useEffect(() => {
    if (!current) setSearch('');
  }, [current]);
  return (
    <label className='relative block w-full sm:max-w-xs'>
      <MagnifyingGlassIcon className='pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
      <input
      type='search'
      aria-label='Search products'
      placeholder='Search sofas, lamps, chairs…'
      className='h-10 w-full rounded-full border bg-muted/60 pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground focus:bg-background focus:ring-2 focus:ring-primary/30'
      onChange={(e) => {
        setSearch(e.target.value);
        handleSearch(e.target.value);
      }}
      value={search}
      />
    </label>
  );
}
export default NavSearch;