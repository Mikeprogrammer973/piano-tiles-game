// Velvet Frequency: plum-black, soft lavender, warm ivory and muted jewel accents.
export const palette = {
  background: "#141119",
  surface: "#201a28",
  raised: "#2b2333",
  border: "#3b3045",
  text: "#f6efe9",
  muted: "#a59aac",
  faint: "#75677e",
  accent: "#d5b2ed",
  mint: "#b8d9c9",
  gold: "#efc394",
  danger: "#eaa6ae",
};
export const font = {
  body: "DMSans",
  medium: "DMSansMedium",
  bold: "DMSansBold",
  display: "Cormorant",
  italic: "CormorantItalic",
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
