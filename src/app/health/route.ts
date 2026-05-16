import { runtimeConfig } from "@/config/runtimeConfig";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    ok: true,
    app: "2dfighter",
    environment: runtimeConfig.appEnvironment,
    deployTarget: runtimeConfig.deployTarget,
    buildLabel: runtimeConfig.buildLabel,
  });
}
