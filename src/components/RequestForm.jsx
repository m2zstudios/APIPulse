const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export const RequestForm = ({
  url,
  method,
  body,
  bodyFormat,
  isSending,
  onUrlChange,
  onMethodChange,
  onBodyChange,
  onBodyFormatChange,
  onSubmit
}) => {
  return (
    <form className="card" onSubmit={onSubmit}>
      <div className="form-row">
        <label htmlFor="endpoint-url">Endpoint URL</label>
        <input
          id="endpoint-url"
          type="url"
          placeholder="https://api.example.com/v1/health"
          value={url}
          onChange={(event) => onUrlChange(event.target.value)}
          required
        />
      </div>

      <div className="form-row split">
        <div>
          <label htmlFor="http-method">Method</label>
          <select
            id="http-method"
            value={method}
            onChange={(event) => onMethodChange(event.target.value)}
          >
            {METHODS.map((httpMethod) => (
              <option key={httpMethod} value={httpMethod}>
                {httpMethod}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="body-format">Body format</label>
          <select
            id="body-format"
            value={bodyFormat}
            onChange={(event) => onBodyFormatChange(event.target.value)}
            disabled={method === "GET" || method === "DELETE"}
          >
            <option value="json">JSON</option>
            <option value="text">Text</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <label htmlFor="request-body">Request Body</label>
        <textarea
          id="request-body"
          placeholder='{"status": "ok"}'
          value={body}
          onChange={(event) => onBodyChange(event.target.value)}
          rows={6}
          disabled={method === "GET" || method === "DELETE"}
        />
      </div>

      <button type="submit" className="primary-button" disabled={isSending}>
        {isSending ? "Sending..." : "Send Request"}
      </button>
    </form>
  );
};
