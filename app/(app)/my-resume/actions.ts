"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { toEditorItem } from "@/lib/resume-store";
import {
  BASICS_FIELDS,
  EMPTY_NOTES,
  NOTE_FIELDS,
  SECTION_IDS,
  sameData,
  sectionDef,
  todayInSeoul,
  validateFields,
  type EditorItem,
  type FieldErrors,
  type ItemData,
  type PrivateNotes,
  type SectionId,
} from "@/lib/resume-model";

export type ActionResult<T = object> =
  | ({ ok: true; updatedOn: string } & T)
  | { ok: false; message: string; errors?: FieldErrors };

const FAILED = { ok: false, message: "저장하지 못했습니다." } as const;

async function owner() {
  const supabase = await createClient();
  // Authorize from the server-verified token, not from anything the client sent.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/my-resume");
  return { supabase, userId };
}

type Client = Awaited<ReturnType<typeof owner>>["supabase"];

async function touch(supabase: Client, userId: string) {
  const updatedOn = todayInSeoul();
  const { error } = await supabase
    .from("resume_basics")
    .update({ public_updated_on: updatedOn })
    .eq("owner_id", userId);
  if (error) throw error;
  revalidatePath("/resume");
  return updatedOn;
}

function cleanData(section: SectionId, raw: ItemData): ItemData {
  const keys = sectionDef(section).fields.flatMap((f) =>
    f.type === "period" ? ["from", "to", "current"] : [f.key],
  );
  const out: ItemData = {};
  for (const key of keys) {
    const value = raw?.[key];
    if (key === "current") out.current = value === true;
    else out[key] = typeof value === "string" ? value.trim() : "";
  }
  if (out.current === true) out.to = "";
  return out;
}

function cleanNotes(section: SectionId, raw: PrivateNotes | null): PrivateNotes | null {
  if (!sectionDef(section).hasPrivate) return null;
  const notes = { ...EMPTY_NOTES };
  for (const { key } of NOTE_FIELDS) {
    const value = raw?.[key];
    notes[key] = typeof value === "string" ? value : "";
  }
  return notes;
}

export async function saveItem(input: {
  section: SectionId;
  id: string | null;
  data: ItemData;
  notes: PrivateNotes | null;
}): Promise<ActionResult<{ item: EditorItem }>> {
  if (!SECTION_IDS.includes(input?.section)) return FAILED;
  const { supabase, userId } = await owner();
  const def = sectionDef(input.section);
  const data = cleanData(input.section, input.data);
  const errors = validateFields(def.fields, data);
  if (Object.keys(errors).length) {
    return { ok: false, message: "필수 칸을 채워야 저장할 수 있습니다.", errors };
  }
  const notes = cleanNotes(input.section, input.notes);

  try {
    let row;
    let publicChanged = true;
    if (input.id) {
      const before = await supabase
        .from("resume_items")
        .select("data")
        .eq("id", input.id)
        .single();
      if (before.error) throw before.error;
      publicChanged = !sameData(before.data.data, data);
      const res = await supabase
        .from("resume_items")
        .update({ data, private: notes })
        .eq("id", input.id)
        .select("id, section, data, private")
        .single();
      if (res.error) throw res.error;
      row = res.data;
    } else {
      const last = await supabase
        .from("resume_items")
        .select("position")
        .eq("owner_id", userId)
        .eq("section", input.section)
        .order("position", { ascending: false })
        .limit(1);
      if (last.error) throw last.error;
      const res = await supabase
        .from("resume_items")
        .insert({
          owner_id: userId,
          section: input.section,
          position: (last.data[0]?.position ?? -1) + 1,
          data,
          private: notes,
        })
        .select("id, section, data, private")
        .single();
      if (res.error) throw res.error;
      row = res.data;
    }
    const updatedOn = publicChanged ? await touch(supabase, userId) : null;
    const current = updatedOn ?? (await currentUpdatedOn(supabase, userId));
    return { ok: true, item: toEditorItem(row), updatedOn: current };
  } catch {
    return FAILED;
  }
}

async function currentUpdatedOn(supabase: Client, userId: string) {
  const { data, error } = await supabase
    .from("resume_basics")
    .select("public_updated_on")
    .eq("owner_id", userId)
    .single();
  if (error) throw error;
  return data.public_updated_on as string;
}

export async function deleteItem(id: string): Promise<ActionResult> {
  const { supabase, userId } = await owner();
  try {
    const { error } = await supabase.from("resume_items").delete().eq("id", id);
    if (error) throw error;
    return { ok: true, updatedOn: await touch(supabase, userId) };
  } catch {
    return { ok: false, message: "삭제하지 못했습니다." };
  }
}

export async function moveItem(
  id: string,
  direction: -1 | 1,
): Promise<ActionResult<{ order: string[] }>> {
  const { supabase, userId } = await owner();
  try {
    const me = await supabase.from("resume_items").select("section").eq("id", id).single();
    if (me.error) throw me.error;
    const list = await supabase
      .from("resume_items")
      .select("id")
      .eq("owner_id", userId)
      .eq("section", me.data.section)
      .order("position");
    if (list.error) throw list.error;
    const ids = list.data.map((r) => r.id as string);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ids.length) return { ok: false, message: "옮길 수 없습니다." };
    const swap = await supabase.rpc("swap_resume_item_positions", { a: ids[from], b: ids[to] });
    if (swap.error) throw swap.error;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    return { ok: true, order: ids, updatedOn: await touch(supabase, userId) };
  } catch {
    return { ok: false, message: "순서를 바꾸지 못했습니다." };
  }
}

export async function setItemHidden(
  versionId: string,
  itemId: string,
  hidden: boolean,
): Promise<ActionResult<{ hiddenItemIds: string[] }>> {
  const { supabase, userId } = await owner();
  try {
    const version = await supabase
      .from("resume_versions")
      .select("hidden_item_ids")
      .eq("id", versionId)
      .single();
    if (version.error) throw version.error;
    const rest = (version.data.hidden_item_ids as string[]).filter((x) => x !== itemId);
    const next = hidden ? [...rest, itemId] : rest;
    const res = await supabase.from("resume_versions").update({ hidden_item_ids: next }).eq("id", versionId);
    if (res.error) throw res.error;
    return { ok: true, hiddenItemIds: next, updatedOn: await touch(supabase, userId) };
  } catch {
    return { ok: false, message: "바꾸지 못했습니다." };
  }
}

export async function saveBasics(input: {
  versionId: string;
  name: string;
  email: string;
  versionName: string;
  role: string;
  summary: string;
}): Promise<ActionResult<{ name: string; email: string; versionName: string; role: string; summary: string }>> {
  const { supabase, userId } = await owner();
  const clean = {
    name: String(input?.name ?? "").trim(),
    email: String(input?.email ?? "").trim(),
    versionName: String(input?.versionName ?? "").trim(),
    role: String(input?.role ?? "").trim(),
    summary: String(input?.summary ?? "").trim(),
  };
  const errors = validateFields(BASICS_FIELDS, clean);
  if (Object.keys(errors).length) {
    return { ok: false, message: "필수 칸을 채워야 저장할 수 있습니다.", errors };
  }
  try {
    const b = await supabase.from("resume_basics").update({ name: clean.name, email: clean.email }).eq("owner_id", userId);
    if (b.error) throw b.error;
    const v = await supabase
      .from("resume_versions")
      .update({ name: clean.versionName, role: clean.role, summary: clean.summary })
      .eq("id", input.versionId);
    if (v.error) throw v.error;
    return { ok: true, ...clean, updatedOn: await touch(supabase, userId) };
  } catch {
    return FAILED;
  }
}
