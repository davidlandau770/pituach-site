import { type FC, useCallback, useEffect, useState } from "react";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { getConversations, type Site, type Status } from "./api";
import { colors, fieldSx, formatTime } from "./styles";
import { usePolling } from "./usePolling";

interface Props {
  sites: Site[];
  selectedId?: string;
  // Changes when a conversation was answered or closed, to load the list again
  version: number;
  onSignedOut: () => void;
}

const STATUSES: { value: Status; label: string }[] = [
  { value: "open", label: "פתוחות" },
  { value: "done", label: "טופלו" },
  { value: "all", label: "הכול" },
];
const PAGE = 50;

const ConversationList: FC<Props> = ({ sites, selectedId, version, onSignedOut }) => {
  const [status, setStatus] = useState<Status>("open");
  const [site, setSite] = useState("");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const load = useCallback(() => getConversations({ status, site, q, limit }), [status, site, q, limit]);
  const { data, error, refresh } = usePolling(load, onSignedOut);

  useEffect(() => {
    if (version) void refresh();
  }, [version, refresh]);

  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? id;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%" }}>
      <Box sx={{ p: 1.5, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${colors.line}` }}>
        <TextField
          size="small"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="חיפוש בשם, במייל או בהודעות"
          sx={fieldSx}
          inputProps={{ "aria-label": "חיפוש", type: "search" }}
        />
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <Box role="group" aria-label="סינון לפי מצב" sx={{ display: "flex", gap: 0.5 }}>
            {STATUSES.map(({ value, label }) => (
              <Button
                key={value}
                size="small"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
                sx={{
                  minWidth: 0,
                  px: 1.25,
                  borderRadius: "8px",
                  color: status === value ? colors.text : colors.muted,
                  background: status === value ? colors.own : "transparent",
                }}
              >
                {label}
              </Button>
            ))}
          </Box>
          <TextField
            select
            size="small"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            sx={{ ...fieldSx, flex: 1, minWidth: 0 }}
            SelectProps={{ displayEmpty: true, inputProps: { "aria-label": "אתר" } }}
          >
            <MenuItem value="" dir="rtl">
              כל האתרים
            </MenuItem>
            {sites.map((s) => (
              <MenuItem key={s.id} value={s.id} dir="rtl">
                {s.name}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Box>

      {error && (
        <Typography role="alert" sx={{ p: 2, color: colors.error }}>
          {error}
        </Typography>
      )}
      {!data && !error && <Typography sx={{ p: 2, color: colors.muted }}>טוען...</Typography>}
      {data?.conversations.length === 0 && (
        <Typography sx={{ p: 3, color: colors.muted, textAlign: "center" }}>
          {q ? "לא נמצאו שיחות" : status === "open" ? "אין פניות שמחכות לטיפול" : "אין כאן שיחות"}
        </Typography>
      )}

      <Box component="ul" sx={{ listStyle: "none", overflowY: "auto", flex: 1, minHeight: 0 }}>
        {data?.conversations.map((c) => (
          <li key={c.id}>
            <Box
              component={RouterLink}
              to={`/inbox/${c.id}`}
              aria-current={c.id === selectedId ? "true" : undefined}
              sx={{
                display: "block",
                p: 1.5,
                color: colors.text,
                textDecoration: "none",
                borderBottom: `1px solid ${colors.line}`,
                background: c.id === selectedId ? colors.raised : "transparent",
                "&:hover": { background: colors.raised },
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "baseline" }}>
                <Typography noWrap sx={{ fontWeight: c.unread ? 800 : 500 }}>
                  {c.name || "ללא שם"}
                </Typography>
                <Typography sx={{ fontSize: 13, color: colors.muted, whiteSpace: "nowrap" }}>
                  {formatTime(c.lastMessageAt)}
                </Typography>
              </Box>
              <Typography noWrap sx={{ fontSize: 13, color: colors.accent }}>
                {siteName(c.siteId)} · {c.channel === "chat" ? "צ'אט" : "טופס"}
              </Typography>
              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
                <Typography noWrap sx={{ fontSize: 14, color: c.unread ? colors.text : colors.muted }}>
                  {c.lastFromOwner && "ענית: "}
                  {c.lastBody}
                </Typography>
                {c.unread > 0 && (
                  <Box
                    component="span"
                    aria-label={`${c.unread} הודעות שלא נקראו`}
                    sx={{
                      background: colors.accent,
                      color: "#0B0F1E",
                      borderRadius: "10px",
                      px: 0.9,
                      fontSize: 12,
                      fontWeight: 700,
                      lineHeight: "20px",
                    }}
                  >
                    {c.unread}
                  </Box>
                )}
              </Box>
            </Box>
          </li>
        ))}
        {data?.more && (
          <li>
            <Button fullWidth onClick={() => setLimit(limit + PAGE)} sx={{ color: colors.accent, py: 1.5 }}>
              הצגת שיחות נוספות
            </Button>
          </li>
        )}
      </Box>
    </Box>
  );
};

export default ConversationList;
