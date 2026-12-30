import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

// Inter Variable — UI/headings (cv01/ss03/zero aplicados no globals.css).
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
// Substituto do Berkeley Mono — IDs, código, metadados técnicos.
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'FIPE Data · API da Tabela FIPE',
  description:
    'Preços e histórico da Tabela FIPE de carros, motos e caminhões numa API: por código FIPE, por busca com filtros de ano e valor e em lote, com créditos e auditoria de cada consulta.',
  metadataBase: new URL('https://fipe.codehall.io'),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
