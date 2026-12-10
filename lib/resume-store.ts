import type { SupabaseClient } from "@supabase/supabase-js";

import { resume as seedResume } from "@/lib/resume-data";
import { seedItems } from "@/lib/resume-seed";
import {
  EMPTY_NOTES,
  SECTION_IDS,
  newVersionCode,
  type EditorBasics,
  type EditorItem,
  type EditorVersion,
  type ItemData,
  type PrivateNotes,
  type SectionId,
} from "@/lib/resume-model";

export type EditorData = {
  basics: EditorBasics;
  versions: EditorVersion[];
  items: EditorItem[];
};

type ItemRow = {
  id: string;
  section: SectionId;
  data: ItemData;
  private: PrivateNotes | null;
};

export const toEditorItem = (row: ItemRow): EditorItem => ({
  id: row.id,
  section: row.section,
  data: row.data,
  private: row.private ? { ...EMPTY_NOTES, ...row.private } : null,
});

/** First visit only: moves the initial content (lib/resume-data.ts) into the tables. */
async function seedOnce(supabase: SupabaseClient, userId: string) {
  // Items and versions first; the basics row is what makes /resume switch to
  // the stored resume, so it goes last. A half-finished earlier try is redone.
  await supabase.from("resume_items").delete().eq("owner_id", userId);

  const rows = seedItems(seedResume).map((item, index) => ({
    owner_id: userId,
    section: item.section,
    position: index,
    data: item.data,
    private: item.private,
  }));
  const items = await supabase.from("resume_items").insert(rows);
  if (items.error) throw items.error;

  const versions = await supabase.from("resume_versions").upsert(
    [
      { slot: 1, code: null, name: "기본" },
      { slot: 2, code: newVersionCode(), name: "버전 2" },
      { slot: 3, code: newVersionCode(), name: "버전 3" },
    ].map((v) => ({
      owner_id: userId,
      ...v,
      role: seedResume.role,
      summary: seedResume.summary,
    })),
    { onConflict: "owner_id,slot", ignoreDuplicates: true },
  );
  if (versions.error) throw versions.error;

  const basics = await supabase.from("resume_basics").upsert(
    {
      owner_id: userId,
      name: seedResume.name,
      email: seedResume.email,
      public_updated_on: seedResume.updatedAt.replaceAll(".", "-"),
    },
    { onConflict: "owner_id", ignoreDuplicates: true },
  );
  if (basics.error) throw basics.error;
}

export async function loadEditorData(
  supabase: SupabaseClient,
  userId: string,
): Promise<EditorData> {
  const existing = await supabase
    .from("resume_basics")
    .select("owner_id")
    .eq("owner_id", userId)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data) await seedOnce(supabase, userId);

  const [basics, versions, items] = await Promise.all([
    supabase.from("resume_basics").select("name, email, public_updated_on").eq("owner_id", userId).single(),
    supabase
      .from("resume_versions")
      .select("id, slot, code, name, role, summary, hidden_item_ids")
      .eq("owner_id", userId)
      .order("slot"),
    supabase
      .from("resume_items")
      .select("id, section, data, private, position")
      .eq("owner_id", userId)
      .order("position"),
  ]);
  if (basics.error) throw basics.error;
  if (versions.error) throw versions.error;
  if (items.error) throw items.error;

  const order = (section: SectionId) => SECTION_IDS.indexOf(section);
  return {
    basics: {
      name: basics.data.name,
      email: basics.data.email,
      updatedOn: basics.data.public_updated_on,
    },
    versions: versions.data.map((v) => ({
      id: v.id,
      slot: v.slot,
      code: v.code,
      name: v.name,
      role: v.role,
      summary: v.summary,
      hiddenItemIds: v.hidden_item_ids,
    })),
    items: items.data
      .map(toEditorItem)
      .sort((a, b) => order(a.section) - order(b.section)),
  };
}
