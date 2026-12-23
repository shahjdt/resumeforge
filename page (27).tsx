import { requireUser } from "@/lib/auth";
import DocListPage from "@/components/dashboard/doc-list-page";

export const dynamic = "force-dynamic";

export default async function ResumesPage() {
  const user = await requireUser();
  return (
    <DocListPage
      userId={user.id}
      type="resume"
      title="My resumes"
      description="Every resume version in your account. Open one to keep editing — no charge for edits or previews."
      emptyTitle="No resumes yet"
      emptyText="Build an ATS-ready resume in about ten minutes. Drafting, the AI rewrite and the score are all free."
    />
  );
}
