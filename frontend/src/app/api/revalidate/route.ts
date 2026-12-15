import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

function getApiBase(): string {
  return (
    process.env.INTERNAL_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:8080/api/v1"
  );
}

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  const providedSecret = request.headers.get("x-revalidate-secret");
  if (configuredSecret && providedSecret && configuredSecret === providedSecret) {
    return true;
  }

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) {
    return false;
  }

  try {
    const res = await fetch(`${getApiBase()}/admin/auth/me`, {
      method: "GET",
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const allowed = await isAuthorizedAdmin(request);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  let slug: string | undefined;
  try {
    const body = (await request.json()) as { slug?: string } | null;
    if (body && typeof body.slug === "string" && body.slug.trim()) {
      slug = body.slug.trim();
    }
  } catch {
    // Empty or non-JSON body is fine
  }

  revalidateTag("event-data");
  revalidatePath("/");
  revalidatePath("/payment");
  revalidatePath("/challenges/[slug]", "page");
  if (slug) {
    revalidatePath(`/challenges/${slug}`);
  }

  return NextResponse.json({
    ok: true,
    revalidated: true,
    slug: slug || null,
    now: Date.now(),
  });
}
