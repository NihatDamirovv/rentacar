import {InfoPage} from "@/components/rentacardost/car-pages";
import {contentMetadata} from "@/components/rentacardost/seo-pages";
export async function generateMetadata(){return contentMetadata("/contact","az")}
export default async function Page(){return <InfoPage path="/contact" lang="az"/>}
