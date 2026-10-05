import { describe, expect, it } from 'vitest';
import { getBlockComponent } from '@/components/BlockRenderer';
import { SECTION_BLOCK_NAMES, blocks } from '@/lib/storyblok/schema';
import { planSync, toRemoteComponent, type RemoteComponent } from '@/lib/storyblok/schema-sync';
import fixtures from '../../fixtures/stories.json';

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
