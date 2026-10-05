import { storyblokEditable } from '@storyblok/js';
import type { BlockOf } from '@/lib/storyblok/types';
import { Img, TextLink } from '../primitives';
import { Section, headingId } from '../Section';
import type { BlockProps } from './types';
import styles from './Services.module.css';

export function Services({ blok }: BlockProps<'services'>) {
  const items = (blok.items ?? []).filter((item): item is BlockOf<'service'> => item.component === 'service');

  return (
    <Section blok={blok} tone={blok.tone} labelledBy={blok.heading ? headingId(blok) : undefined}>
      {(blok.heading || blok.intro) && (
        <header className={styles.header}>
          {blok.heading && (
            <h2 id={headingId(blok)} className="heading-2">
              {blok.heading}
            </h2>
          )}
          {blok.intro && <p className="lead">{blok.intro}</p>}
        </header>
      )}
      <ul className={styles.list} role="list">
        {items.map((service) => (
          <ServiceItem key={service._uid} service={service} />
        ))}
      </ul>
    </Section>
  );
}

function ServiceItem({ service }: { service: BlockOf<'service'> }) {
  return (
    <li {...storyblokEditable(service)} className={styles.item}>
      <Img asset={service.image} sizes="(min-width: 960px) 30vw, 100vw" className={styles.image} />
      <h3 className="heading-3">{service.title}</h3>
      <p className={styles.summary}>{service.summary}</p>
      {service.link_label && (
        <TextLink link={service.link} className={styles.link}>
          {service.link_label}
          <span className="visually-hidden"> about {service.title}</span>
        </TextLink>
      )}
    </li>
  );
}
