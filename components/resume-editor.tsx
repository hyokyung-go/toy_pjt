"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownIcon, ArrowUpIcon, ArrowUpRightIcon, LockIcon, PlusIcon } from "lucide-react";

import {
  deleteItem,
  moveItem,
  saveBasics,
  saveItem,
  setItemHidden,
} from "@/app/(app)/my-resume/actions";
import { ResumeItemForm, type FormStatus } from "@/components/resume-item-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RESUME_THEMES, type ResumeTheme } from "@/lib/resume";
import {
  BASICS_FIELDS,
  EMPTY_NOTES,
  SECTIONS,
  applicationUrl,
  countNotes,
  sectionDef,
  validateFields,
  type EditorBasics,
  type EditorItem,
  type EditorVersion,
  type FieldErrors,
  type ItemData,
  type PrivateNotes,
  type SectionDef,
  type SectionId,
} from "@/lib/resume-model";
import type { EditorData } from "@/lib/resume-store";
import { cn } from "@/lib/utils";

const THEME_LABELS: Record<ResumeTheme, { label: string; color: string }> = {
  red: { label: "빨강", color: "oklch(0.55 0.215 27)" },
  blue: { label: "파랑", color: "oklch(0.488 0.243 264.376)" },
  black: { label: "검정", color: "oklch(0.205 0 0)" },
  beige: { label: "베이지", color: "oklch(0.45 0.06 60)" },
};

type Open =
  | { kind: "basics"; data: ItemData; errors: FieldErrors; status: FormStatus; dirty: boolean }
  | {
      kind: "item";
      section: SectionId;
      id: string | null;
      data: ItemData;
      notes: PrivateNotes;
      errors: FieldErrors;
      status: FormStatus;
      dirty: boolean;
    };

type Pending = { next: () => void; onKeep?: () => void };

const noop = () => () => {};
const readOrigin = () => window.location.origin;
const serverOrigin = () => "";

export function ResumeEditor({ initial }: { initial: EditorData }) {
  const router = useRouter();
  const [basics, setBasics] = useState<EditorBasics>(initial.basics);
  const [versions, setVersions] = useState<EditorVersion[]>(initial.versions);
  const [items, setItems] = useState<EditorItem[]>(initial.items);
  const [cur, setCur] = useState(0);
  const [theme, setTheme] = useState<ResumeTheme>("black");
  const [open, setOpen] = useState<Open | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [deleting, setDeleting] = useState<{ item: EditorItem; busy: boolean; failed: boolean } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const deleteBusy = useRef(false);
  const origin = useSyncExternalStore(noop, readOrigin, serverOrigin);

  const version = versions[cur];
  const n = cur + 1;
  const dirty = open?.dirty === true;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Closing or reloading the tab, and leaving through any in-app link.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setPending({ next: () => router.push(a.pathname + a.search + a.hash) });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router]);

  const guard = (next: () => void, onKeep?: () => void) => {
    if (dirty) setPending({ next, onKeep });
    else next();
  };

  const bySection = (id: SectionId) => items.filter((i) => i.section === id);
  const hidden = new Set(version.hiddenItemIds);
  const shown = items.filter((i) => !hidden.has(i.id)).length;

  const touched = (updatedOn: string, message: string) => {
    setBasics((b) => ({ ...b, updatedOn }));
    setToast(message);
  };

  // ---- opening and editing forms ----
  const openBasics = () =>
    guard(() =>
      setOpen({
        kind: "basics",
        data: { name: basics.name, email: basics.email, versionName: version.name, role: version.role, summary: version.summary },
        errors: {},
        status: "idle",
        dirty: false,
      }),
    );
  const openItem = (section: SectionId, item: EditorItem | null) =>
    guard(() =>
      setOpen({
        kind: "item",
        section,
        id: item?.id ?? null,
        data: item ? { ...item.data } : sectionDef(section).blank(),
        notes: { ...EMPTY_NOTES, ...item?.private },
        errors: {},
        status: "idle",
        dirty: false,
      }),
    );

  const change = (key: string, value: string | boolean) =>
    setOpen((o) => (o ? { ...o, data: { ...o.data, [key]: value }, dirty: true } : o));
  const changeNotes = (key: keyof PrivateNotes, value: string) =>
    setOpen((o) => (o && o.kind === "item" ? { ...o, notes: { ...o.notes, [key]: value }, dirty: true } : o));

  const save = async () => {
    if (!open) return;
    const fields = open.kind === "basics" ? BASICS_FIELDS : sectionDef(open.section).fields;
    const errors = validateFields(fields, open.data);
    if (Object.keys(errors).length) {
      setOpen({ ...open, errors });
      return;
    }
    setOpen({ ...open, errors: {}, status: "saving" });
    const failed = () => setOpen((o) => (o ? { ...o, status: "failed" } : o));
    try {
      if (open.kind === "basics") {
        const d = open.data as Record<string, string>;
        const res = await saveBasics({ versionId: version.id, name: d.name, email: d.email, versionName: d.versionName, role: d.role, summary: d.summary });
        if (!res.ok) {
          setOpen((o) => (o ? { ...o, status: res.errors ? "idle" : "failed", errors: res.errors ?? {} } : o));
          return;
        }
        setBasics({ name: res.name, email: res.email, updatedOn: res.updatedOn });
        setVersions((vs) => vs.map((v, i) => (i === cur ? { ...v, name: res.versionName, role: res.role, summary: res.summary } : v)));
        setOpen(null);
        setToast("저장했습니다. 공개 이력서에 반영됐습니다.");
        return;
      }
      const res = await saveItem({
        section: open.section,
        id: open.id,
        data: open.data,
        notes: sectionDef(open.section).hasPrivate ? open.notes : null,
      });
      if (!res.ok) {
        setOpen((o) => (o ? { ...o, status: res.errors ? "idle" : "failed", errors: res.errors ?? {} } : o));
        return;
      }
      setItems((list) =>
        open.id ? list.map((i) => (i.id === res.item.id ? res.item : i)) : [...list, res.item],
      );
      setOpen(null);
      touched(res.updatedOn, open.id ? "저장했습니다. 공개 이력서에 반영됐습니다." : "저장했습니다. 세 버전 모두에 보입니다.");
    } catch {
      failed();
    }
  };

  const move = async (item: EditorItem, direction: -1 | 1) => {
    guard(async () => {
      setOpen(null);
      try {
        const res = await moveItem(item.id, direction);
        if (!res.ok) return setToast(res.message);
        setItems((list) => {
          const rank = new Map(res.order.map((id, i) => [id, i]));
          const same = list.filter((i) => i.section === item.section).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
          let k = 0;
          return list.map((i) => (i.section === item.section ? same[k++] : i));
        });
        touched(res.updatedOn, "순서를 바꿨습니다. 공개 이력서에 반영됐습니다.");
      } catch {
        setToast("순서를 바꾸지 못했습니다.");
      }
    });
  };

  const toggle = (item: EditorItem, visible: boolean) =>
    guard(async () => {
      setOpen(null);
      setToggling(true);
      try {
        const res = await setItemHidden(version.id, item.id, !visible);
        if (!res.ok) return setToast(res.message);
        setVersions((vs) => vs.map((v, i) => (i === cur ? { ...v, hiddenItemIds: res.hiddenItemIds } : v)));
        touched(res.updatedOn, visible ? `버전 ${n}에 보이게 했습니다.` : `버전 ${n}에서 숨겼습니다. 내용은 지워지지 않습니다.`);
      } catch {
        setToast("바꾸지 못했습니다.");
      } finally {
        setToggling(false);
      }
    });

  const confirmDelete = async () => {
    if (!deleting) return;
    deleteBusy.current = true;
    setDeleting({ ...deleting, busy: true, failed: false });
    try {
      const res = await deleteItem(deleting.item.id);
      if (!res.ok) return setDeleting({ ...deleting, busy: false, failed: true });
      setItems((list) => list.filter((i) => i.id !== deleting.item.id));
      setVersions((vs) => vs.map((v) => ({ ...v, hiddenItemIds: v.hiddenItemIds.filter((x) => x !== deleting.item.id) })));
      setDeleting(null);
      setOpen(null);
      touched(res.updatedOn, "삭제했습니다. 세 버전 모두에서 사라졌습니다.");
    } catch {
      setDeleting({ ...deleting, busy: false, failed: true });
    } finally {
      deleteBusy.current = false;
    }
  };

  const url = applicationUrl(origin, version.code, theme);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setToast("주소를 복사했습니다.");
    } catch {
      setToast("주소를 복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요.");
    }
  };

  const itemForm = (def: SectionDef, form: Extract<Open, { kind: "item" }>, item: EditorItem | null) => (
    <ResumeItemForm
      title={`${def.noun} ${item ? "수정" : "추가"}`}
      fields={def.fields}
      data={form.data}
      errors={form.errors}
      status={form.status}
      notes={def.hasPrivate ? form.notes : null}
      onChange={change}
      onNotes={changeNotes}
      onSave={save}
      onCancel={() => guard(() => setOpen(null))}
      onDelete={item ? () => setDeleting({ item, busy: false, failed: false }) : undefined}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 break-keep sm:px-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">이력서</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          항목을 저장하면 바로 공개 이력서에 반영됩니다. 내용은 세 버전이 함께 쓰고, 버전마다 보일 항목과 소개만 다르게 고릅니다.{" "}
          <span>최종 업데이트 {basics.updatedOn.replaceAll("-", ".")}</span>
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <Tabs
            value={String(cur)}
            onValueChange={(v) => guard(() => { setCur(Number(v)); setOpen(null); })}
          >
            <TabsList className="h-auto w-full flex-col items-stretch sm:w-fit sm:flex-row">
              {versions.map((v, i) => (
                <TabsTrigger key={v.id} value={String(i)} className="justify-start sm:justify-center">
                  버전 {i + 1} · {v.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <p className="text-sm text-muted-foreground">
            이 버전에는 항목 {items.length}개 중 {shown}개가 보입니다.{" "}
            {version.code === null
              ? "기본 버전이라 주소에 버전 코드가 붙지 않고, 이미 낸 /resume 링크도 이 버전을 보여 줍니다."
              : `버전 ${n}은 주소에 버전 코드가 붙은 사람만 볼 수 있습니다.`}
          </p>
          <div className="grid gap-3 border-t pt-4 sm:grid-cols-[auto_1fr] sm:gap-x-6">
            <span className="text-sm font-medium">테마</span>
            <div role="radiogroup" aria-label="테마" className="flex flex-wrap gap-1.5">
              {RESUME_THEMES.map((t) => (
                <label
                  key={t}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-sm has-checked:border-foreground has-checked:font-medium has-checked:ring-1 has-checked:ring-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                >
                  <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => setTheme(t)} className="sr-only" />
                  <span className="size-3.5 rounded-full ring-1 ring-black/15" style={{ background: THEME_LABELS[t].color }} />
                  {THEME_LABELS[t].label}
                </label>
              ))}
            </div>
            <span className="text-sm font-medium">지원서에 넣을 주소</span>
            <div className="flex flex-wrap items-center gap-2">
              <code data-testid="application-url" className="min-w-0 flex-1 basis-72 rounded-md bg-muted px-2.5 py-1.5 text-xs break-all">
                {url}
              </code>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button type="button" variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={copy}>
                  주소 복사
                </Button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm" }), "flex-1 sm:flex-none")}
                >
                  공개 이력서 보기
                  <ArrowUpRightIcon data-icon="inline-end" />
                </a>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            <h2>기본 정보</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {open?.kind === "basics" ? (
            <ResumeItemForm
              title="기본 정보 수정"
              fields={BASICS_FIELDS.map((f) =>
                f.key === "versionName" ? { ...f, hint: "나만 보는 이름입니다. 공개 이력서에는 나오지 않습니다." } : f,
              )}
              badges={{ name: "세 버전 공통", email: "세 버전 공통", versionName: `버전 ${n}만`, role: `버전 ${n}만`, summary: `버전 ${n}만` }}
              data={open.data}
              errors={open.errors}
              status={open.status}
              onChange={change}
              onSave={save}
              onCancel={() => guard(() => setOpen(null))}
            />
          ) : (
            <button type="button" onClick={openBasics} className="flex w-full flex-col gap-0.5 py-1 text-left hover:underline hover:underline-offset-4">
              <span className="font-semibold">{basics.name}</span>
              <span className="text-sm text-muted-foreground">
                {version.role} · {basics.email}
              </span>
            </button>
          )}
        </CardContent>
      </Card>

      {SECTIONS.map((def) => {
        const list = bySection(def.id);
        const newForm = open?.kind === "item" && open.section === def.id && open.id === null ? open : null;
        return (
          <Card key={def.id} aria-label={def.title}>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="text-base font-semibold">
                <h2 className="flex items-baseline gap-2">
                  {def.title}
                  <span className="text-sm font-normal text-muted-foreground">{list.length}</span>
                </h2>
              </CardTitle>
              {list.length > 0 && (
                <Button type="button" variant="ghost" size="sm" onClick={() => openItem(def.id, null)}>
                  <PlusIcon data-icon="inline-start" />
                  {def.addLabel}
                </Button>
              )}
            </CardHeader>
            <CardContent className="flex flex-col">
              {list.length === 0 && !newForm && (
                <div className="flex flex-col items-center gap-2.5 rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
                  <span>아직 {def.noun} 항목이 없습니다. 비어 있는 섹션은 공개 이력서에 나오지 않습니다.</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => openItem(def.id, null)}>
                    <PlusIcon data-icon="inline-start" />
                    {def.addLabel}
                  </Button>
                </div>
              )}
              <ul className="flex flex-col divide-y">
                {list.map((item, index) => {
                  const editing = open?.kind === "item" && open.id === item.id ? open : null;
                  if (editing) return <li key={item.id}>{itemForm(def, editing, item)}</li>;
                  const isHidden = hidden.has(item.id);
                  const noteCount = countNotes(item.private);
                  return (
                    <li key={item.id} className={cn("grid gap-2 py-2.5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-3")}>
                      <button type="button" onClick={() => openItem(def.id, item)} className="flex min-w-0 flex-col gap-0.5 text-left">
                        <span className={cn("font-semibold", isHidden && "opacity-45")}>{def.itemTitle(item.data)}</span>
                        <span className={cn("text-sm text-muted-foreground tabular-nums", isHidden && "opacity-45")}>
                          {def.itemSub(item.data)}
                        </span>
                        {isHidden && <span className="text-xs text-muted-foreground">버전 {n}에서 숨김</span>}
                      </button>
                      <div className="flex items-center justify-end gap-1.5">
                        {def.hasPrivate && (
                          <Badge variant={noteCount === 0 ? "outline" : "secondary"}>
                            <LockIcon data-icon="inline-start" />
                            {noteCount === 0 ? "상세 항목 비어 있음" : `상세 항목 ${noteCount}/3`}
                          </Badge>
                        )}
                        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Switch size="sm" checked={!isHidden} disabled={toggling} aria-label={`버전 ${n}에 보이기`} onCheckedChange={(v) => toggle(item, v)} />
                          <span aria-hidden="true">보이기</span>
                        </label>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="위로" disabled={index === 0} onClick={() => move(item, -1)}>
                          <ArrowUpIcon />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="아래로" disabled={index === list.length - 1} onClick={() => move(item, 1)}>
                          <ArrowDownIcon />
                        </Button>
                      </div>
                    </li>
                  );
                })}
                {newForm && <li>{itemForm(def, newForm, null)}</li>}
              </ul>
            </CardContent>
          </Card>
        );
      })}

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto w-fit max-w-full rounded-lg bg-foreground px-3.5 py-2 text-sm text-background shadow-lg">
          {toast}
        </div>
      )}

      <AlertDialog open={pending !== null} onOpenChange={(v) => { if (!v) { pending?.onKeep?.(); setPending(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>저장하지 않은 변경이 있습니다</AlertDialogTitle>
            <AlertDialogDescription>
              쓴 내용이 아직 저장되지 않았습니다. 버리면 공개 이력서는 그대로이고, 쓴 내용은 사라집니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>계속 쓰기</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const next = pending?.next;
                setOpen(null);
                setPending(null);
                next?.();
              }}
            >
              버리기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleting !== null} onOpenChange={(v) => { if (!v && !deleteBusy.current) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ‘{deleting ? sectionDef(deleting.item.section).itemTitle(deleting.item.data) : ""}’{" "}
              {deleting ? sectionDef(deleting.item.section).noun : ""} 항목을 지울까요?
            </AlertDialogTitle>
            <AlertDialogDescription>
              세 버전의 공개 이력서에서 모두 바로 사라집니다.
              {deleting && sectionDef(deleting.item.section).hasPrivate && " 이 항목의 비공개 상세 항목도 함께 지워집니다."} 지운 항목은 되돌릴 수 없습니다.
              {deleting?.failed && <span role="alert" className="mt-2 block text-destructive">삭제하지 못했습니다. 다시 시도해 주세요.</span>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting?.busy}>취소</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting?.busy} onClick={(e) => { e.preventDefault(); void confirmDelete(); }}>
              {deleting?.busy ? "삭제 중…" : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
