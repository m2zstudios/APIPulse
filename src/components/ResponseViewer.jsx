import { StatusBadge } from "./StatusBadge";

const formatHeaders = (headers) =>
  headers.map(([key, value]) => `${key}: ${value}`).join("\n");

export const ResponseViewer = ({
  response,
  diagnostics,
  onCopyBody,
  onCopyHeaders,
  onExportReport
}) => {
  if (!response) {
    return (
      <div className="card empty-state">
        <h3>Response</h3>
        <p>Send a request to see response diagnostics here.</p>
      </div>
    );
  }

  return (
    <div className="card response-viewer">
      <div className="card-header">
        <div>
          <h3>Response</h3>
          <div className="response-meta">
            <span>Status: {response.status || "—"}</span>
            <span>Time: {response.responseTime} ms</span>
          </div>
        </div>
        <div className="response-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={onExportReport}
            disabled={!diagnostics}
          >
            Export report
          </button>
          <StatusBadge health={diagnostics?.health} summary={diagnostics?.summary} />
        </div>
      </div>

      <div className="response-section">
        <div className="section-header">
          <h4>Diagnostics</h4>
        </div>
        <div className="diagnostics">
          <div>
            <h5>Why this happened</h5>
            <ul>
              {diagnostics?.rules?.map((rule, index) => (
                <li key={`rule-${index}`}>{rule}</li>
              ))}
            </ul>
          </div>
          {diagnostics?.fixes?.length ? (
            <div>
              <h5>Common fixes</h5>
              <ul>
                {diagnostics.fixes.map((fix, index) => (
                  <li key={`fix-${index}`}>{fix}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <div className="response-section">
        <div className="section-header">
          <h4>Headers</h4>
          <button type="button" className="ghost-button" onClick={onCopyHeaders}>
            Copy headers
          </button>
        </div>
        <textarea
          readOnly
          value={formatHeaders(response.headers)}
          rows={6}
        />
      </div>

      <div className="response-section">
        <div className="section-header">
          <h4>Body</h4>
          <button type="button" className="ghost-button" onClick={onCopyBody}>
            Copy body
          </button>
        </div>
        <textarea readOnly value={response.bodyText || ""} rows={10} />
      </div>
    </div>
  );
};
