// Kept apart from the prayer-time code so saved settings do not pull it into every page.
/** Division cities of Bangladesh, for sehri and iftar times. */
export const cities = [
  { id: "dhaka", bn: "ঢাকা", en: "Dhaka", lat: 23.8103, lng: 90.4125 },
  { id: "chattogram", bn: "চট্টগ্রাম", en: "Chattogram", lat: 22.3569, lng: 91.7832 },
  { id: "rajshahi", bn: "রাজশাহী", en: "Rajshahi", lat: 24.3745, lng: 88.6042 },
  { id: "khulna", bn: "খুলনা", en: "Khulna", lat: 22.8456, lng: 89.5403 },
  { id: "barishal", bn: "বরিশাল", en: "Barishal", lat: 22.701, lng: 90.3535 },
  { id: "sylhet", bn: "সিলেট", en: "Sylhet", lat: 24.8949, lng: 91.8687 },
  { id: "rangpur", bn: "রংপুর", en: "Rangpur", lat: 25.7439, lng: 89.2752 },
  { id: "mymensingh", bn: "ময়মনসিংহ", en: "Mymensingh", lat: 24.7471, lng: 90.4203 },
] as const;
export type CityId = (typeof cities)[number]["id"];
export const cityIds = cities.map(({ id }) => id) as [CityId, ...CityId[]];

