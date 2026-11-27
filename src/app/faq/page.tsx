import {SeoContent,contentMetadata} from "@/components/rentacardost/seo-pages";
export async function generateMetadata(){return contentMetadata("/faq","az")}
export default async function Page(){return <SeoContent path="/faq" lang="az"/>}
