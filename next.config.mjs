export default {
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/chapter/*": ["./data/*.json", "./data/tanzil-uthmani.txt"],
    "/api/recitation-text/*": ["./data/tanzil-uthmani.txt", "./data/translations/bengali-zakaria.json"],
    "/[[...path]]": ["./data/translations/bengali-zakaria.json", "./data/1.json", "./data/tanzil-uthmani.txt"],
  },
};
