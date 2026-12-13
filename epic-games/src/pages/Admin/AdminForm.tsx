import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { backendMediaUrl } from "../../utils/backendMedia";
import useDebounce from "../../hooks/useDebounce";
import { errorMessage, rowLabel, useAdminReadQuery, useAdminWriteMutation } from "../../features/admin/adminApi";
import type { Listing, Row } from "../../features/admin/adminApi";
import type { Field } from "./resources";
import { actionsClass, buttonClass, errorClass, inputClass, primaryButtonClass, thumbnailClass } from "./adminStyles";

function dateInput(value: unknown) {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const rowKey = Symbol("rowKey");
let nextRowKey = 0;

function draftRow(fields: Field[], data: Row): Row & { [rowKey]: number } {
  return { ...draft(fields, data), [rowKey]: nextRowKey++ };
}

function draft(fields: Field[], data: Row): Row {
  return Object.fromEntries(
    fields.map((field) => {
      const value = data[field.key];
      if (field.kind === "rows") return [field.key, Array.isArray(value) ? value.map((item: Row) => draftRow(field.fields ?? [], item)) : []];
      if (field.kind === "multi") return [field.key, value ?? []];
      if (field.kind === "datetime") return [field.key, dateInput(value)];
      return [field.key, value ?? field.initial ?? ""];
    })
  );
}

function payload(fields: Field[], data: Row): Row {
  return Object.fromEntries(
    fields.map((field) => {
      const value = data[field.key];
      if (field.kind === "rows") return [field.key, (value as Row[]).map((item) => payload(field.fields ?? [], item))];
      if (field.kind === "datetime") return [field.key, value ? new Date(String(value)).toISOString() : null];
      if (typeof value === "string") return [field.key, value.trim() || null];
      return [field.key, value];
    })
  );
}

export function AdminDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-[760px] overflow-auto rounded-2xl border border-white/10 bg-epic-surface text-white backdrop:bg-black/75 [&>header]:sticky [&>header]:top-0 [&>header]:z-10 [&>header]:flex [&>header]:items-center [&>header]:justify-between [&>header]:gap-3 [&>header]:border-b [&>header]:border-white/10 [&>header]:bg-epic-surface [&>header]:px-4 [&>header]:py-4 sm:[&>header]:px-6 [&_h2]:text-xl [&_h2]:font-semibold"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // A file picker can bubble its own cancel event through the dialog.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className={buttonClass} aria-label="Close dialog" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <div className="px-4 py-5 sm:px-6">{children}</div>
    </dialog>
  );
}

function Picker({ field, value, change }: Omit<FieldProps, "onUploadChange">) {
  const path = field.lookup ?? "";
  const paged = path === "games";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useDebounce(search.trim());
  const { currentData, isError, isFetching, refetch } = useAdminReadQuery({ path, params: paged ? { search: term, page, pageSize: 12 } : undefined });
  const listing = currentData as Listing | undefined;
  const options = Array.isArray(listing) ? listing : (listing?.items ?? []);
  const selected = field.kind === "multi" ? (value as number[]) : value ? [Number(value)] : [];
  const { currentData: linked } = useAdminReadQuery({ path: `games/${selected[0]}` }, { skip: !paged || !selected[0] });
  const linkedTitle = (linked as { data?: Row } | undefined)?.data?.title;
  const filtered = options.filter(
    (row) => (paged || rowLabel(row).toLowerCase().includes(search.toLowerCase())) && (!path.endsWith("/offers") || row.type === "dlc")
  );

  return (
    <div className="grid min-w-0 gap-2">
      <input
        className={inputClass}
        aria-label={`Search ${field.label.toLowerCase()}`}
        type="search"
        placeholder="Search options…"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      {selected.length > 0 && (
        <div className={actionsClass}>
          {selected.map((id) => {
            const row = options.find((item) => item.id === id);
            return (
              <button
                key={id}
                type="button"
                className={buttonClass}
                onClick={() => change(field.kind === "multi" ? selected.filter((item) => item !== id) : "")}
              >
                {row ? rowLabel(row) : String(linkedTitle ?? `#${id}`)} <X size={13} />
              </button>
            );
          })}
        </div>
      )}
      <div
        className="max-h-40 overflow-auto rounded-lg border border-white/10 [&_button]:block [&_button]:w-full [&_button]:px-3 [&_button]:py-2 [&_button]:text-left [&_button]:text-sm [&_button:hover]:bg-white/10 [&_button[aria-pressed=true]]:bg-epic-blue/15 [&_button[aria-pressed=true]]:text-epic-blue [&_p]:px-3 [&_p]:py-2 [&_p]:text-sm [&_p]:text-white/65"
        aria-busy={isFetching}
      >
        {isError ? (
          <button type="button" className={buttonClass} onClick={() => void refetch()}>
            Retry options
          </button>
        ) : (
          filtered.map((item) => {
            const id = Number(item.id);
            const checked = selected.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={checked}
                onClick={() => change(field.kind === "multi" ? (checked ? selected.filter((entry) => entry !== id) : [...selected, id]) : id)}
              >
                {rowLabel(item)}
              </button>
            );
          })
        )}
        {!filtered.length && !isError && <p>{isFetching ? "Loading options…" : "No matching options."}</p>}
      </div>
      {listing && !Array.isArray(listing) && listing.totalPages > 1 && (
        <div className={actionsClass}>
          <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            {page} / {listing.totalPages}
          </span>
          <button type="button" className={buttonClass} disabled={page >= listing.totalPages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}

interface FieldProps {
  field: Field;
  value: unknown;
  change: (value: unknown) => void;
  onUploadChange: (delta: number) => void;
  video?: boolean;
}

function Fields({ fields, data, update, onUploadChange }: { fields: Field[]; data: Row; update: (key: string, value: unknown) => void; onUploadChange: (delta: number) => void }) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 [&_label]:text-sm [&_label]:font-semibold [&_legend]:mb-2 [&_legend]:text-sm [&_legend]:font-semibold">
      {fields.map((field) => (
        <FieldInput
          key={field.kind === "media" ? `${field.key}-${data.type}` : field.key}
          field={field}
          value={data[field.key]}
          change={(value) => update(field.key, value)}
          onUploadChange={onUploadChange}
          video={field.kind === "media" && data.type === "video"}
        />
      ))}
    </div>
  );
}

function FieldInput({ field, value, change, onUploadChange, video = false }: FieldProps) {
  const id = useId();
  const [upload, { isLoading }] = useAdminWriteMutation();
  const [error, setError] = useState("");
  const string = String(value ?? "");
  const label = (
    <label htmlFor={id}>
      {field.label}
      {field.required && <span aria-hidden="true"> *</span>}
    </label>
  );
  if (field.kind === "lookup" || field.kind === "multi")
    return (
      <fieldset className="col-span-full min-w-0">
        <legend>{field.label}</legend>
        <Picker field={field} value={value} change={change} />
      </fieldset>
    );
  if (field.kind === "rows") {
    const rows = value as ReturnType<typeof draftRow>[];
    const fields = field.fields ?? [];
    const gallery = field.key === "media";
    const entry = gallery ? "media item" : "entry";
    return (
      <fieldset className="col-span-full min-w-0">
        <legend>{field.label}</legend>
        {rows.map((row, index) => (
          <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.025] p-3 sm:p-4" key={row[rowKey]}>
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <span className="text-sm font-semibold">{gallery ? "Media item" : "Entry"} {index + 1}</span>
              <button
                type="button"
                className={`${buttonClass} hover:text-red-300`}
                aria-label={`Remove ${entry} ${index + 1}`}
                onClick={() => change(rows.filter((_, i) => i !== index))}
              >
                <Trash2 size={15} aria-hidden="true" /> Remove
              </button>
            </div>
            <Fields
              fields={fields}
              data={row}
              onUploadChange={onUploadChange}
              update={(key, next) => change(rows.map((item, i) => (i === index ? { ...item, [key]: next } : item)))}
            />
          </div>
        ))}
        <button
          type="button"
          className={buttonClass}
          disabled={rows.length >= (field.max ?? Infinity)}
          onClick={() =>
            change([
              ...rows,
              draftRow(
                fields,
                field.key === "requirements" && rows.length
                  ? { type: rows[0].type === "minimum" ? "recommended" : "minimum" }
                  : { displayOrder: rows.length }
              )
            ])
          }
        >
          <Plus size={16} /> {gallery ? "Add media" : "Add entry"}
        </button>
      </fieldset>
    );
  }
  if (field.kind === "boolean")
    return (
      <label className="flex items-center gap-2 text-sm [&_input]:accent-epic-blue">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => change(event.target.checked)} />
        {field.label}
      </label>
    );
  if (field.kind === "select")
    return (
      <div className="grid min-w-0 gap-2">
        {label}
        <select
          className={inputClass}
          id={id}
          value={string}
          onChange={(event) => change(field.options?.find(([option]) => String(option) === event.target.value)?.[0])}
        >
          {field.options?.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </div>
    );
  if (field.kind === "textarea")
    return (
      <div className="col-span-full grid min-w-0 gap-2">
        {label}
        <textarea
          className={`${inputClass} resize-y`}
          id={id}
          value={string}
          required={field.required}
          maxLength={field.max}
          rows={field.max && field.max > 2000 ? 6 : 3}
          onChange={(event) => change(event.target.value)}
        />
      </div>
    );
  const uploadable = field.kind === "image" || field.kind === "media";
  const uploadType = video ? "video" : "image";
  const maxUploadMb = video ? 100 : 8;
  return (
    <div className={`grid min-w-0 gap-2 ${field.kind === "media" || field.key === "thumbnailUrl" ? "col-span-full" : ""}`}>
      {label}
      <input
        className={inputClass}
        id={id}
        type={field.kind === "datetime" ? "datetime-local" : field.kind === "number" || field.kind === "date" ? field.kind : "text"}
        required={field.required}
        min={field.min}
        max={field.kind === "number" ? field.max : undefined}
        step={field.step}
        maxLength={field.kind === "number" ? undefined : field.max}
        pattern={field.key === "slug" ? "[a-z0-9]+(?:-[a-z0-9]+)*" : undefined}
        placeholder={field.kind === "media" ? "Paste a URL or upload a file" : undefined}
        value={string}
        onChange={(event) => change(field.kind === "number" && event.target.value !== "" ? event.target.valueAsNumber : event.target.value)}
      />
      {uploadable && (
        <div className={actionsClass}>
          {string && !video && <img className={thumbnailClass} src={backendMediaUrl(string)} alt="" />}
          <label className={`${buttonClass} cursor-pointer focus-within:outline-2 focus-within:outline-epic-blue has-disabled:cursor-wait has-disabled:opacity-50`}>
            <Upload size={15} />
            {isLoading ? "Uploading…" : `Upload ${uploadType}`}
            <input
              className="sr-only"
              type="file"
              accept={video ? ".mp4,.webm,video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
              disabled={isLoading}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                setError("");
                if (file.size > maxUploadMb * 1024 * 1024) {
                  setError(`Maximum ${uploadType} size is ${maxUploadMb} MB.`);
                  return;
                }
                const body = new FormData();
                body.append("file", file);
                onUploadChange(1);
                try {
                  const result = (await upload({ path: video ? "videos/upload" : "images/upload", method: "POST", body }).unwrap()) as {
                    image?: { url: string };
                    video?: { url: string };
                  };
                  const uploaded = video ? result.video : result.image;
                  if (uploaded) change(uploaded.url);
                } catch (reason) {
                  setError(errorMessage(reason));
                } finally {
                  onUploadChange(-1);
                }
              }}
            />
          </label>
          {(field.kind === "media" || field.key === "thumbnailUrl") && (
            <span className="text-xs text-white/60">{video ? "MP4 or WebM" : "JPEG, PNG or WebP"} · Up to {maxUploadMb} MB</span>
          )}
        </div>
      )}
      {video && string && (
        <video controls preload="none" src={backendMediaUrl(string)} aria-label="Video preview" className="aspect-video w-full max-w-xs rounded-lg bg-black" />
      )}
      {error && (
        <p role="alert" className={errorClass}>
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminForm({
  fields,
  initial,
  save,
  close
}: {
  fields: Field[];
  initial: Row;
  save: (body: Row) => Promise<void>;
  close: () => void;
}) {
  const [data, setData] = useState(() => draft(fields, initial));
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const updateUploads = (delta: number) => setUploads((count) => count + delta);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || uploads > 0) return;
        const missing = fields.find((field) => field.required && (data[field.key] === "" || data[field.key] == null));
        if (missing) {
          setError(`Enter or select ${missing.label.toLowerCase()}.`);
          return;
        }
        setBusy(true);
        setError("");
        try {
          await save(payload(fields, data));
        } catch (reason) {
          setError(errorMessage(reason));
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy || uploads > 0} className="min-w-0">
        <Fields fields={fields} data={data} onUploadChange={updateUploads} update={(key, value) => setData((previous) => ({ ...previous, [key]: value }))} />
      </fieldset>
      {error && (
        <p role="alert" className={errorClass}>
          {error}
        </p>
      )}
      <footer className={`${actionsClass} mt-5 justify-end`}>
        <button type="button" className={buttonClass} onClick={close} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className={primaryButtonClass} disabled={busy || uploads > 0}>
          {busy ? "Saving…" : uploads ? "Uploading…" : "Save changes"}
        </button>
      </footer>
    </form>
  );
}
