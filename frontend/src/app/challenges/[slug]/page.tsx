import { ChallengeDetailClient } from "./ChallengeDetailClient";
import {
  getServerChallengeBySlug,
  getServerCurrentEvent,
} from "@/services/eventService";

export const revalidate = 3600;

export default async function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [initialChallenge, initialEventData] = await Promise.all([
    getServerChallengeBySlug(slug),
    getServerCurrentEvent(),
  ]);

  return (
    <ChallengeDetailClient
      slug={slug}
      initialChallenge={initialChallenge}
      initialEventData={initialEventData}
    />
  );
}
