import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The old dashboard and register mock-ups (made-up "verified" statuses, a
  // local sign-in that stored passwords in plain text) were deleted. Old links
  // and bookmarks still land somewhere useful.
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
    ],
  },
};

export default nextConfig;
