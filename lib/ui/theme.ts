// Neon Tiles: deep indigo stage, electric cyan and pink accents, gold stars.
export const palette = {
  background: "#140c3d",
  surface: "#21155f",
  raised: "#2f1e86",
  border: "#4b36b5",
  text: "#ffffff",
  muted: "#bdb6f0",
  faint: "#8f86d9",
  accent: "#2de2ff",
  mint: "#62f5b0",
  gold: "#ffd23f",
  danger: "#ff5c8a",
  pink: "#ff4fa3",
  violet: "#8a5cff",
};
export const gradients = {
  stage: ["#3a1fa8", "#241470", "#140c3d"],
  card: ["#3a2a9e", "#2a1b7a"],
  hero: ["#6a3cff", "#c13cff", "#ff4fa3"],
};
// One heavy rounded sans for everything, like the genre it imitates.
export const font = {
  body: "DMSans",
  medium: "DMSansMedium",
  bold: "DMSansBold",
  display: "DMSansBold",
  italic: "DMSansMedium",
};
export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
export const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);
export const art = {
  nocturne: require("../../assets/images/nocturne.jpg"),
  aurora: require("../../assets/images/aurora.jpg"),
  solstice: require("../../assets/images/solstice.jpg"),
};
