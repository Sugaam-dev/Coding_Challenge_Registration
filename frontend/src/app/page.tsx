import { HomeClient } from "@/components/home/HomeClient";
import { getServerCurrentEvent } from "@/services/eventService";

export const revalidate = 3600;

export default async function HomePage() {
  const initialData = await getServerCurrentEvent();
  return <HomeClient initialData={initialData} />;
}
