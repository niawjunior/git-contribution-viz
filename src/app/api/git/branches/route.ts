import { getBranches } from "@/lib/git-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const branches = await getBranches();
    return Response.json({ branches, total: branches.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
