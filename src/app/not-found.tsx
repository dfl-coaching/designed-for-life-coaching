import styles from '@/components/StoryView.module.css';

export default function NotFound() {
  return (
    <section className={styles.post}>
      <h1 className={styles.title}>This page has moved or no longer exists</h1>
      <p className="lead" style={{ marginTop: 'var(--space-m)' }}>
        Head back to the <a href="/">home page</a> to find what you were looking for.
      </p>
    </section>
  );
}
