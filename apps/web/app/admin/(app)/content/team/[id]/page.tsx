import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentForm, type Field } from "@/components/admin/content-form";
import { adminDb, requireStaff } from "@/lib/supabase/admin";
import { mediaOptions } from "../../../media/options";
import { saveTeamPortrait } from "../actions";

export const metadata: Metadata = { title: "Team member portrait" };

export default async function TeamMemberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { saved } = await searchParams;
  const db = await adminDb();
  const [{ data: m }, media] = await Promise.all([
    db.from("team_members").select("id, name, photo_media_id").eq("id", id).maybeSingle(),
    mediaOptions(db),
  ]);
  if (!m) notFound();

  const fields: Field[] = [
    {
      name: "photo_media_id",
      label: "Portrait",
      type: "select",
      options: media,
      // The public view drops a picture that is not published; publishing needs consent on record (0002).
      hint: "Upload it in Media first. It shows on the About and Accountability pages while it is published in Media, which needs the person's consent on record; in Hindi it also needs Hindi alt text. Choose None to remove it.",
    },
  ];

  return (
    <>
      <p className="small"><Link href="/admin/content#team">Organisation content</Link></p>
      <h1 className="h-xl" style={{ margin: "8px 0" }}>{m.name}</h1>
      {saved && <p className="small" role="status" style={{ marginBottom: "16px" }}>Saved.</p>}
      <ContentForm action={saveTeamPortrait.bind(null, m.id)} initial={{ photo_media_id: m.photo_media_id ?? "" }} fields={fields} translated={[]} />
    </>
  );
}
