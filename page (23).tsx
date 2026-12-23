import { requireUser } from "@/lib/auth";
import DocListPage from "@/components/dashboard/doc-list-page";

export const dynamic = "force-dynamic";

export default async function CoversPage() {
  const user = await requireUser();
  return (
    <DocListPage
      userId={user.id}
      type="cover"
      title="My cover letters"
      description="One letter per application works best. Duplicate the structure, paste a new job description, regenerate."
      emptyTitle="No cover letters yet"
      emptyText="Paste a job description and the letter will mirror its language and pick your strongest, most relevant achievements."
    />
  );
}
