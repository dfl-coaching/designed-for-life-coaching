import type { BlockDef, FieldDef } from './schema';

/** A component as the Storyblok Management API represents it. */
export type RemoteComponent = {
  id?: number;
  name: string;
  display_name: string;
  is_root: boolean;
  is_nestable: boolean;
  preview_field?: string;
  schema: Record<string, Record<string, unknown>>;
};

export type SyncPlan = {
  create: RemoteComponent[];
  update: (RemoteComponent & { id: number })[];
  unchanged: string[];
  /** In the space but not in code. Reported, never deleted: content may still use them. */
  unmanaged: string[];
};

export function toRemoteField(field: FieldDef, pos: number): Record<string, unknown> {
  const base: Record<string, unknown> = {
    type: field.type,
    pos,
    ...(field.required && { required: true }),
    ...(field.description && { description: field.description }),
  };

  switch (field.type) {
    case 'text':
    case 'textarea':
      return { ...base, ...(field.maxLength && { max_length: String(field.maxLength) }) };
    case 'option':
      return { ...base, options: field.options.map(({ name, value }) => ({ name, value })), default_value: field.defaultValue };
    case 'bloks':
      return {
        ...base,
        restrict_components: true,
        component_whitelist: [...field.allow],
        ...(field.max && { maximum: String(field.max) }),
      };
    case 'asset':
      return { ...base, filetypes: ['images'] };
    case 'multilink':
      return { ...base, email_link_type: true, asset_link_type: true, allow_target_blank: true, show_anchor: true };
    default:
      return base;
  }
}

export function toRemoteComponent(name: string, block: BlockDef): RemoteComponent {
  return {
    name,
    display_name: block.displayName,
    is_root: block.kind === 'contentType',
    is_nestable: block.kind === 'nestable',
    ...(block.previewField && { preview_field: block.previewField }),
    schema: Object.fromEntries(Object.entries(block.fields).map(([key, field], index) => [key, toRemoteField(field, index)])),
  };
}

/** Compares what code defines with what the space has, without side effects. */
export function planSync(local: Record<string, BlockDef>, remote: readonly RemoteComponent[]): SyncPlan {
  const remoteByName = new Map(remote.map((component) => [component.name, component]));
  const plan: SyncPlan = { create: [], update: [], unchanged: [], unmanaged: [] };

  for (const [name, block] of Object.entries(local)) {
    const desired = toRemoteComponent(name, block);
    const existing = remoteByName.get(name);

    if (!existing?.id) plan.create.push(desired);
    else if (isSameDefinition(desired, existing)) plan.unchanged.push(name);
    else plan.update.push({ ...desired, id: existing.id });
  }

  plan.unmanaged = remote.map((component) => component.name).filter((name) => !(name in local));
  return plan;
}

function isSameDefinition(desired: RemoteComponent, existing: RemoteComponent): boolean {
  if (
    desired.display_name !== existing.display_name ||
    desired.is_root !== existing.is_root ||
    desired.is_nestable !== existing.is_nestable ||
    (desired.preview_field ?? '') !== (existing.preview_field ?? '')
  ) {
    return false;
  }

  const fieldNames = Object.keys(desired.schema);
  if (fieldNames.length !== Object.keys(existing.schema ?? {}).length) return false;

  // The API adds its own defaults to each field, so only compare the keys we manage.
  return fieldNames.every((fieldName) => {
    const want = desired.schema[fieldName]!;
    const have = existing.schema?.[fieldName];
    return have !== undefined && Object.keys(want).every((key) => stableJson(want[key]) === stableJson(have[key]));
  });
}

function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  );
}
