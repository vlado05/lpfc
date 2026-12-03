function textFromElement(html, className) {
  const pattern = new RegExp(
    \`<([a-z0-9]+)\\b[^>]*class=["'][^"']*\\b\${className}\\b[^"']*["'][^>]*>([\\s\\S]*?)<\\/\\1>\`,
    "i"
  );
  const match = html.match(pattern);
  return match ? match[2].replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&deg;/g, "°").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : null;
}

function iconFor(condition) {
  const value = (condition || "").toLocaleLowerCase("bg");
  if (/гръмот|буря/.test(value)) return "⛈️";
  if (/сняг|снеж/.test(value)) return "❄️";
  if (/дъжд|валеж|ръмеж/.test(value)) return "🌧️";
  if (/мъгла/.test(value)) return "🌫️";
  if (/облач/.test(value)) return "☁️";
  if (/ясно|слънч/.test(value)) return "☀️";
  return "🌡️";
}

export async function onRequestGet() {
  const url = "https://m.sinoptik.bg/plovdiv-bulgaria-100728193";
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Home Assistant (BG Vremeto)",
        "Accept": "text/html,application/xhtml+xml"
      }
    });
    if (!response.ok) {
      return Response.json({ error: "Sinoptik returned HTTP " + response.status }, { status: 502 });
    }

    const html = await response.text();
    const temperatureText = textFromElement(html, "wfCurrentTemp");
    const feelsMatch = html.match(/class=["'][^"']*\bwfCurrentFeelTemp\b[^"']*["'][^>]*>[\s\S]*?<span\b[^>]*>([\s\S]*?)<\/span>/i);
    const conditionMatch = html.match(/class=["'][^"']*\bwfCurrentWindContainer\b[^"']*["'][^>]*>[\s\S]*?<strong\b[^>]*>([\s\S]*?)<\/strong>/i);
    const condition = conditionMatch ? conditionMatch[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : null;

    const temperatureMatch = temperatureText ? temperatureText.replace(",", ".").match(/-?\d+(?:\.\d+)?/) : null;
    const feelsText = feelsMatch ? feelsMatch[1].replace(/<[^>]*>/g, "").replace(",", ".") : "";
    const feelsMatchNumber = feelsText.match(/-?\d+(?:\.\d+)?/);
    const temperature = temperatureMatch ? Number(temperatureMatch[0]) : NaN;
    const feels = feelsMatchNumber ? Number(feelsMatchNumber[0]) : NaN;

    if (!Number.isFinite(temperature) || !condition) {
      return Response.json({ error: "Could not parse current weather from Sinoptik" }, { status: 502 });
    }

    return Response.json({
      city: "Пловдив",
      temperature,
      feelsLike: Number.isFinite(feels) ? feels : null,
      condition,
      icon: iconFor(condition),
      source: "Sinoptik",
      fetchedAt: new Date().toISOString()
    }, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" }
    });
  } catch (error) {
    return Response.json({ error: "Sinoptik request failed" }, { status: 502 });
  }
}
