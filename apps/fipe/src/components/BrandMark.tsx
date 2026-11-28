// Marca do FIPE Data: um carro em bloco âmbar.
export function BrandMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={['shrink-0', className].filter(Boolean).join(' ')}>
      <rect width="32" height="32" rx="8" fill="var(--color-acid-lime)" />
      <path d="M7 19.5l1.8-5.2A2 2 0 0 1 10.7 13h10.6a2 2 0 0 1 1.9 1.3L25 19.5V22H7z" fill="none" stroke="#08090a" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="11" cy="22" r="1.9" fill="#08090a" />
      <circle cx="21" cy="22" r="1.9" fill="#08090a" />
    </svg>
  );
}
