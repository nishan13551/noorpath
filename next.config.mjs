export default {
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/chapter/*": ["./data/*.json", "./data/tanzil-uthmani.txt"],
    "/[[...path]]": ["./data/translations/bengali-zakaria.json"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};
