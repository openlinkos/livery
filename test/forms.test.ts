import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { gather } from "../cli/src/gather.ts";
import { formsServed } from "./forms/app.ts";
import { lendPlaywright } from "./record/app.ts";

it("fills a form in until its button can be pressed, although the form does not say what it needs", async () => {
  const root = mkdtempSync(join(tmpdir(), "livery-forms-"));
  try {
    lendPlaywright(root);
    const { submits } = await formsServed(root, (url) =>
      gather(root, { url, source: [], style: [] }),
    );
    const came = Object.fromEntries(
      submits
        .filter((one) => one.width === 1440)
        .map((one) => [one.shape, one.why ?? (one.effect?.sends.join() || one.effect?.says)]),
    );
    expect(came).toEqual({
      "/plan": "POST /api/plan with name, pump",
      "/order": "POST /api/order with pump, words",
      "/role": "POST /api/role with role",
      "/rule": "POST /api/rule with name, pump, who",
      "/agent": "POST /api/agent with name",
      "/copy": "POST /api/copy with folder, words",
      "/draft": ["North pump"],
      "/team": "POST /api/team with person",
      "/found":
        '"Send" stays switched off. GET /api/found/users was kept from the server, so what it brings is not there',
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 180_000);
