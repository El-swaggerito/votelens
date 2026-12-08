import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dashboard and register pages are static mock-ups (made-up "verified"
  // statuses, local sign-in that stores passwords in plain text). Keep them out
  // of reach until they are rebuilt on real data; the code stays in the repo.
  async redirects() {
    return [
      { source: "/register", destination: "/follow", permanent: false },
      { source: "/dashboard", destination: "/follow", permanent: false },
      { source: "/dashboard/:path*", destination: "/follow", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
