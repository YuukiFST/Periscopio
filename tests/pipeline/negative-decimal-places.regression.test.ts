import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { categoryDataSchema } from "../../src/data/schema.ts";
import { editRecordedSnapshot, loadRecordedRoutes } from "./recorded-eyejoker-server.ts";
import { runUpdateCli } from "./run-update-cli.ts";

test("regression: a keyboard field with decimalPlaces -2 is published with 0 decimals, instead of refusing the Atualização", async () => {
  const outDir = await mkdtemp(join(tmpdir(), "eyejoker-update-"));
  onTestFinished(() => rm(outDir, { recursive: true, force: true }));
  const routes = await loadRecordedRoutes();
  editRecordedSnapshot(routes, "keyboard", (snapshot) => {
    const realPerformance = snapshot.data.detailColumns.bench.find(
      (field) => field.field === "realPerformance",
    );
    if (!realPerformance) throw new Error("no recorded realPerformance field");
    realPerformance.decimalPlaces = -2;
  });

  const run = await runUpdateCli(routes, outDir, null);

  expect(run.stderr).toBe("");
  expect(run.exitCode).toBe(0);
  const keyboard = categoryDataSchema.parse(
    JSON.parse(await readFile(join(outDir, "data/teclado.json"), "utf8")),
  );
  expect(keyboard.fields.find((field) => field.key === "realPerformance")).toMatchObject({
    type: "number",
    decimals: 0,
  });
});
