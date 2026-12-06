export default {
  devIndicators: false,
  outputFileTracingIncludes: { "/api/chapter/*": ["./data/*.json"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};
