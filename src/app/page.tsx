import { getSessionUser } from "@/infrastructure/auth/session";
import { listActiveBookedDates } from "@/infrastructure/db/repositories/booking";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { listPublishedPosts } from "@/infrastructure/db/repositories/post";
import { Navbar } from "@/components/Navbar";
import { LandingShowcase } from "@/components/LandingShowcase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const todayStr = new Date().toISOString().slice(0, 10);

  // Parallel server queries (vercel-react-best-practices: async-parallel & neon-postgres: explicit column selection)
  const [user, packages, posts, bookedDates] = await Promise.all([
    getSessionUser(),
    listActivePackages(),
    listPublishedPosts(),
    listActiveBookedDates(),
  ]);

  const todayBooked = bookedDates.includes(todayStr);

  return (
    <>
      <Navbar user={user} />
      <LandingShowcase
        packages={packages}
        posts={posts}
        todayBooked={todayBooked}
        upcomingBookedCount={bookedDates.length}
      />
    </>
  );
}
