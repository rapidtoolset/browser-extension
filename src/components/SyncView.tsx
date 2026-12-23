import { formatDistanceToNow } from "date-fns";
import type { Bookmarks } from "@/hooks/useBookmarks";
import { getDateFnsLocale, t } from "@/lib/i18n";
import EmptyState from "./EmptyState";
import ErrorAlert from "./ErrorAlert";
import { CloudOutlinedIcon, LinkIcon, LinkOffIcon, SyncIcon } from "./icons";

/** Icons in buttons at 1.25em, as the website sizes icons in text */
const BUTTON_ICON_STYLE = { fontSize: "1.25em" };

/** The Sync tab: linking a RapidToolSet account, which then keeps the bookmarks. */
export default function SyncView({ account }: { account: Bookmarks }) {
  const { connected, connecting, syncing, lastSyncedAt, user } = account;
  const error = account.connectError ?? account.syncError;

  if (!connected) {
    return (
      <EmptyState icon={<CloudOutlinedIcon />} title={t("syncEmptyTitle")}>
        <button
          type="button"
          className="btn btn-primary d-inline-flex align-items-center gap-2 mt-2"
          onClick={() => account.connect()}
          disabled={connecting}
        >
          <LinkIcon style={BUTTON_ICON_STYLE} />
          {connecting ? t("syncConnecting") : t("syncConnectCta")}
        </button>
        {error && <ErrorAlert className="mt-2 w-100">{error}</ErrorAlert>}
      </EmptyState>
    );
  }

  let status = t("syncNeverSynced");
  if (syncing) status = t("syncSyncing");
  else if (lastSyncedAt) {
    status = t(
      "syncedAgo",
      formatDistanceToNow(lastSyncedAt, {
        addSuffix: true,
        locale: getDateFnsLocale(),
      }),
    );
  }

  return (
    <div className="d-flex flex-column flex-grow-1 gap-3">
      <div className="bg-body-tertiary rounded d-flex flex-column p-3">
        <span className="fw-bold text-dark-emphasis text-balance">
          {t("syncConnected")}
        </span>
        <span className="small text-body-secondary text-balance">{status}</span>
      </div>

      <div className="bg-body-tertiary rounded d-flex flex-column gap-3 p-3">
        <div className="form-floating input-readonly">
          <input
            id="sync-account-name"
            className="form-control"
            placeholder=""
            value={user?.name ?? ""}
            disabled
            readOnly
          />
          <label htmlFor="sync-account-name">{t("syncAccountName")}</label>
        </div>
        <div className="form-floating input-readonly">
          <input
            id="sync-account-email"
            className="form-control"
            placeholder=""
            value={user?.email ?? ""}
            disabled
            readOnly
          />
          <label htmlFor="sync-account-email">{t("syncAccountEmail")}</label>
        </div>
      </div>

      {/* Labels too long to share a row (e.g. Russian) put each button on its own row */}
      <div className="d-flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-secondary flex-fill text-nowrap d-inline-flex align-items-center justify-content-center gap-2"
          onClick={() => account.syncNow()}
          disabled={syncing}
        >
          <SyncIcon
            className={syncing ? "icon-spin" : undefined}
            style={BUTTON_ICON_STYLE}
          />
          {t("syncNow")}
        </button>
        <button
          type="button"
          className="btn btn-secondary flex-fill text-nowrap d-inline-flex align-items-center justify-content-center gap-2"
          onClick={() => account.disconnect()}
        >
          <LinkOffIcon style={BUTTON_ICON_STYLE} />
          {t("syncDisconnect")}
        </button>
      </div>

      {error && <ErrorAlert>{error}</ErrorAlert>}
    </div>
  );
}
