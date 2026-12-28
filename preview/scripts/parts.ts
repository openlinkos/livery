import type { Served } from "./serve.ts";

/** Opens the page of all components and the page of each one, and says what is wrong there. */
export async function wrongParts(
  served: Served,
  id: string,
  names: string[],
): Promise<{ name: string; what: string }[]> {
  const context = await served.open(1440, "light");
  const page = await context.newPage();
  const wrong: { name: string; what: string }[] = [];
  let name = "all";
  page.on("pageerror", (error) => wrong.push({ name, what: error.message }));
  page.on("console", (message) => {
    if (message.type() === "error") wrong.push({ name, what: message.text() });
  });

  await page.goto(`${served.origin}/view/${id}/parts`);
  await page.locator("[data-part]").first().waitFor();
  const shown = await page
    .locator("[data-part]")
    .evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.part));

  for (name of names) {
    await page.goto(`${served.origin}/view/${id}/parts/${name}`);
    await page.locator("main").first().waitFor();
    const words = await page.locator("body").evaluate((body) => {
      const seen = body.querySelector("main, [role=dialog]")?.getBoundingClientRect();
      return { size: seen ? seen.width * seen.height : 0, html: body.innerHTML.length };
    });
    if (words.size < 100 || words.html < 60) wrong.push({ name, what: "nothing is seen" });
    if (!shown.includes(name) && (await page.locator(`[data-part="${name}"]`).count()) > 0)
      wrong.push({ name, what: "is not at /parts" });
  }
  await context.close();
  return wrong;
}
