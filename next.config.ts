import os from "node:os";
import type { NextConfig } from "next";

function getLocalLanHosts(): string[] {
  const hosts = new Set<string>(["localhost", "127.0.0.1"]);
  try {
    const nets = os.networkInterfaces();
    for (const entries of Object.values(nets)) {
      for (const net of entries ?? []) {
        if (net.family === "IPv4" && !net.internal && net.address) {
          hosts.add(net.address);
        }
      }
    }
  } catch {
    // ignore network enumeration errors
  }
  hosts.add("*.trycloudflare.com");
  hosts.add("*.ngrok-free.app");
  hosts.add("*.ngrok.io");
  hosts.add("*.loca.lt");
  hosts.add("*.devtunnels.ms");
  return Array.from(hosts);
}

const nextConfig: NextConfig = {
  allowedDevOrigins: getLocalLanHosts(),
  devIndicators: {
    position: "bottom-right",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
