export async function onRequest() {
  const url = "https://aviationweather.gov/api/data/metar?ids=LBPD&format=json&hours=6";

  try {
    const response = await fetch(url, {
      headers: {
        "Accept": "application/json",
        "User-Agent": "YumerskiDashboard/1.0"
      },
      cf: { cacheTtl: 300, cacheEverything: true }
    });

    if (!response.ok) {
      return Response.json({ error: "METAR service unavailable" }, {
        status: 502,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const reports = await response.json();
    const report = Array.isArray(reports)
      ? reports.find(item => item.icaoId === "LBPD" && Number.isFinite(item.temp))
      : null;

    if (!report) {
      return Response.json({ error: "No recent observation for LBPD" }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    return Response.json({
      station: "LBPD",
      temperature: report.temp,
      observedAt: report.obsTime ? new Date(report.obsTime * 1000).toISOString() : null
    }, {
      headers: {
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch {
    return Response.json({ error: "Unable to retrieve METAR" }, {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
