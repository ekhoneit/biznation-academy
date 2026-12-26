import { connection } from "next/server";
import { TextPage } from "@/components/text-page";
import { getContent } from "@/lib/content";

export async function generateMetadata() {
  await connection();
  return { title: (await getContent()).privacy.title };
}

export default async function Page() {
  await connection();
  return <TextPage {...(await getContent()).privacy} />;
}
