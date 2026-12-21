"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/admin/content-form";
import { dbErrorMessage } from "@/lib/admin/db-errors";
import { adminDb, requireStaff } from "@/lib/supabase/admin";

/* A team member's portrait, picked from the media library. Empty clears it. */

const schema = z.object({ photo_media_id: z.union([z.literal(""), z.uuid()]) });

export async function saveTeamPortrait(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { status: "error", message: "Choose a picture from the list, or None.", values };
  const db = await adminDb();

  const { error } = await db
    .from("team_members")
    .update({ photo_media_id: parsed.data.photo_media_id || null, updated_by: staff.id })
    .eq("id", id);
  if (error) {
    console.error("team portrait save failed", error.code);
    return { status: "error", message: dbErrorMessage(error), values };
  }
  revalidateTag("media"); // the portrait is read with the photo slots
  for (const locale of ["en", "hi"]) {
    revalidatePath(`/${locale}/about`);
    revalidatePath(`/${locale}/accountability`);
  }
  redirect(`/admin/content/team/${id}?saved=1`);
}
