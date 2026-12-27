import { brand } from '@/config/brand';

/** The same proof for iPhone. IOS_TEAM_ID is the ten-character team id from the Apple developer account. */
export const dynamic = 'force-dynamic';
export function GET() {
  const team = process.env.IOS_TEAM_ID?.trim();
  return Response.json({ applinks: { details: team ? [{ appIDs: [`${team}.${brand.bundleId}`], components: [{ '/': '/*/track/*' }, { '/': '/*/shared/*' }] }] : [] } });
}
