import type { Metadata } from 'next';
import WaykiChat from '@/components/wayki/WaykiChat';

export const metadata: Metadata = {
  title: 'Wayki IA',
  description: 'Chateá con Wayki IA, el asistente del Ente Tucumán Turismo: destinos, gastronomía, eventos y alojamientos para tu visita a Tucumán.',
  alternates: { canonical: '/wayki/' },
  robots: { index: false, follow: true },
};

export default function WaykiPage() {
  return <WaykiChat />;
}
