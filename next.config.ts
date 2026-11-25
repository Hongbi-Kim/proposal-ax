import { withWorkflow } from "workflow/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  serverExternalPackages: ["exceljs", "mammoth", "unpdf", "cfb", "kordoc"],
};

export default withWorkflow(nextConfig);
