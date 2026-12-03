export async function onRequest() {
  const url = "https://m.sinoptik.bg/plovdiv-bulgaria-100728193";

  try {
    const response = await fetch(url, {
      headers: {
        "Accept": "text/html,application/xhtml+xml",
        "User-Agent": "Mozilla/5.0 (compatible; YumerskiDashboard/1.0)"
      }
    });

    if (!response.ok) {
      return Response.json({ error: "Sinoptik unavailable", status: response.status }, {
        status: 502,
        headers: { "Cache-Control": "no-store" }
      });
    }

    let html = await response.text();

    // Remove scripts and styles so temperatures in page code are not matched.
    const text = html
      .replace(/<script[\\s\\S]*?<\\/script>/gi, " ")
      .replace(/<style[\\s\\S]*?<\\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&deg;|&#176;|&#xB0;/gi, "°")
      .replace(/&nbsp;/gi, " ")
      .replace(/&minus;/gi, "-")
      .replace(/\\s+/g, " ");

    // The first Celsius value in the current-conditions section is the live temperature.
    const match = text.match(/(-?\\d{1,2}(?:[.,]\\d+)?)\\s*°\\s*C/i);

    if (!match) {
      return Response.json({ error: "No current temperature found on Sinoptik" }, {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const temperature = Number(match[1].replace(",", "."));

    return Response.json({
      station: "Sinoptik Plovdiv",
      temperature,
      source: url,
      observedAt: null
    }, {
      headers: { "Cache-Control": "public, max-age=180" }
    });
  } catch {
    return Response.json({ error: "Unable to retrieve Sinoptik temperature" }, {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }
}
