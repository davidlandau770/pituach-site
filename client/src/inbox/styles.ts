export const colors = {
  page: "#090D1A",
  panel: "#0F1426",
  raised: "#171D35",
  line: "rgba(168, 158, 226, 0.26)",
  text: "#DCE3F0",
  muted: "#93A0BC",
  accent: "#A698F0",
  own: "#453A8C",
  bubble: "#2A3454",
  bubbleMuted: "#C3CCE0",
  seen: "#5CC8FF",
  error: "#FF9B9B",
};

export const fieldSx = {
  "& .MuiOutlinedInput-root": {
    color: colors.text,
    background: colors.raised,
    borderRadius: "10px",
    "& fieldset": { borderColor: colors.line },
    "&:hover fieldset": { borderColor: colors.accent },
    "&.Mui-focused fieldset": { borderColor: colors.accent },
  },
  "& .MuiInputBase-input::placeholder": { color: colors.muted, opacity: 1 },
  "& .MuiSelect-icon": { color: colors.muted, right: "auto", left: 7 },
  "& .MuiSelect-select.MuiSelect-select": { paddingRight: "14px", paddingLeft: "32px" },
};

export const primaryButtonSx = {
  background: colors.accent,
  color: "#0B0F1E",
  fontWeight: 700,
  borderRadius: "10px",
  boxShadow: "none",
  "&:hover": { background: "#BDB2F7", boxShadow: "none" },
  "&.Mui-disabled": { background: "rgba(166, 152, 240, 0.25)", color: colors.muted },
};

export const formatTime = (iso: string) => {
  const date = new Date(iso);
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString("he-IL", {
    ...(today ? {} : { day: "2-digit", month: "2-digit", year: "2-digit" }),
    hour: "2-digit",
    minute: "2-digit",
  });
};
