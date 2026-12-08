import { describe, expect, it } from 'vitest';
import { getBlockComponent } from '@/components/BlockRenderer';
import { SECTION_BLOCK_NAMES, blocks } from '@/lib/storyblok/schema';
import { planSync, toRemoteComponent, type RemoteComponent } from '@/lib/storyblok/schema-sync';
import fixturePages from '../../fixtures/pages.json';
import fixturePosts from '../../fixtures/posts.json';
import fixtureVideos from '../../fixtures/videos.json';

const fixtures = [...fixturePages, ...fixturePosts, ...fixtureVideos];

const blockNames = Object.keys(blocks);

describe('block library', () => {
  it.each(Object.entries(blocks).flatMap(([name, block]) =>
    Object.entries(block.fields)
      .filter(([, field]) => field.type === 'bloks')
      .map(([fieldName, field]) => [`${name}.${fieldName}`, (field as { allow: readonly string[] }).allow] as const),
  ))('%s only allows blocks that exist', (_field, allow) => {
    for (const name of allow) expect(blockNames).toContain(name);
  });

  it.each(SECTION_BLOCK_NAMES)('section block "%s" has a component to render it', (name) => {
    expect(getBlockComponent(name)).toBeTypeOf('function');
  });

  it('every block used in the fixtures is defined in the schema', () => {
    const used = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        if (typeof record.component === 'string' && typeof record._uid === 'string') used.add(record.component);
        Object.values(record).forEach(walk);
      }
    };
    walk(fixtures);

    expect([...used].filter((name) => !blockNames.includes(name))).toEqual([]);
  });
});

describe('schema sync', () => {
  const local = { hero: blocks.hero, nav_link: blocks.nav_link };

  it('creates blocks the space does not have yet', () => {
    const plan = planSync(local, []);
    expect(plan.create.map((component) => component.name)).toEqual(['hero', 'nav_link']);
  });

  it('leaves identical blocks alone, even when the API adds its own field defaults', () => {
    const remote: RemoteComponent[] = Object.entries(local).map(([name, block], index) => {
      const component = toRemoteComponent(name, block);
      const schema = Object.fromEntries(
        Object.entries(component.schema).map(([key, field]) => [key, { ...field, translatable: false, id: `f${key}` }]),
      );
      return { ...component, id: index + 1, schema };
    });

    const plan = planSync(local, remote);

    expect(plan.unchanged).toEqual(['hero', 'nav_link']);
    expect(plan.create).toEqual([]);
    expect(plan.update).toEqual([]);
  });

  it('updates a block whose fields changed and reports blocks it does not manage', () => {
    const changedHero = { ...toRemoteComponent('hero', blocks.hero), id: 7, display_name: 'Old hero' };
    const demo: RemoteComponent = { id: 9, name: 'teaser', display_name: 'Teaser', is_root: false, is_nestable: true, schema: {} };

    const plan = planSync(local, [changedHero, demo]);

    expect(plan.update.map((component) => [component.name, component.id])).toEqual([['hero', 7]]);
    expect(plan.unmanaged).toEqual(['teaser']);
  });

  it('restricts nested block fields to the allowed blocks', () => {
    const page = toRemoteComponent('page', blocks.page);
    expect(page.is_root).toBe(true);
    expect(page.schema.body).toMatchObject({ type: 'bloks', restrict_components: true, component_whitelist: [...SECTION_BLOCK_NAMES] });
  });
});

/**
 * Storyblok refuses content that breaks a field's limits (the import stops with a 422), while
 * the local build doesn't check them. This keeps the fixtures importable.
 */
describe('fixture content fits the block library', () => {
  type FieldRule = { type: string; maxLength?: number; required?: boolean; options?: readonly { value: string }[] };

  const problems: string[] = [];
  const isEmpty = (value: unknown): boolean => {
    if (value === undefined || value === null || value === '') return true;
    if (typeof value !== 'object') return false;
    const record = value as Record<string, unknown>;
    if ('filename' in record) return !record.filename;
    if ('linktype' in record) return !record.url && !record.cached_url && !record.email;
    return false;
  };
  const walk = (node: unknown, story: string): void => {
    if (Array.isArray(node)) return node.forEach((child) => walk(child, story));
    if (!node || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    const block = typeof record._uid === 'string' ? (blocks as Record<string, { fields: Record<string, FieldRule> }>)[String(record.component)] : undefined;
    for (const [name, rule] of Object.entries(block?.fields ?? {})) {
      const value = record[name];
      const where = `${story}: ${String(record.component)}.${name}`;
      if (rule.maxLength && typeof value === 'string' && value.length > rule.maxLength) problems.push(`${where} is ${value.length} characters, limit ${rule.maxLength}`);
      if (rule.required && isEmpty(value)) problems.push(`${where} is required`);
      if (rule.options && typeof value === 'string' && value && !rule.options.some((option) => option.value === value)) problems.push(`${where} has unknown option "${value}"`);
    }
    Object.values(record).forEach((child) => walk(child, story));
  };
  for (const story of fixtures as { full_slug: string; content: unknown }[]) walk(story.content, story.full_slug);

  it('respects every length limit, required field and option list', () => {
    expect(problems).toEqual([]);
  });
});
