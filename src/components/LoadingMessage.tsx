import { t } from "@/lib/i18n";
import Spinner from "./Spinner";

/** "Loading…", in place of a list or a tool on its way. */
export default function LoadingMessage() {
  return (
    <div className="d-flex align-items-center justify-content-center gap-2 py-4 text-body-secondary">
      <Spinner />
      {t("statusLoading")}
    </div>
  );
}
