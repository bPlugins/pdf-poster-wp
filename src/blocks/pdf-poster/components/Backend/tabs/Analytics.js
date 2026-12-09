import { PanelBody, Spinner } from "@wordpress/components";
import { useSelect } from "@wordpress/data";
import { useEffect, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import apiFetch from "@wordpress/api-fetch";
import { PDFIcon } from "../../../../../icons/PDF";
import { PanelNewBadge } from "../../../../../Components/NewBadge";
import { PRICING_URL } from "../../../utils";

/** Analytics panel: today's views and downloads for this document. */
const Analytics = ({ attributes }) => {
  const { file = '' } = attributes || {};

  const { postId, postType } = useSelect((select) => {
    const editor = select("core/editor");
    return {
      postId: editor?.getCurrentPostId?.() || 0,
      postType: editor?.getCurrentPostType?.() || "",
    };
  }, []);

  const isPoster = postType === "pdfposter" && !!postId;

  const canQuery = isPoster || !!file;

  const [state, setState] = useState({ loading: false, loaded: false, data: null, error: false });

  useEffect(() => {
    if (!canQuery) return;

    let alive = true;
    setState((s) => ({ ...s, loading: true }));

    apiFetch({
      path: "/pdfp/v1/ajax",
      method: "POST",
      data: isPoster
        ? { model: "Analytics", method: "totals", post: postId }
        : { model: "Analytics", method: "totals", file },
    })
      .then((data) => {
        if (alive) setState({ loading: false, loaded: true, data, error: false });
      })
      .catch(() => {
        if (alive) setState({ loading: false, loaded: true, data: null, error: true });
      });

    return () => {
      alive = false;
    };
  }, [canQuery, isPoster, postId, file]);

  const { loading, loaded, data, error } = state;
  const fmt = (n) => Number(n || 0).toLocaleString();

  return (
    <PanelBody
      className="bPlPanelBody"
      title={
        <div className="pdfp-panel-icon">
          {PDFIcon} {__("Analytics", "pdf-poster")}{' '}
          <PanelNewBadge />
        </div>
      }
      initialOpen={false}
    >
      {!canQuery && (
        <p className="pdfp-analytics-note">
          {__("Choose a PDF first \u2014 views and downloads appear here once the document has been embedded and read.", "pdf-poster")}
        </p>
      )}

      {canQuery && loading && !loaded && (
        <p className="pdfp-analytics-note">
          <Spinner /> {__("Loading\u2026", "pdf-poster")}
        </p>
      )}

      {canQuery && loaded && error && (
        <p className="pdfp-analytics-note">{__("Could not load the numbers just now. Reload the editor to try again.", "pdf-poster")}</p>
      )}

      {canQuery && loaded && !error && (
        <>
          <div className="pdfp-analytics-grid">
            <div className="pdfp-analytics-stat">
              <span className="pdfp-analytics-label">
                {__("Views today", "pdf-poster")}
              </span>
              <span className="pdfp-analytics-value">{fmt(data?.today?.views)}</span>
            </div>
            <div className="pdfp-analytics-stat">
              <span className="pdfp-analytics-label">
                {__("Downloads today", "pdf-poster")}
              </span>
              <span className="pdfp-analytics-value">{fmt(data?.today?.downloads)}</span>
            </div>
          </div>

          {data?.countingSince && <p className="pdfp-analytics-note">{data.countingSince}</p>}
          <p className="pdfp-analytics-note">
            {data?.keepHistory
              ? __(
                  "Earlier days are kept in your own database (Settings › Analytics). PDF Poster Pro adds history reports: 7, 30 and 90 day charts, top documents and CSV export.",
                  "pdf-poster"
                )
              : __(
                  "PDF Poster Pro adds history from the day you install it: 7, 30 and 90 day charts, top documents and CSV export. To keep earlier days for it, turn on \"Keep Earlier Days for PDF Poster Pro\" in Settings › Analytics.",
                  "pdf-poster"
                )}{" "}
            {data?.settingsUrl && <a href={data.settingsUrl}>{__("Analytics settings", "pdf-poster")}</a>}
          </p>
          <p className="pdfp-analytics-note">
            <a href={PRICING_URL} target="_blank" rel="noopener noreferrer">
              {__("See what PDF Poster Pro adds", "pdf-poster")}
            </a>
          </p>

          {data?.tracking === false && (
            <p className="pdfp-analytics-note pdfp-analytics-off">
              {__("Counting is switched off for this site, so these numbers are not updating.", "pdf-poster")}
            </p>
          )}
        </>
      )}
    </PanelBody>
  );
};

export default Analytics;
