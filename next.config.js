/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  agentRules: false,
  devIndicators: false,
  serverExternalPackages: ["better-sqlite3"],
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
