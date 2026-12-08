import type { BlockOf } from '@/lib/storyblok/types';

type IconName = NonNullable<BlockOf<'value'>['icon']>;

/** Simple line icons for the value cards. Decorative: the card title carries the meaning. */
const PATHS: Record<IconName, string> = {
  leaf: 'M5 21c0-9 6-15 15-16-1 9-7 15-16 15M5 21c3-4 6-7 10-10',
  apple: 'M12 7c-1-2-3-3-5-2C4 6 3 10 5 15c1 3 3 6 5 6 1 0 1-1 2-1s1 1 2 1c2 0 4-3 5-6 2-5 1-9-2-10-2-1-4 0-5 2zM12 7c0-2 1-4 3-4',
  kettlebell: 'M8.5 11.3V8a3.5 3.5 0 0 1 7 0v3.3M6.5 15.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0',
  breath: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  sunrise: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5.6 10.6l2 2M18.4 10.6l-2 2M3 14h2M19 14h2M9 21h6',
  heart: 'M12 20s-7-4.4-8.5-9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 4c-1.5 4.6-8.5 9-8.5 9z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  spine: 'M9.5 3h5a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 9h6a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM9.5 15h5a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V16a1 1 0 0 1 1-1zM12 6.5V9M12 12.5V15M12 18.5V21',
};

export function ValueIcon({ name, className }: { name: IconName | undefined; className?: string }) {
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name ?? 'leaf']} />
    </svg>
  );
}
