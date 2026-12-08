/**
 * Pushes the block library in src/lib/storyblok/schema.ts to the Storyblok space.
 *
 *   npm run schema:diff   # show what would change
 *   npm run schema:push   # apply it
 *
 * Needs STORYBLOK_SPACE_ID and STORYBLOK_MANAGEMENT_TOKEN (a personal access token
 * from Storyblok: My account > Personal access tokens). Never commit either.
 * npm run storyblok:setup runs this too, as part of the full setup.
 */
import { MapiClient, isRegion } from '../src/lib/storyblok/mapi';
import { syncSchema } from '../src/lib/storyblok/migrate/space';
import type { RemoteComponent } from '../src/lib/storyblok/schema-sync';

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const region = (process.env.STORYBLOK_REGION ?? 'eu').toLowerCase();
  if (!isRegion(region)) throw new Error(`STORYBLOK_REGION must be one of eu, us, ca, ap (got "${region}").`);

  const client = new MapiClient({ spaceId: requireEnv('STORYBLOK_SPACE_ID'), token: requireEnv('STORYBLOK_MANAGEMENT_TOKEN'), region });
  const plan = await syncSchema(client, { dryRun, log: console.log });

  console.log(`Create:    ${names(plan.create)}`);
  console.log(`Update:    ${names(plan.update)}`);
  console.log(`Unchanged: ${plan.unchanged.join(', ') || 'none'}`);
  if (plan.unmanaged.length > 0) console.log(`Not in code (left alone): ${plan.unmanaged.join(', ')}`);
  console.log(dryRun ? '\nDry run: nothing was changed.' : '\nSchema is in sync.');
}

function names(components: readonly RemoteComponent[]): string {
  return components.map((component) => component.name).join(', ') || 'none';
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
