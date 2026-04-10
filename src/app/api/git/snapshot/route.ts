import { getSnapshot, setActiveRepo, getActiveRepoId } from "@/lib/git-service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const repoId = searchParams.get("repo");
    if (repoId) {
      setActiveRepo(repoId);
    }
    console.log(`[snapshot] Fetching snapshot for repo: ${getActiveRepoId()}`);
    const snapshot = await getSnapshot();
    console.log(`[snapshot] Done: ${snapshot.contributors.length} contributors, ${snapshot.files.length} files, ${snapshot.commits.length} commits`);
    return Response.json({ ...snapshot, activeRepoId: getActiveRepoId() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`[snapshot] Error:`, error);
    return Response.json({ error: message }, { status: 500 });
  }
}
