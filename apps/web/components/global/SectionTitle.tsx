function SectionTitle({ text, eyebrow, action }: { text: string; eyebrow?: string; action?: React.ReactNode }) {
  return (
    <div className='flex items-end justify-between gap-4 border-b pb-4'>
      <div>
        {eyebrow && <p className='mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary'>{eyebrow}</p>}
        <h2 className='font-display text-3xl md:text-4xl font-medium first-letter:uppercase'>{text}</h2>
      </div>
      {action}
    </div>
  );
}
export default SectionTitle;
