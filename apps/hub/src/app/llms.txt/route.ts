import { llmsTxt } from '@/lib/geo';

// Generated from the catalog on every build, so it cannot drift from the site. llms.txt is an emerging convention: some AI tools read it, none are required to.
export const dynamic = 'force-static';
export const GET = () => new Response(llmsTxt(), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=3600' } });
