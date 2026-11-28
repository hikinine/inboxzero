// Marca do CNPJ Data: um prédio (empresa) em bloco azul.
export function BrandMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={['shrink-0', className].filter(Boolean).join(' ')}>
      <rect width="32" height="32" rx="8" fill="var(--color-acid-lime)" />
      <path d="M9 23V12l7-4 7 4v11" fill="none" stroke="#08090a" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M13 23v-5h6v5M13 14h6" stroke="#08090a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
