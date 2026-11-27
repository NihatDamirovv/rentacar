import {InfoPage} from "@/components/rentacardost/car-pages";
import {contentMetadata} from "@/components/rentacardost/seo-pages";
export async function generateMetadata(){return contentMetadata("/how-it-works","az")}
export default async function Page(){return <InfoPage path="/how-it-works" lang="az"/>}
