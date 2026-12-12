import Sidebar from './Sidebar';

function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className='flex items-center justify-between border-b pb-4'>
        <h2 className='font-display text-3xl font-medium'>Admin</h2>
        <span className='rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary'>Live</span>
      </div>
      <section className='grid lg:grid-cols-[180px_minmax(0,1fr)] gap-8 mt-8'>
        <div>
          <Sidebar />
        </div>
        <div className='min-w-0'>{children}</div>
      </section>
    </>
  );
}
export default DashboardLayout;