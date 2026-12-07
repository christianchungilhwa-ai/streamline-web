import { useEffect, useState } from "react";
import { ArrowLeft, FileText, Info, Loader2, Search, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { listLibrary } from "@/lib/api";
import { PICKER_SEARCH, pickerLoad, pickerView, type PickerLoad, type PickerRow, type PickKind } from "@/lib/libraryList";

/** How long a search waits for more typing before it asks Claraity (only when the list was cut at 500). */
const SEARCH_WAIT_MS = 300;

/**
 * The New project dialog's step for choosing a file already in ClearCloud (slice 2p brief rev 2 §6 W2; sheets 03-08):
 * Back, the title, a search box and the student's files newest first, each with ClearCloud's label. The list Claraity
 * sends is searched here; once it says `more` (cut at 500), each search asks Claraity instead, so older files are found.
 */
export function ClearCloudPicker({
  kind,
  title,
  onBack,
  onPick,
}: {
  kind: PickKind;
  title: string;
  onBack: () => void;
  onPick: (row: PickerRow) => void;
}) {
  const [q, setQ] = useState("");
  const [base, setBase] = useState<PickerLoad>({ state: "loading" });
  const [tries, setTries] = useState(0);
  const [searched, setSearched] = useState<{ q: string; load: PickerLoad } | null>(null);
  const want = q.trim();
  const onServer = base.state === "loaded" && base.list.more;

  useEffect(() => {
    let alive = true;
    setBase({ state: "loading" });
    listLibrary(kind === "video" ? "video" : "pdf").then(
      (list) => alive && setBase({ state: "loaded", list }),
      () => alive && setBase({ state: "failed" }),
    );
    return () => {
      alive = false;
    };
  }, [kind, tries]);

  useEffect(() => {
    if (!onServer || !want) return;
    let alive = true;
    const timer = setTimeout(() => {
      listLibrary(kind === "video" ? "video" : "pdf", want).then(
        (list) => alive && setSearched({ q: want, load: { state: "loaded", list } }),
        () => alive && setSearched({ q: want, load: { state: "failed" } }),
      );
    }, SEARCH_WAIT_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [kind, onServer, want, tries]);

  // Past 500 the rows that match stay on screen while Claraity searches, its answer merged in (W2b-8).
  const shown = pickerLoad(base, searched, q);
  const { body, footers } = pickerView(kind, shown, q);
  const KindIcon = kind === "video" ? Video : FileText;
  const box = "flex flex-col items-center gap-2.5 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center gap-2 pr-8">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Back" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <DialogTitle className="text-[17px] sm:text-lg">{title}</DialogTitle>
      </div>

      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={PICKER_SEARCH} aria-label={PICKER_SEARCH} className="pl-9" autoFocus />
      </div>

      {body.show === "rows" ? (
        <ul className="max-h-[430px] overflow-y-auto rounded-xl border sm:max-h-[420px]" aria-label={title}>
          {body.rows.map((row) => (
            <li key={row.id} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => onPick(row)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-primary/[0.08] focus-visible:bg-primary/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span aria-hidden className="flex size-9 flex-none items-center justify-center rounded-[10px] bg-primary/10 text-primary [&_svg]:size-[18px]">
                  <KindIcon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{row.name}</span>
                  {row.fileLine && (
                    <span className="meta mt-px block truncate" title={row.fileLine}>
                      {row.fileLine}
                    </span>
                  )}
                  <span className="meta mt-px block truncate">{row.label}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={box} role={body.show === "failed" ? "alert" : "status"}>
          {body.show === "loading" && <Loader2 aria-hidden className="size-5 animate-spin" />}
          {body.show === "empty" && <KindIcon aria-hidden className="size-5" />}
          <span>{body.line}</span>
          {body.show === "failed" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearched(null);
                setTries((n) => n + 1);
              }}
            >
              {body.retry}
            </Button>
          )}
        </div>
      )}

      {footers.length > 0 && (
        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          {footers.map((line) => (
            <p key={line} className="flex items-start gap-1.5">
              <Info aria-hidden className="mt-0.5 size-3.5 flex-none" />
              <span>{line}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
