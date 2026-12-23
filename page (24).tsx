import { requireUser } from "@/lib/auth";
import DocListPage from "@/components/dashboard/doc-list-page";

export const dynamic = "force-dynamic";

export default async function CvsPage() {
  const user = await requireUser();
  return (
    <DocListPage
      userId={user.id}
      type="cv"
      title="My CVs"
      description="Longer-form CVs for academic, research and senior roles. Same free editing rules apply."
      emptyTitle="No CVs yet"
      emptyText="Use the Scholar or Executive layout for a CV that carries publications, grants and full role history."
    />
  );
}
