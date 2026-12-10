"use client";

import { LockIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  NOTE_FIELDS,
  type FieldDef,
  type FieldErrors,
  type ItemData,
  type PrivateNotes,
} from "@/lib/resume-model";
import { cn } from "@/lib/utils";

export type FormStatus = "idle" | "saving" | "failed";

type Props = {
  title: string;
  fields: FieldDef[];
  data: ItemData;
  errors: FieldErrors;
  status: FormStatus;
  badges?: Record<string, string>;
  notes?: PrivateNotes | null;
  onChange: (key: string, value: string | boolean) => void;
  onNotes?: (key: keyof PrivateNotes, value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
};

const text = (data: ItemData, key: string) => {
  const v = data[key];
  return typeof v === "string" ? v : "";
};

function Field({
  field,
  data,
  error,
  badge,
  disabled,
  onChange,
}: {
  field: FieldDef;
  data: ItemData;
  error?: string;
  badge?: string;
  disabled: boolean;
  onChange: Props["onChange"];
}) {
  const id = `f-${field.key}`;
  const describedBy = [field.hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  const label = (
    <Label htmlFor={id} className="flex items-center gap-2">
      <span>
        {field.label}
        {field.required && (
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
        )}
      </span>
      {badge && <Badge variant="secondary">{badge}</Badge>}
    </Label>
  );

  let control;
  if (field.type === "period") {
    const current = data.current === true;
    control = (
      <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        <Input id={id} type="month" aria-label="시작 연월" aria-invalid={Boolean(error)} aria-describedby={describedBy}
          className="sm:w-40" disabled={disabled} value={text(data, "from")}
          onChange={(e) => onChange("from", e.target.value)} />
        <Input type="month" aria-label="끝 연월" className="sm:w-40" disabled={disabled || current}
          value={text(data, "to")} onChange={(e) => onChange("to", e.target.value)} />
        <Label className="col-span-2 gap-2 font-normal">
          <Checkbox checked={current} disabled={disabled} onCheckedChange={(v) => onChange("current", v === true)} />
          현재
        </Label>
      </div>
    );
  } else if (field.type === "textarea") {
    control = (
      <Textarea id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} disabled={disabled}
        placeholder={field.placeholder} value={text(data, field.key)}
        onChange={(e) => onChange(field.key, e.target.value)} />
    );
  } else {
    control = (
      <Input id={id} type={field.type ?? "text"} aria-invalid={Boolean(error)} aria-describedby={describedBy}
        disabled={disabled} placeholder={field.placeholder} value={text(data, field.key)}
        onChange={(e) => onChange(field.key, e.target.value)} />
    );
  }

  return (
    <div className={cn("grid content-start gap-1.5", field.wide && "sm:col-span-2")}>
      {label}
      {control}
      {field.hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ResumeItemForm(props: Props) {
  const { fields, data, errors, status, badges, notes, onChange, onNotes } = props;
  const saving = status === "saving";
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form
      aria-label={props.title}
      noValidate
      className="my-1 flex flex-col gap-4 rounded-lg border bg-muted/50 p-3 sm:p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving) props.onSave();
      }}
    >
      {status === "failed" && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>저장하지 못했습니다</AlertTitle>
          <AlertDescription>
            연결을 확인한 뒤 다시 저장해 주세요. 쓴 내용은 그대로 남아 있고, 공개 이력서는 저장 전 내용 그대로입니다.
          </AlertDescription>
        </Alert>
      )}
      {hasErrors && status !== "failed" && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>필수 칸을 채워야 저장할 수 있습니다</AlertTitle>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <Field key={field.key} field={field} data={data} disabled={saving}
            error={errors[field.key === "period" ? "period" : field.key]}
            badge={badges?.[field.key]} onChange={onChange} />
        ))}
      </div>

      {notes && onNotes && (
        <fieldset className="flex flex-col gap-3 rounded-lg border border-dashed border-foreground/30 bg-background p-3.5">
          <legend className="sr-only">상세 항목 · 비공개</legend>
          <div className="flex items-start gap-2">
            <LockIcon className="mt-1 size-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">상세 항목 · 비공개</p>
              <p className="text-xs text-muted-foreground">
                공개 이력서에는 나오지 않습니다. 자소서와 면접 답변을 쓸 때 근거로만 씁니다.
              </p>
            </div>
          </div>
          {NOTE_FIELDS.map((f) => (
            <div key={f.key} className="grid gap-1.5">
              <Label htmlFor={`n-${f.key}`}>{f.label}</Label>
              <Textarea id={`n-${f.key}`} disabled={saving} placeholder={f.placeholder}
                value={notes[f.key]} onChange={(e) => onNotes(f.key, e.target.value)} />
            </div>
          ))}
        </fieldset>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        {props.onDelete ? (
          <Button type="button" variant="destructive" size="sm" disabled={saving} onClick={props.onDelete}>
            삭제
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center">
          {saving && (
            <span role="status" className="text-sm text-muted-foreground">
              저장 중…
            </span>
          )}
          <Button type="button" variant="outline" disabled={saving} onClick={props.onCancel}>
            취소
          </Button>
          <Button type="submit" disabled={saving}>
            {status === "failed" ? "다시 저장" : "저장"}
          </Button>
        </div>
      </div>
    </form>
  );
}
