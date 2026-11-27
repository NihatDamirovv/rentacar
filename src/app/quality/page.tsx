import {InfoPage} from "@/components/rentacardost/car-pages";
import {contentMetadata} from "@/components/rentacardost/seo-pages";
export async function generateMetadata(){return contentMetadata("/quality","az")}
export default async function Page(){return <InfoPage path="/quality" lang="az"/>}
