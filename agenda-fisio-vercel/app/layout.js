import { Barlow, Barlow_Condensed } from 'next/font/google';
import { CONSULTORIO } from '@/lib/config';
import './globals.css';

const barlow = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--f-texto' });
const condensed = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--f-titulo' });

export const metadata = {
  title: `Agenda tu cita · ${CONSULTORIO.nombre}`,
  description: `Reserva en línea tu cita de fisioterapia con ${CONSULTORIO.fisio}.`,
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#2ea3da' };

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${barlow.variable} ${condensed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
