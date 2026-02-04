export const HeadersEditor = ({ headers, onChange }) => {
  const updateHeader = (index, field, value) => {
    const next = headers.map((header, idx) =>
      idx === index ? { ...header, [field]: value } : header
    );
    onChange(next);
  };

  const addHeader = () => {
    onChange([...headers, { key: "", value: "" }]);
  };

  const removeHeader = (index) => {
    const next = headers.filter((_, idx) => idx !== index);
    onChange(next.length ? next : [{ key: "", value: "" }]);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>Headers</h3>
        <button type="button" className="ghost-button" onClick={addHeader}>
          + Add Header
        </button>
      </div>
      <div className="headers-grid">
        {headers.map((header, index) => (
          <div key={`header-${index}`} className="header-row">
            <input
              type="text"
              placeholder="Header"
              value={header.key}
              onChange={(event) => updateHeader(index, "key", event.target.value)}
              aria-label={`Header name ${index + 1}`}
            />
            <input
              type="text"
              placeholder="Value"
              value={header.value}
              onChange={(event) => updateHeader(index, "value", event.target.value)}
              aria-label={`Header value ${index + 1}`}
            />
            <button
              type="button"
              className="ghost-button"
              onClick={() => removeHeader(index)}
              aria-label={`Remove header ${index + 1}`}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
