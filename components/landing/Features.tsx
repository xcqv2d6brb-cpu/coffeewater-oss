import { useTranslations } from 'next-intl';
import { Droplet, Globe, Camera, Coffee } from 'lucide-react';
import { allWaters } from '@/lib/waters';

const ICONS = {
  droplet: Droplet,
  globe: Globe,
  camera: Camera,
  coffee: Coffee,
};

const ITEMS = [
  { key: 'f1', icon: 'droplet' as const, num: '01' },
  { key: 'f2', icon: 'globe' as const, num: '02' },
  { key: 'f3', icon: 'camera' as const, num: '03' },
  { key: 'f4', icon: 'coffee' as const, num: '04' },
];

export default function Features() {
  const t = useTranslations('features');
  const waterCount = allWaters().length;
  return (
    <section className="kw-features" id="features">
      <div className="kw-container">
        <div className="kw-features__head">
          <span className="kw-kicker">
            <b>§ 03</b> — {t('eyebrow')}
          </span>
          <h2 className="kw-h2 kw-features__title">{t('title')}</h2>
        </div>
        <ul className="kw-features__grid">
          {ITEMS.map((it) => {
            const Icon = ICONS[it.icon];
            return (
              <li key={it.key} className="kw-features__item">
                <Icon size={32} strokeWidth={1.5} />
                <span className="kw-mono kw-features__num">{it.num}</span>
                <h3 className="kw-h3 kw-features__heading">
                  {t(`${it.key}.title`, it.key === 'f2' ? { count: waterCount } : undefined)}
                </h3>
                <p className="kw-features__body">{t(`${it.key}.body`)}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
