export async function onRequest() {
  const url = "https://m.sinoptik.bg/plovdiv-bulgaria-100728193";

  try {
    const response = await fetch(url, {
      headers: {
        "Accept": "text/html,application/xhtml+xml",
        "User-Agent": "Mozilla/5.0 (compatible; YumerskiDashboard/1.2)"
      },
      redirect: "follow"
    });

    if (!response.ok) {
      return Response.json({ error: "Sinoptik unavailable", status: response.status }, {
        status: 502,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const html = await response.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&deg;|&#176;|&#xB0;/gi, "°")
      .replace(/&minus;|&#8722;/gi, "-")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ");

    // On the current-conditions line, Sinoptik shows the actual temperature
    // immediately before "Усеща се". Capture the first value, not the feels-like value.
    const match = text.match(/(-?\d{1,2}(?:[.,]\d+)?)\s*°\s*C?\s*Усеща\s*се\s*:/i);
    if (!match) {
      return Response.json({ error: "Current temperature not found on Sinoptik" }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const temperature = Number(match[1].replace(",", "."));
    if (!Number.isFinite(temperature)) {
      return Response.json({ error: "Invalid temperature from Sinoptik" }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    return Response.json({
      station: "Sinoptik Пловдив",
      temperature,
      fetchedAt: new Date().toISOString()
    }, {
      headers: { "Cache-Control": "public, max-age=180" }
    });
  } catch {
    return Response.json({ error: "Unable to retrieve Sinoptik data" }, {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
