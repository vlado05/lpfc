export async function onRequest() {
  const url = "https://aviationweather.gov/api/data/metar?ids=LBPD&format=json&hours=3";

  try {
    const response = await fetch(url, {
      headers: {
        "Accept": "application/json",
        "User-Agent": "YumerskiDashboard/1.1"
      }
    });

    if (!response.ok) {
      return Response.json({ error: "METAR service unavailable", status: response.status }, {
        status: 502,
        headers: { "Cache-Control": "no-store" }
      });
    }

    // The Aviation Weather API returns a JSON envelope with an entries array.
    // Accept a plain array as well, in case the provider changes the response format.
    const payload = await response.json();
    const reports = Array.isArray(payload) ? payload :
      Array.isArray(payload.entries) ? payload.entries : [];

    const report = reports
      .filter(item => item.icaoId === "LBPD" && Number.isFinite(item.temp) && Number.isFinite(item.obsTime))
      .sort((a, b) => b.obsTime - a.obsTime)[0];

    if (!report) {
      return Response.json({ error: "No recent observation for LBPD" }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const ageSeconds = Math.floor(Date.now() / 1000) - report.obsTime;
    if (ageSeconds < -300 || ageSeconds > 3 * 60 * 60) {
      return Response.json({ error: "LBPD observation is stale", ageSeconds }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    return Response.json({
      station: "LBPD",
      temperature: report.temp,
      observedAt: new Date(report.obsTime * 1000).toISOString(),
      ageMinutes: Math.max(0, Math.round(ageSeconds / 60))
    }, {
      headers: { "Cache-Control": "public, max-age=120" }
    });
  } catch {
    return Response.json({ error: "Unable to retrieve METAR" }, {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
