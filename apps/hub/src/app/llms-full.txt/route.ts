import { llmsFullTxt } from '@/lib/geo';

export const dynamic = 'force-static';
export const GET = () => new Response(llmsFullTxt(), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=3600' } });
