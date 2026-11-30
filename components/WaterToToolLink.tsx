'use client';
import { track } from '@vercel/analytics';
import { Link } from '@/lib/routing';

type Props = {
  waterId: string;
  children: React.ReactNode;
};

// Kleine Client-Komponente, nur damit der Klick getrackt werden kann --
// die Wasserseite selbst bleibt eine Server-Komponente.
export default function WaterToToolLink({ waterId, children }: Props) {
  return (
    <Link
      href={{ pathname: '/', hash: 'tool' }}
      className="kw-link"
      onClick={() => track('water_to_tool', { waterId })}
    >
      {children}
    </Link>
  );
}
