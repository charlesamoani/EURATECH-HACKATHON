"use client";
import { useState } from "react";
import { Copy, KeyRound, Smartphone, Trash2, DownloadCloud } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useLang, useT } from "@/store/hooks";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/cn";
import { BACKUP_DAYS } from "@/lib/backupFormat";
import { deleteBackup, downloadBackup, uploadBackup } from "@/lib/backup";
import { formatDate } from "@/lib/journey/dates";
import type { I18nKey } from "@/i18n";

const MIN = 10;
const input = "h-12 w-full rounded-[var(--radius-btn)] border-2 border-brume bg-white px-3 text-nuit outline-none transition-colors focus:border-encre";

/** Encrypted transfer of this device's data to another device, via a 12-character code. */
export function MoveDevice() {
  const t = useT();
  const lang = useLang();
  const exportJson = useAppStore((s) => s.exportJson);
  const importJson = useAppStore((s) => s.importJson);
  const [pass, setPass] = useState("");
  const [made, setMade] = useState<{ code: string; expiresAt: string } | null>(null);
  const [rCode, setRCode] = useState("");
  const [rPass, setRPass] = useState("");
  const [busy, setBusy] = useState<"make" | "restore" | "delete" | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const fail = (e: unknown) => {
    const k = (e as Error).message;
    const known = ["bad_code", "not_found", "wrong_passphrase", "unavailable"].includes(k) ? k : "failed";
    setMsg({ tone: "bad", text: t(`move.err.${known}` as I18nKey) });
  };

  async function make() {
    if (pass.length < MIN) return setMsg({ tone: "bad", text: t("move.short") });
    setBusy("make");
    setMsg(null);
    try {
      setMade(await uploadBackup(exportJson(), pass));
      setPass("");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function restore() {
    if (!window.confirm(t("move.restore.confirm"))) return;
    setBusy("restore");
    setMsg(null);
    try {
      const json = await downloadBackup(rCode, rPass);
      setMsg(importJson(json) ? { tone: "ok", text: t("move.restored") } : { tone: "bad", text: t("me.badfile") });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!made) return;
    setBusy("delete");
    const ok = await deleteBackup(made.code).catch(() => false);
    setBusy(null);
    if (ok) {
      setMade(null);
      setMsg({ tone: "ok", text: t("move.deleted") });
    } else setMsg({ tone: "bad", text: t("move.err.failed") });
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-brume bg-white">
      <div className="tricolore h-1" aria-hidden />
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-encre/10 text-encre">
            <Smartphone size={22} aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold">{t("move.title")}</h2>
            <p className="mt-1 text-[15px] text-graphite">{t("move.lead", { days: BACKUP_DAYS })}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-xl bg-papier p-4">
            {made ? (
              <div className="anim-pop-in">
                <p className="text-sm font-semibold text-graphite">{t("move.code")}</p>
                <p className="mt-1 select-all font-mono text-2xl font-bold tracking-[0.12em] text-nuit">{made.code}</p>
                <p className="mt-2 text-sm text-graphite">{t("move.expires", { date: formatDate(made.expiresAt.slice(0, 10), lang === "fr" ? "fr-FR" : "en-GB") })}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                    onClick={() => {
                      void navigator.clipboard?.writeText(made.code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    <Copy size={14} aria-hidden /> {copied ? t("move.copied") : t("move.copy")}
                  </button>
                  <button type="button" disabled={busy !== null} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-bad")} onClick={remove}>
                    <Trash2 size={14} aria-hidden /> {t("move.delete")}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void make();
                }}
              >
                <label className="block">
                  <span className="text-sm font-semibold text-nuit">{t("move.pass")}</span>
                  <input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} className={cn(input, "mt-1.5")} minLength={MIN} />
                </label>
                <button type="submit" disabled={busy !== null || pass.length < MIN} className={cn(buttonVariants({ size: "md" }), "mt-3 w-full")}>
                  <KeyRound size={16} aria-hidden /> {busy === "make" ? t("move.working") : t("move.create")}
                </button>
              </form>
            )}
          </div>

          <form
            className="rounded-xl border-2 border-dashed border-brume p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void restore();
            }}
          >
            <p className="font-display font-bold text-nuit">{t("move.restore.title")}</p>
            <label className="mt-2 block">
              <span className="sr-only">{t("move.codeinput")}</span>
              <input value={rCode} onChange={(e) => setRCode(e.target.value)} placeholder="XXXX-XXXX-XXXX" className={cn(input, "font-mono uppercase tracking-widest")} autoComplete="off" />
            </label>
            <label className="mt-2 block">
              <span className="sr-only">{t("move.pass")}</span>
              <input type="password" value={rPass} onChange={(e) => setRPass(e.target.value)} placeholder={t("move.pass")} className={input} autoComplete="current-password" />
            </label>
            <button type="submit" disabled={busy !== null || !rCode || !rPass} className={cn(buttonVariants({ variant: "secondary", size: "md" }), "mt-3 w-full")}>
              <DownloadCloud size={16} aria-hidden /> {busy === "restore" ? t("move.working") : t("move.restore")}
            </button>
          </form>
        </div>

        {msg && (
          <p role="status" className={cn("anim-rise mt-4 rounded-lg px-3 py-2 text-[15px] font-semibold", msg.tone === "ok" ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>
            {msg.text}
          </p>
        )}
      </div>
    </section>
  );
}
