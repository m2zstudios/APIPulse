import { useMemo, useRef, useState } from "react";
import { HeadersEditor } from "./components/HeadersEditor";
import { RequestForm } from "./components/RequestForm";
import { ResponseViewer } from "./components/ResponseViewer";
import { diagnoseResponse } from "./utils/diagnoseResponse";
import { createRequestTimer } from "./utils/requestTimer";
import "./index.css";

const DEFAULT_HEADERS = [{ key: "", value: "" }];
const REQUEST_TIMEOUT_MS = 10000;
const BASELINE_SAMPLE_SIZE = 5;

const buildHeaders = (headers, bodyFormat) => {
  const headerMap = {};
  headers.forEach(({ key, value }) => {
    if (key.trim()) {
      headerMap[key.trim()] = value.trim();
    }
  });
  if (bodyFormat === "json" && !headerMap["Content-Type"]) {
    headerMap["Content-Type"] = "application/json";
  }
  return headerMap;
};

const toHeaderEntries = (headers) =>
  Array.from(headers.entries()).map(([key, value]) => [key, value]);

const toBodyPayload = (body, bodyFormat) => {
  if (!body) {
    return { payload: null };
  }
  if (bodyFormat === "json") {
    try {
      const parsed = JSON.parse(body);
      return { payload: JSON.stringify(parsed, null, 2) };
    } catch (error) {
      return { payload: null, error: "Invalid JSON body." };
    }
  }
  return { payload: body };
};

export default function App() {
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState("GET");
  const [headers, setHeaders] = useState(DEFAULT_HEADERS);
  const [body, setBody] = useState("");
  const [bodyFormat, setBodyFormat] = useState("json");
  const [response, setResponse] = useState(null);
  const [diagnostics, setDiagnostics] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const baselineRef = useRef({});

  const normalizedHeaders = useMemo(
    () => buildHeaders(headers, bodyFormat),
    [headers, bodyFormat]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSending(true);
    setErrorMessage("");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const stopTimer = createRequestTimer();

    try {
      const { payload, error } =
        method === "GET" || method === "DELETE"
          ? { payload: null }
          : toBodyPayload(body, bodyFormat);

      if (error) {
        setErrorMessage(error);
        setIsSending(false);
        clearTimeout(timeoutId);
        return;
      }

      const fetchOptions = {
        method,
        headers: normalizedHeaders,
        signal: controller.signal
      };

      if (payload !== null) {
        fetchOptions.body = payload;
      }

      const result = await fetch(url, fetchOptions);
      const responseTime = stopTimer();
      const baselineSamples = baselineRef.current[url] || [];
      const baselineAverage =
        baselineSamples.length > 0
          ? Math.round(
              baselineSamples.reduce((total, time) => total + time, 0) /
                baselineSamples.length
            )
          : null;
      const baselineMultiplier = baselineAverage
        ? responseTime / baselineAverage
        : 0;
      const responseHeaders = toHeaderEntries(result.headers);
      const contentType = result.headers.get("content-type") || "";
      let bodyText = "";
      let isRootEndpoint = false;

      try {
        const parsedUrl = new URL(url);
        isRootEndpoint = parsedUrl.pathname === "/" || parsedUrl.pathname === "";
      } catch (error) {
        isRootEndpoint = false;
      }

      if (contentType.includes("application/json")) {
        const json = await result.json();
        bodyText = JSON.stringify(json, null, 2);
      } else {
        bodyText = await result.text();
      }

      const responseData = {
        status: result.status,
        responseTime,
        headers: responseHeaders,
        bodyText
      };

      setResponse(responseData);
      const nextDiagnostics = diagnoseResponse({
        status: responseData.status,
        responseTime: responseData.responseTime,
        headers: responseData.headers,
        bodyText: responseData.bodyText,
        url,
        baselineAverage,
        baselineMultiplier,
        isRootEndpoint
      });
      setDiagnostics(nextDiagnostics);

      const nextSamples = [...baselineSamples, responseTime].slice(
        -BASELINE_SAMPLE_SIZE
      );
      baselineRef.current = { ...baselineRef.current, [url]: nextSamples };
    } catch (error) {
      const responseTime = stopTimer();
      let errorType = "network";
      if (error.name === "AbortError") {
        errorType = "timeout";
      } else if (error.message && error.message.includes("Failed to fetch")) {
        errorType = "cors";
      }
      setResponse({
        status: null,
        responseTime,
        headers: [],
        bodyText: ""
      });
      setDiagnostics(
        diagnoseResponse({
          status: null,
          responseTime,
          headers: [],
          bodyText: "",
          errorType,
          url
        })
      );
      setErrorMessage(
        errorType === "timeout"
          ? "Request timed out."
          : "Network or CORS error occurred."
      );
    } finally {
      clearTimeout(timeoutId);
      setIsSending(false);
    }
  };

  const handleCopy = async (content) => {
    if (!content) {
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      setErrorMessage("Unable to copy to clipboard.");
    }
  };

  const handleExportReport = () => {
    if (!response || !diagnostics) {
      return;
    }
    const report = {
      url,
      status: diagnostics.health,
      latency: response.responseTime,
      risk: diagnostics.risk,
      suggested_fix: diagnostics.fixes?.[0] || ""
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json"
    });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = "api-pulse-report.json";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Developer Tool</p>
          <h1>API Pulse</h1>
          <p className="subtitle">
            Test endpoints, measure response health, and catch risky responses
            before they cause incidents.
          </p>
        </div>
        <div className="hero-card">
          <div className="hero-stat">
            <span>Health System</span>
            <strong>Green · Orange · Red</strong>
          </div>
          <div className="hero-stat">
            <span>Diagnostics</span>
            <strong>Rules-based fixes</strong>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="panel">
          <RequestForm
            url={url}
            method={method}
            body={body}
            bodyFormat={bodyFormat}
            isSending={isSending}
            onUrlChange={setUrl}
            onMethodChange={setMethod}
            onBodyChange={setBody}
            onBodyFormatChange={setBodyFormat}
            onSubmit={handleSubmit}
          />
          <HeadersEditor headers={headers} onChange={setHeaders} />
        </section>
        <section className="panel">
          {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
          <ResponseViewer
            response={response}
            diagnostics={diagnostics}
            onCopyBody={() => handleCopy(response?.bodyText || "")}
            onCopyHeaders={() =>
              handleCopy(
                response
                  ? response.headers
                      .map(([key, value]) => `${key}: ${value}`)
                      .join("\n")
                  : ""
              )
            }
            onExportReport={handleExportReport}
          />
        </section>
      </main>
    </div>
  );
}
