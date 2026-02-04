const FAST_THRESHOLD_MS = 800;
const SLOW_THRESHOLD_MS = 2000;

const hostingPatterns = ["onrender.com", "railway.app", "fly.dev"];

const normalizeHeaderMap = (headers) => {
  const map = {};
  headers.forEach(([key, value]) => {
    map[key.toLowerCase()] = value;
  });
  return map;
};

const inferContentTypeMismatch = ({ contentType, bodyText }) => {
  if (!contentType || !bodyText) {
    return false;
  }
  const trimmed = bodyText.trim();
  if (!trimmed) {
    return false;
  }
  if (contentType.includes("application/json")) {
    return !trimmed.startsWith("{") && !trimmed.startsWith("[");
  }
  if (contentType.includes("text/html")) {
    return !trimmed.startsWith("<");
  }
  return false;
};

export const diagnoseResponse = ({
  status,
  responseTime,
  headers,
  bodyText,
  errorType,
  url,
  baselineAverage,
  baselineMultiplier,
  isRootEndpoint
}) => {
  const rules = [];
  const fixes = [];
  const headerMap = normalizeHeaderMap(headers || []);
  const contentType = headerMap["content-type"] || "";
  const hasBody = bodyText !== null && bodyText !== undefined && bodyText.trim().length > 0;
  let hostname = "";
  if (url) {
    try {
      hostname = new URL(url).hostname;
    } catch (error) {
      hostname = "";
    }
  }
  const hasHostingHint = hostingPatterns.some((pattern) => hostname.includes(pattern));

  if (errorType) {
    rules.push(`Request failed due to ${errorType}.`);
    fixes.push("Check network connectivity and endpoint reachability.");
    if (errorType === "timeout") {
      fixes.push("Increase server timeout or optimize the endpoint for faster responses.");
    }
    if (errorType === "cors") {
      fixes.push("Enable CORS on the server or use a proxy that adds proper CORS headers.");
    }
    return {
      health: "red",
      summary: "Not working",
      rules,
      fixes,
      risk: "high"
    };
  }

  if (!status) {
    rules.push("No HTTP status code was returned.");
    fixes.push("Ensure the endpoint responds with a valid HTTP status code.");
    return {
      health: "red",
      summary: "Not working",
      rules,
      fixes,
      risk: "high"
    };
  }

  if (status >= 400) {
    rules.push(`Received error status code ${status}.`);
    if (status === 401 || status === 403) {
      fixes.push("Verify authentication headers or API keys.");
    } else if (status === 404) {
      fixes.push("Confirm the URL path and environment base URL are correct.");
    } else if (status === 429) {
      fixes.push("Reduce request rate or add retry/backoff handling.");
    } else if (status >= 500) {
      fixes.push("Check server logs and upstream dependencies for failures.");
    } else {
      fixes.push("Validate request payload, headers, and required parameters.");
    }
    return {
      health: "red",
      summary: "Not working",
      rules,
      fixes,
      risk: "high"
    };
  }

  if (responseTime > SLOW_THRESHOLD_MS) {
    rules.push(`Slow response time detected (${responseTime} ms).`);
  }

  if (baselineAverage && baselineMultiplier >= 2) {
    rules.push(
      `Latency spike detected. Current is ${baselineMultiplier.toFixed(
        1
      )}× the baseline average (${baselineAverage} ms).`
    );
  }

  if (hasHostingHint) {
    rules.push("Free-tier hosting detected. Cold starts expected.");
    fixes.push("Warm the service or upgrade hosting tier to reduce cold starts.");
  }

  if (isRootEndpoint) {
    rules.push("Try testing a specific business endpoint for accurate health.");
  }

  if (!contentType) {
    rules.push("Missing content-type response header.");
  }

  if (!hasBody && status !== 204) {
    rules.push("Response body is empty.");
  }

  if (inferContentTypeMismatch({ contentType, bodyText })) {
    rules.push("Response body does not match declared content-type.");
  }

  if (rules.length > 0) {
    fixes.push("Inspect server response headers and ensure they match the actual payload.");
    if (responseTime > SLOW_THRESHOLD_MS) {
      fixes.push("Profile the endpoint for database or network bottlenecks.");
    }
    return {
      health: "orange",
      summary: "Working but risky",
      rules,
      fixes,
      risk: "moderate"
    };
  }

  if (responseTime > FAST_THRESHOLD_MS) {
    rules.push(`Response time is moderate (${responseTime} ms).`);
    fixes.push("Monitor latency and consider caching or optimization.");
    return {
      health: "orange",
      summary: "Working but risky",
      rules,
      fixes,
      risk: "moderate"
    };
  }

  return {
    health: "green",
    summary: "Working",
    rules: ["Healthy response with fast latency."],
    fixes: [],
    risk: "low"
  };
};
