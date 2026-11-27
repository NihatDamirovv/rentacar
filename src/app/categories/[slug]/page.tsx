import {SeoContent,contentMetadata} from '@/components/rentacardost/seo-pages';
type Props={params:Promise<{slug:string}>};
async function route(p:Props){const s=(await p.params).slug;return '/categories'+(s?'/'+(Array.isArray(s)?s.join('/'):s):'')}
export async function generateMetadata(p:Props){return contentMetadata(await route(p),'az')}
export default async function Page(p:Props){return <SeoContent path={await route(p)} lang="az"/>}
