import type { NextConfig } from "next"

// Version hors ligne : export statique (dossier « out ») utilisé par Windows (Electron), Android (Capacitor) et le web installable.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
