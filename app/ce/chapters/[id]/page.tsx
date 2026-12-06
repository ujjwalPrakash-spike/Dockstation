import { Suspense } from "react";
import { AuthGate } from "@/components/auth/AuthGate";
import { CeChapterDetailView } from "@/components/ce/CeChapterDetailView";

async function CeChapterDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AuthGate>
      <CeChapterDetailView chapterId={id} />
    </AuthGate>
  );
}

export default function CeChapterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <CeChapterDetailLoader params={params} />
    </Suspense>
  );
}
