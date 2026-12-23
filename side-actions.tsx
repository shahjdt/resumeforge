"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="side-link"
      style={{ width: "100%", border: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}
      onClick={async () => {
        await api("/api/auth/logout", { method: "POST" }).catch(() => {});
        router.push("/");
        router.refresh();
      }}
    >
      <span className="ico">⏻</span> Log out
    </button>
  );
}

export function NewDocButton({ type, label }: { type: string; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-sm btn-primary"
      onClick={() => router.push(`/builder?type=${type}`)}
    >
      {label}
    </button>
  );
}
