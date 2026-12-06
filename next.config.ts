import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  devIndicators: false,
  allowedDevOrigins: [
    "ais-dev-zj4qyljpwrj5lmm7nnaoue-567115769745.us-east1.run.app",
    "ais-pre-zj4qyljpwrj5lmm7nnaoue-567115769745.us-east1.run.app",
    "*.us-east1.run.app",
    "*.run.app",
    "localhost",
    "127.0.0.1",
  ],
  images: { qualities: [68, 75] },
};

export default config;
