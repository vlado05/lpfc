export async function onRequestGet() {
  const url = "https://m.sinoptik.bg/plovdiv-bulgaria-100728193";

  try {
    const upstream = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; YumerskiDashboard/2.0)",
        "Accept": "text/html,application/xhtml+xml"
      },
      cf: { cacheTtl: 900, cacheEverything: true }
    });

    if (!upstream.ok) {
      return json({ error: "Sinoptik returned HTTP " + upstream.status }, 502);
    }

    const html = await upstream.text();
    const temperatureText = textOf(findElement(html, "wfCurrentTemp"));
    const feelsBlock = findElement(html, "wfCurrentFeelTemp");
    const feelsText = textOf(feelsBlock ? (feelsBlock.match(/<span\\b[^>]*>([\\s\\S]*?)<\\/span>/i)?.[1] || feelsBlock) : "");
    const conditionBlock = findElement(html, "wfCurrentWindContainer");
    const conditionText = textOf(conditionBlock?.match(/<strong\\b[^>]*>([\\s\\S]*?)<\\/strong>/i)?.[1] || "");
    const temperature = numberFrom(temperatureText);
    const feelsLike = numberFrom(feelsText);

    if (temperature === null) {
      return json({ error: "Could not read current temperature from Sinoptik" }, 502);
    }

    return json({
      city: "Пловдив",
      temperature,
      feels_like: feelsLike,
      condition: conditionText || "Променливо",
      updated_at: new Date().toISOString()
    }, 200, {
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=60"
    });
  } catch (error) {
    return json({ error: "Weather source unavailable" }, 502);
  }
}

function findElement(html, className) {
  const safe = className.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&");
  const match = html.match(new RegExp(
    "<([a-z0-9]+)\\\\b(?=[^>]*\\\\bclass=[\\\"'][^\\\"']*\\\\b" + safe +
    "\\\\b)[^>]*>([\\\\s\\\\S]*?)<\\\\/\\\\1>", "i"
  ));
  return match ? match[2] : "";
}

function textOf(value) {
  return decodeEntities(String(value || "")
    .replace(/<script[\\s\\S]*?<\\/script>/gi, " ")
    .replace(/<style[\\s\\S]*?<\\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\\s+/g, " ")
    .trim());
}

function numberFrom(value) {
  const match = String(value || "").match(/-?\\d+(?:[.,]\\d+)?/);
  return match ? Number(match[0].replace(",", ".")) : null;
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&deg;|&#176;/gi, "°")
    .replace(/&amp;/gi, "&")
    .replace(/&minus;/gi, "−")
    .replace(/&#(\\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function json(data, status, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      ...extraHeaders
    }
  });
}
