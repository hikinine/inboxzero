import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

// Inter Variable — UI/headings (cv01/ss03/zero aplicados no globals.css).
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
// Substituto do Berkeley Mono — IDs, código, metadados técnicos.
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'CNPJ Data · API de enriquecimento e prospecção de empresas',
  description:
    'Toda empresa do Brasil numa API: enriqueça CNPJs e gere listas de leads por região, atividade, porte e contato, com sócios, Simples/MEI e auditoria de cada consulta. Dados abertos da Receita Federal, atualizados todo mês.',
  metadataBase: new URL('https://cnpj.codehall.io'),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
