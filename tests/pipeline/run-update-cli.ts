import { execFile } from "node:child_process";
import { join } from "node:path";
import { startRecordedEyejokerServer, type RecordedRoutes } from "./recorded-eyejoker-server.ts";

const updateCli = join(import.meta.dirname, "../../pipeline/update-data.ts");

export type CliRun = { exitCode: number; stdout: string; stderr: string; requestedPaths: string[] };

/** Runs `pipeline/update-data.ts` against the recorded Fonte, as `pnpm update-data` does. */
export async function runUpdateCli(
  routes: RecordedRoutes,
  outDir: string,
  stepSummaryPath: string | null,
): Promise<CliRun> {
  const server = await startRecordedEyejokerServer(routes);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    EYEJOKER_API_URL: server.apiUrl,
    EYEJOKER_CDN_URL: server.cdnUrl,
    FRANKFURTER_API_URL: server.frankfurterUrl,
    EYEJOKER_OUT_DIR: outDir,
  };
  if (stepSummaryPath) env.GITHUB_STEP_SUMMARY = stepSummaryPath;
  else delete env.GITHUB_STEP_SUMMARY;
  try {
    return await new Promise((resolve) => {
      execFile(process.execPath, [updateCli], { env }, (error, stdout, stderr) => {
        const exitCode = error ? (typeof error.code === "number" ? error.code : -1) : 0;
        resolve({ exitCode, stdout, stderr, requestedPaths: server.requestedPaths });
      });
    });
  } finally {
    await server.close();
  }
}
