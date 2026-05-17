import { CliResponseResult } from "../request/CliResponse";
import { CliRouteSummary } from "../router/route-types";

export type CliOutputFormat = "json" | "pretty" | "silent" | "raw" | "table";

export function renderCliResponse(response: CliResponseResult, format: CliOutputFormat = "pretty"): string {
  if (format === "silent") {
    return "";
  }

  if (format === "json") {
    return JSON.stringify(response, null, 2);
  }

  if (format === "raw") {
    if (typeof response.data === "string") {
      return response.data;
    }

    return response.data === undefined ? "" : JSON.stringify(response.data);
  }

  if (format === "table") {
    return renderTable([response]);
  }

  if (response.ok) {
    return response.data === undefined ? response.status : JSON.stringify(response.data, null, 2);
  }

  return `${response.status}: ${response.error?.message ?? "Command failed."}`;
}

export function renderRouteList(routes: CliRouteSummary[], format: CliOutputFormat = "pretty"): string {
  if (format === "silent") {
    return "";
  }

  if (format === "json" || format === "raw") {
    return JSON.stringify(routes, null, 2);
  }

  return renderTable(
    routes.map((route) => ({
      id: route.id,
      path: route.path,
      summary: route.meta.summary ?? "",
    }))
  );
}

function renderTable(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) {
    return "";
  }

  const headers = Object.keys(rows[0]);
  const widths = headers.map((header) =>
    Math.max(header.length, ...rows.map((row) => String(row[header] ?? "").length))
  );
  const headerLine = headers.map((header, index) => header.padEnd(widths[index])).join("  ");
  const dividerLine = widths.map((width) => "-".repeat(width)).join("  ");
  const bodyLines = rows.map((row) =>
    headers.map((header, index) => String(row[header] ?? "").padEnd(widths[index])).join("  ")
  );

  return [headerLine, dividerLine, ...bodyLines].join("\n");
}
