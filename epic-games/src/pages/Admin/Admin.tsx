import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Boxes,
  Gamepad2,
  House,
  Layers,
  LayoutDashboard,
  Monitor,
  Newspaper,
  Plus,
  ReceiptText,
  Search,
  Shield,
  Tags
} from "lucide-react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { backendMediaUrl } from "../../utils/backendMedia";
import useDebounce from "../../hooks/useDebounce";
import { AdminDialog, AdminForm } from "./AdminForm";
import { errorMessage, rowLabel, useAdminAccessQuery, useAdminReadQuery, useAdminWriteMutation } from "../../features/admin/adminApi";
import type { Listing, RecordRow, Row } from "../../features/admin/adminApi";
import { achievements, lookup, offers, promotions, resources, sectionItems } from "./resources";
import type { Resource } from "./resources";
import {
  actionsClass,
  buttonClass,
  dangerButtonClass,
  errorClass,
  inputClass,
  primaryButtonClass,
  successClass,
  thumbnailClass
} from "./adminStyles";

const navigation = [
  {
    heading: "Catalog",
    entries: [
      { key: "games", icon: Gamepad2 },
      { key: "categories", icon: Layers },
      { key: "platforms", icon: Monitor },
      { key: "features", icon: Tags }
    ]
  },
  {
    heading: "Storefront",
    entries: [
      { key: "sections", icon: House },
      { key: "hero", icon: Boxes },
      { key: "news", icon: Newspaper }
    ]
  },
  { heading: "Sales", entries: [{ key: "orders", icon: ReceiptText }] }
];

function GateMessage({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-epic-bg p-6 text-center text-white [&_h1]:text-2xl [&_h1]:font-bold">
      <Shield size={30} />
      <h1>{title}</h1>
      {children}
      <Link className={buttonClass} to="/">
        Back to store
      </Link>
    </div>
  );
}

export default function Admin() {
  const location = useLocation();
  const { user, isAuthenticated } = useAppSelector(({ auth }) => auth);
  const hasRole = isAuthenticated && Boolean(user?.roles?.includes("Admin"));
  const access = useAdminAccessQuery(undefined, { skip: !hasRole, refetchOnMountOrArgChange: true });
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!hasRole || (access.error && "status" in access.error && access.error.status === 403)) return <GateMessage title="Admin access required" />;
  if (access.isError)
    return (
      <GateMessage title="Could not verify admin access">
        <p role="alert">{errorMessage(access.error)}</p>
        <button className={buttonClass} onClick={() => void access.refetch()}>
          Retry
        </button>
      </GateMessage>
    );
  if (!access.isSuccess) return <GateMessage title="Checking access…" />;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-epic-bg text-white md:grid-cols-[238px_minmax(0,1fr)] [&_h2]:text-xl [&_h2]:font-semibold">
      <aside className="border-b border-white/10 bg-epic-surface px-4 py-3 md:border-b-0 md:border-r md:py-6 [&_nav]:flex [&_nav]:flex-wrap [&_nav]:gap-1 md:[&_nav]:sticky md:[&_nav]:top-6 md:[&_nav]:block [&_nav_a]:flex [&_nav_a]:items-center [&_nav_a]:gap-2 [&_nav_a]:rounded-lg [&_nav_a]:px-2 [&_nav_a]:py-2 [&_nav_a]:text-sm [&_nav_a]:text-white/65 [&_nav_a:hover]:bg-white/10 [&_nav_a:hover]:text-epic-blue [&_nav_a[aria-current=page]]:bg-white/10 [&_nav_a[aria-current=page]]:text-epic-blue">
        <Link
          className="mb-2 flex items-center gap-3 px-2 font-bold md:mb-7 [&>span]:grid [&>span]:size-10 [&>span]:place-items-center [&>span]:rounded-xl [&>span]:bg-epic-blue [&>span]:text-black [&_small]:block [&_small]:max-w-36 [&_small]:truncate [&_small]:font-normal [&_small]:text-white/60"
          to="/admin"
        >
          <span>
            <Shield size={19} />
          </span>
          <div>
            Store Admin<small>{user?.displayName}</small>
          </div>
        </Link>
        <nav aria-label="Admin navigation">
          <NavLink to="/admin" end>
            <LayoutDashboard size={18} /> Overview
          </NavLink>
          {navigation.map(({ heading, entries }) => (
            <div
              className="flex flex-wrap gap-1 md:mt-5 md:block [&>p]:hidden [&>p]:px-3 [&>p]:pb-1 [&>p]:text-xs [&>p]:font-semibold [&>p]:uppercase [&>p]:tracking-wide [&>p]:text-white/55 md:[&>p]:block"
              key={heading}
            >
              <p>{heading}</p>
              {entries.map(({ key, icon: Icon }) => (
                <NavLink key={key} to={`/admin/${key}`}>
                  <Icon size={18} />
                  {resources[key].title}
                </NavLink>
              ))}
            </div>
          ))}
          <Link className="md:mt-6" to="/">
            <ArrowLeft size={16} /> Back to store
          </Link>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-[1480px] min-w-0 p-4 sm:p-8 xl:p-14">
        <Routes>
          <Route index element={<Overview />} />
          {Object.entries(resources).map(([key, resource]) => (
            <Route key={key} path={key} element={<ResourceList key={key} resource={resource} />} />
          ))}
          <Route path="games/:id" element={<ManageGame />} />
          <Route path="sections/:id" element={<ManageSection />} />
          <Route path="preview" element={<Preview />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Overview() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:wrap-anywhere sm:[&_h1]:text-4xl [&_p]:mt-1.5 [&_p]:text-white/65">
        <div>
          <h1>Overview</h1>
          <p>Manage your catalog, storefront and orders.</p>
        </div>
        <Link className={buttonClass} to="/admin/preview">
          Preview homepage
        </Link>
      </div>
      {navigation.map(({ heading, entries }) => (
        <section
          className="mb-6 [&>div]:mt-3 [&>div]:grid [&>div]:grid-cols-[repeat(auto-fit,minmax(min(100%,185px),1fr))] [&>div]:gap-3"
          key={heading}
        >
          <h2>{heading}</h2>
          <div>
            {entries.map(({ key, icon: Icon }) => (
              <Link
                className="grid content-start gap-2 rounded-xl border border-white/10 bg-epic-surface p-5 hover:border-epic-blue [&_p]:text-sm [&_p]:text-white/65 [&_svg]:text-epic-blue"
                key={key}
                to={`/admin/${key}`}
              >
                <Icon size={23} />
                <strong>{resources[key].title}</strong>
                {resources[key].description && <p>{resources[key].description}</p>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function ManageGame() {
  const { id } = useParams();
  const path = `games/${id}`;
  const { currentData, isFetching, error, refetch } = useAdminReadQuery({ path });
  const [tab, setTab] = useState("offers");
  if (!currentData) return <QueryState loading={isFetching} error={error} retry={refetch} />;
  const game = (currentData as { data: Row }).data;
  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-2 text-sm text-epic-blue" to="/admin/games">
        <ArrowLeft size={16} /> Games
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:wrap-anywhere sm:[&_h1]:text-4xl [&_p]:mt-1.5 [&_p]:text-white/65">
        <div>
          <h1>{rowLabel(game)}</h1>
          <p>Manage offers, discounts, achievements and catalog attributes.</p>
        </div>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {["offers", "promotions", "achievements", "attributes"].map((name) => (
          <button type="button" aria-pressed={tab === name} className={buttonClass} key={name} onClick={() => setTab(name)}>
            {name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>
      {tab === "attributes" ? (
        <GameFacets path={`${path}/facets`} />
      ) : (
        <ResourceList
          key={tab}
          compact
          resource={
            tab === "offers"
              ? { path: `${path}/offers`, title: "Offers", singular: "offer", fields: offers, publish: true, description: "Publish editions and DLC here. To discount the base game, open Promotions." }
              : tab === "achievements"
                ? { path: `${path}/achievements`, title: "Achievements", singular: "achievement", fields: achievements, description: "Set session or play-time goals and XP. Archiving preserves existing unlocks." }
              : { path: `${path}/promotions`, title: "Promotions", singular: "promotion", fields: promotions, disable: true, description: "Set the base-game discount and its dates. Enabled discounts apply during that period in the store and cart." }
          }
        />
      )}
    </>
  );
}

function GameFacets({ path }: { path: string }) {
  const { currentData, isFetching, error, refetch } = useAdminReadQuery({ path });
  const [write] = useAdminWriteMutation();
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  if (!currentData) return <QueryState loading={isFetching} error={error} retry={refetch} />;
  const fields = [lookup("platformIds", "Platforms", "platforms", true), lookup("featureIds", "Features", "features", true)];
  return (
    <div className="rounded-xl border border-white/10 bg-epic-surface p-5">
      {message && (
        <p role="status" className={successClass}>
          {message}
        </p>
      )}
      <AdminForm
        key={revision}
        fields={fields}
        initial={currentData as Row}
        close={() => {
          setMessage("");
          setRevision((value) => value + 1);
        }}
        save={async (body) => {
          await write({ path, method: "PUT", body }).unwrap();
          setMessage("Attributes saved.");
        }}
      />
    </div>
  );
}

function ManageSection() {
  const { id } = useParams();
  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-2 text-sm text-epic-blue" to="/admin/sections">
        <ArrowLeft size={16} /> Homepage sections
      </Link>
      <ResourceList
        resource={{
          path: `homepage/sections/${id}/items`,
          title: "Section games",
          singular: "game",
          fields: sectionItems,
          remove: "delete",
          reorder: true
        }}
        addOnly
      />
    </>
  );
}

function QueryState({ loading, error, retry }: { loading: boolean; error?: unknown; retry: () => unknown }) {
  return (
    <div className="p-6 text-center text-white/65 [&>p]:mb-3" role={error ? "alert" : "status"}>
      {loading ? (
        "Loading…"
      ) : error ? (
        <>
          <p>{errorMessage(error)}</p>
          <button type="button" className={buttonClass} onClick={() => void retry()}>
            Retry
          </button>
        </>
      ) : (
        "No records to display."
      )}
    </div>
  );
}

function recordStatus(row: RecordRow) {
  if (row.isArchived) return "Archived";
  if (typeof row.status === "string") return row.status;
  if (typeof row.isPublished === "boolean") return row.isPublished ? "Published" : "Draft";
  return null;
}

function recordMeta(row: RecordRow) {
  if (typeof row.xp === "number" && typeof row.target === "number")
    return `${row.xp} XP · ${row.target} ${row.metric === "sessions" ? "sessions" : "seconds"}${row.hidden ? " · Hidden" : ""}`;
  if (typeof row.total === "number")
    return new Intl.NumberFormat("en-US", { style: "currency", currency: String(row.currency ?? "USD") }).format(row.total);
  if (typeof row.basePrice === "number") return `$${row.basePrice.toFixed(2)}`;
  if (typeof row.price === "number") return `$${row.price.toFixed(2)} · ${String(row.type)}`;
  if (typeof row.discountPercent === "number") return `${row.discountPercent}% discount`;
  if (typeof row.gameCount === "number") return `${row.gameCount} games`;
  if (typeof row.displayOrder === "number") return `Position ${row.displayOrder + 1}`;
  return String(row.slug ?? "");
}

type Panel = { mode: "edit" | "order" | "dlcs"; row?: RecordRow };

function ResourceList({ resource, compact = false, addOnly = false }: { resource: Resource; compact?: boolean; addOnly?: boolean }) {
  const [search, setSearch] = useState("");
  const term = useDebounce(search.trim());
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [confirm, setConfirm] = useState<RecordRow | null>(null);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [write, { isLoading: busy }] = useAdminWriteMutation();
  const { currentData, isFetching, isError, error, refetch } = useAdminReadQuery({
    path: resource.path,
    params: resource.paged ? { page, pageSize: 18, ...(resource.search ? { search: term } : {}) } : undefined
  });
  const listing = currentData as Listing | undefined;
  const rows = Array.isArray(listing) ? listing : (listing?.items ?? []);
  const { row, mode } = panel ?? {};
  const detailPath = `${resource.path}/${row?.id}`;
  const details = useAdminReadQuery({ path: detailPath }, { skip: !resource.detail || !row });
  const detail = details.currentData as Row | undefined;
  const fields = mode === "dlcs" ? [lookup("dlcOfferIds", "Included DLC", resource.path, true)] : (resource.fields ?? []);
  const initial =
    mode === "dlcs"
      ? { dlcOfferIds: row?.includedDlcIds }
      : {
          ...(detail ? ((detail.data as Row | undefined) ?? detail) : row),
          ...(resource.path === "homepage/hero-slides" ? { gameId: (row?.game as Row | undefined)?.id } : {}),
          ...(!row && resource.reorder ? { displayOrder: Math.max(-1, ...rows.map((entry) => Number(entry.displayOrder))) + 1 } : {})
        };
  async function execute(path: string, method: "PATCH" | "DELETE" | "PUT", message: string, body?: Row) {
    setNotice("");
    setFailure("");
    try {
      await write({ path, method, body }).unwrap();
      setNotice(message);
      setConfirm(null);
      if (method === "DELETE" && page > 1 && rows.length === 1 && resource.remove !== "archive") setPage(page - 1);
    } catch (reason) {
      setFailure(errorMessage(reason));
    }
  }
  function reorder(index: number, direction: number) {
    const ids = rows.map((item) => item.id);
    const next = index + direction;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    void execute(`${resource.path}/reorder`, "PUT", "Order updated.", { ids });
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:wrap-anywhere sm:[&_h1]:text-4xl [&_p]:mt-1.5 [&_p]:text-white/65">
        <div>
          {compact ? <h2>{resource.title}</h2> : <h1>{resource.title}</h1>}
          {resource.description && <p>{resource.description}</p>}
        </div>
        <div className={actionsClass}>
          {resource.path.startsWith("homepage/") && !addOnly && (
            <Link className={buttonClass} to="/admin/preview">
              Preview
            </Link>
          )}
          {resource.fields && (
            <button type="button" className={primaryButtonClass} onClick={() => setPanel({ mode: "edit" })}>
              <Plus size={17} /> {addOnly ? "Add" : "New"} {resource.singular}
            </button>
          )}
        </div>
      </div>
      {notice && (
        <p className={successClass} role="status">
          {notice}
        </p>
      )}
      {failure && !confirm && (
        <p className={errorClass} role="alert">
          {failure}
        </p>
      )}
      <section className="rounded-xl border border-white/10 bg-epic-surface" aria-busy={isFetching}>
        {resource.search && (
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3 text-white/65 [&>input]:min-w-0 [&>input]:flex-1">
            <Search size={17} />
            <input
              className={inputClass}
              aria-label={`Search ${resource.title.toLowerCase()}`}
              type="search"
              placeholder={`Search ${resource.title.toLowerCase()}…`}
              maxLength={200}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        )}
        {isError || !rows.length ? (
          <QueryState loading={isFetching} error={error} retry={refetch} />
        ) : (
          <ul className="divide-y divide-white/10 [&>li]:flex [&>li]:flex-wrap [&>li]:items-center [&>li]:gap-3 [&>li]:px-4 [&>li]:py-3">
            {rows.map((item, index) => {
              const status = recordStatus(item);
              const image = item.coverImage ?? item.imageUrl;
              const base = `${resource.path}/${item.id}`;
              return (
                <li key={item.id}>
                  {typeof image === "string" && image && <img className={thumbnailClass} src={backendMediaUrl(image)} loading="lazy" alt="" />}
                  <div className="grid min-w-0 flex-[1_1_150px] gap-0.5 wrap-anywhere [&>span]:text-xs [&>span]:text-white/60">
                    <strong>{rowLabel(item)}</strong>
                    <span>{recordMeta(item)}</span>
                  </div>
                  {status && (
                    <span
                      className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-xs capitalize text-white/80 data-[live=true]:bg-emerald-500/15 data-[live=true]:text-emerald-200"
                      data-live={["Published", "completed", "active"].includes(status)}
                    >
                      {status}
                    </span>
                  )}
                  <div className={actionsClass}>
                    {resource.reorder && (
                      <>
                        <button
                          className={buttonClass}
                          title="Move up"
                          aria-label={`Move ${rowLabel(item)} up`}
                          disabled={busy || isFetching || index === 0}
                          onClick={() => reorder(index, -1)}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          className={buttonClass}
                          title="Move down"
                          aria-label={`Move ${rowLabel(item)} down`}
                          disabled={busy || isFetching || index === rows.length - 1}
                          onClick={() => reorder(index, 1)}
                        >
                          <ArrowDown size={15} />
                        </button>
                      </>
                    )}
                    {!addOnly && (
                      <button type="button" className={buttonClass} onClick={() => setPanel({ mode: resource.fields ? "edit" : "order", row: item })}>
                        {resource.fields ? "Edit" : "Details"}
                      </button>
                    )}
                    {resource.path === "games" && (
                      <Link className={buttonClass} to={`/admin/games/${item.id}`}>
                        Manage
                      </Link>
                    )}
                    {resource.path === "homepage/sections" && item.source === 1 && (
                      <Link className={buttonClass} to={`/admin/sections/${item.id}`}>
                        Manage games
                      </Link>
                    )}
                    {resource.path.endsWith("/offers") && item.type === "edition" && (
                      <button className={buttonClass} onClick={() => setPanel({ mode: "dlcs", row: item })}>
                        Included DLC
                      </button>
                    )}
                    {resource.publish && !item.isArchived && (
                      <button
                        className={buttonClass}
                        disabled={busy}
                        onClick={() =>
                          void execute(
                            `${base}/${item.isPublished ? "unpublish" : "publish"}`,
                            "PATCH",
                            item.isPublished ? "Unpublished." : "Published."
                          )
                        }
                      >
                        {item.isPublished ? "Unpublish" : "Publish"}
                      </button>
                    )}
                    {resource.disable && item.isEnabled === true && (
                      <button className={buttonClass} disabled={busy} onClick={() => void execute(`${base}/disable`, "PATCH", "Promotion disabled.")}>
                        Disable
                      </button>
                    )}
                    {item.isArchived
                      ? resource.remove === "archive" && (
                          <button className={buttonClass} disabled={busy} onClick={() => void execute(`${base}/restore`, "PATCH", "Game restored.")}>
                            Restore
                          </button>
                        )
                      : resource.remove && (
                          <button
                            className={dangerButtonClass}
                            disabled={busy}
                            onClick={() => {
                              setFailure("");
                              setConfirm(item);
                            }}
                          >
                            {resource.remove === "archive" ? "Archive" : addOnly ? "Remove" : "Delete"}
                          </button>
                        )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {listing && !Array.isArray(listing) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-sm text-white/65">
            <span>
              {listing.totalCount} records · Page {page} of {Math.max(1, listing.totalPages)}
            </span>
            <div className={actionsClass}>
              <button className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <button className={buttonClass} disabled={page >= listing.totalPages} onClick={() => setPage(page + 1)}>
                Next
              </button>
            </div>
          </div>
        )}
      </section>
      {panel && (
        <AdminDialog
          title={mode === "dlcs" ? "Included DLC" : mode === "order" ? rowLabel(row ?? {}) : `${row ? "Edit" : "New"} ${resource.singular}`}
          close={() => setPanel(null)}
        >
          {resource.detail && row && !detail ? (
            <QueryState loading={details.isFetching} error={details.error} retry={details.refetch} />
          ) : mode === "order" ? (
            <OrderDetails data={detail ?? {}} />
          ) : (
            <AdminForm
              fields={fields}
              initial={initial}
              close={() => setPanel(null)}
              save={async (body) => {
                await write({
                  path: mode === "dlcs" ? `${detailPath}/included-dlcs` : row ? detailPath : resource.path,
                  method: row ? "PUT" : "POST",
                  body
                }).unwrap();
                setFailure("");
                setNotice(row ? "Changes saved." : `New ${resource.singular} added.`);
                setPanel(null);
              }}
            />
          )}
        </AdminDialog>
      )}
      {confirm && (
        <AdminDialog
          title={resource.remove === "archive" ? "Archive game" : `Remove ${resource.singular}`}
          close={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <p>
            Confirm removal of <strong>{rowLabel(confirm)}</strong>.
          </p>
          {failure && (
            <p role="alert" className={errorClass}>
              {failure}
            </p>
          )}
          <footer className={`${actionsClass} mt-5 justify-end`}>
            <button className={buttonClass} disabled={busy} onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              className={dangerButtonClass}
              disabled={busy}
              onClick={() => {
                void execute(`${resource.path}/${confirm.id}`, "DELETE", resource.remove === "archive" ? "Game archived." : "Record removed.");
              }}
            >
              {busy ? "Working…" : "Confirm"}
            </button>
          </footer>
        </AdminDialog>
      )}
    </>
  );
}

function OrderDetails({ data }: { data: Row }) {
  const items = (data.items ?? []) as RecordRow[];
  const currency = String(data.currency ?? "USD");
  const money = (value: unknown) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value ?? 0));
  return (
    <>
      <p>
        {String(data.status ?? "")} · {new Date(String(data.createdAt)).toLocaleString()}
      </p>
      <ul className="divide-y divide-white/10 [&>li]:flex [&>li]:flex-wrap [&>li]:items-center [&>li]:gap-3 [&>li]:px-4 [&>li]:py-3">
        {items.map((item) => (
          <li key={item.id}>
            <div className="grid min-w-0 flex-[1_1_150px] gap-0.5 wrap-anywhere [&>span]:text-xs [&>span]:text-white/60">
              <strong>{String(item.productName)}</strong>
              <span>{String(item.productType)}</span>
            </div>
            <span>{money(item.finalPrice)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-[1fr_auto] gap-2 border-t border-white/10 pt-3.5">
        <dt>Subtotal</dt>
        <dd>{money(data.subtotal)}</dd>
        <dt>Discount</dt>
        <dd>{money(data.discountAmount)}</dd>
        <dt>Total</dt>
        <dd>{money(data.total)}</dd>
      </dl>
    </>
  );
}

function Preview() {
  const { currentData, isFetching, error, refetch } = useAdminReadQuery({ path: "homepage/preview" });
  const data = currentData as { heroSlides: RecordRow[]; sections: (RecordRow & { games: RecordRow[] })[] } | undefined;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:wrap-anywhere sm:[&_h1]:text-4xl [&_p]:mt-1.5 [&_p]:text-white/65">
        <div>
          <h1>Homepage preview</h1>
          <p>Review the configured content, including drafts and scheduled entries.</p>
        </div>
        <Link className={buttonClass} to="/">
          Open live store
        </Link>
      </div>
      {!data ? (
        <QueryState loading={isFetching} error={error} retry={refetch} />
      ) : (
        [{ id: "hero", title: "Hero slides", games: data.heroSlides }, ...data.sections].map((section) => (
          <section key={section.id} className="mb-3 rounded-xl border border-white/10 bg-epic-surface p-5 [&_p]:mt-1.5 [&_p]:text-white/65">
            <h2>
              {String(section.title)}{" "}
              {"isPublished" in section && section.isPublished !== true && (
                <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-xs capitalize text-white/80 data-[live=true]:bg-emerald-500/15 data-[live=true]:text-emerald-200">
                  Draft
                </span>
              )}
            </h2>
            {section.games.length ? (
              <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(min(100%,160px),1fr))] gap-3 [&_article]:overflow-hidden [&_article]:rounded-lg [&_article]:border [&_article]:border-white/10 [&_img]:aspect-video [&_img]:w-full [&_img]:object-cover [&_strong]:block [&_strong]:p-2.5 [&_strong]:wrap-anywhere">
                {section.games.map((game) => {
                  const image = game.bannerImage ?? game.imageUrl ?? game.coverImage;
                  return (
                    <article key={game.id}>
                      {typeof image === "string" && <img src={backendMediaUrl(image)} alt="" loading="lazy" />}
                      <strong>{rowLabel(game)}</strong>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p>No games configured.</p>
            )}
          </section>
        ))
      )}
    </>
  );
}
