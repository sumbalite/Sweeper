import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const image = async name => "data:image/jpeg;base64," + (await readFile(new URL(`public/seed/${name}.jpg`, root))).toString("base64");
async function analyze(body) {
  const response = await fetch("http://localhost:3100/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json", cookie: "locale=en" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(180000),
  });
  const result = await response.json();
  if (!response.ok || result.source !== "ai") throw new Error(`AI analysis failed: ${JSON.stringify(result)}`);
  return result;
}
const results = { spots: {}, cleanups: {} };
for (let i = 1; i <= 9; i++) {
  const result = await analyze({ kind: "spot", image: await image(`s${i}`) });
  results.spots[`s${i}`] = result;
  console.log(`s${i}: ${result.provider} ${result.data.wasteTypes.join(", ")}`);
}
for (const i of [4, 7, 9]) {
  const result = await analyze({ kind: "cleanup", before: await image(`s${i}`), after: await image(`s${i}-after`) });
  results.cleanups[`s${i}`] = result;
  console.log(`s${i} cleanup: ${result.provider}, cleaned=${result.data.cleaned}`);
}
// Visual review: the model's notes do not identify metal at s3 or hazardous
// material at s8. The s4 comparison also does not establish metal removal.
for (const [id, type] of [["s3", "metal"], ["s8", "hazardous"]]) {
  const spot = results.spots[id].data;
  spot.wasteTypes = spot.wasteTypes.filter(t => t !== type);
  spot.disposal = spot.disposal.filter(d => d.type !== type);
}
const s4 = results.cleanups.s4.data;
delete s4.breakdown.metal;
s4.collectedKg = Math.round(Object.values(s4.breakdown).reduce((a, b) => a + b, 0) * 10) / 10;
await writeFile(new URL("src/data/seed-analysis.json", root), JSON.stringify(results, null, 2) + "\n");
