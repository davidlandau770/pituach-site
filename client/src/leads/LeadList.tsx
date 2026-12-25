import { type FC, useCallback, useEffect, useState } from "react";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import type { Site, Status } from "../inbox/api";
import { colors, fieldSx } from "../inbox/styles";
import { usePolling } from "../inbox/usePolling";
import { exportUrl, getLeads } from "./api";
import LeadCard from "./LeadCard";

const STATUSES: { value: Status; label: string }[] = [
  { value: "open", label: "פתוחות" },
  { value: "done", label: "טופלו" },
  { value: "all", label: "הכול" },
];
const PAGE = 50;

const LeadList: FC<{ sites: Site[]; onSignedOut: () => void }> = ({ sites, onSignedOut }) => {
  const [status, setStatus] = useState<Status>("open");
  const [site, setSite] = useState("");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const load = useCallback(() => getLeads({ status, site, q }, limit), [status, site, q, limit]);
  const { data, error, refresh } = usePolling(load, onSignedOut);

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center", mb: 2 }}>
        <TextField
          size="small"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="חיפוש בשם, בטלפון, במייל או בהודעה"
          sx={{ ...fieldSx, flex: "1 1 240px" }}
          inputProps={{ "aria-label": "חיפוש", type: "search" }}
        />
        {sites.length > 1 && (
          <TextField
            select
            size="small"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            sx={{ ...fieldSx, flex: "0 1 180px" }}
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
        )}
        <Box sx={{ flexBasis: "100%", display: "flex", justifyContent: "space-between", gap: 1 }}>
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
          {/* Downloads what the filter shows, all of it and not only the first page */}
          <Button
            size="small"
            component="a"
            href={exportUrl({ status, site, q })}
            download
            disabled={!data?.leads.length}
            sx={{ color: colors.accent, "&.Mui-disabled": { color: colors.muted } }}
          >
            הורדה לאקסל
          </Button>
        </Box>
      </Box>

      {error && (
        <Typography role="alert" sx={{ py: 2, color: colors.error }}>
          {error}
        </Typography>
      )}
      {!data && !error && <Typography sx={{ py: 2, color: colors.muted }}>טוען...</Typography>}
      {data?.leads.length === 0 && (
        <Typography sx={{ py: 6, color: colors.muted, textAlign: "center" }}>
          {q ? "לא נמצאו פניות" : status === "open" ? "אין פניות שמחכות לטיפול" : "אין כאן פניות"}
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: "none", p: 0, display: "flex", flexDirection: "column", gap: 1.5 }}>
        {data?.leads.map((lead) => (
          <li key={lead.id}>
            <LeadCard
              lead={lead}
              siteName={sites.length > 1 ? (sites.find((s) => s.id === lead.siteId)?.name ?? lead.siteId) : null}
              onChanged={refresh}
            />
          </li>
        ))}
      </Box>
      {data?.more && (
        <Button fullWidth onClick={() => setLimit(limit + PAGE)} sx={{ color: colors.accent, py: 1.5, mt: 1 }}>
          הצגת פניות נוספות
        </Button>
      )}
    </>
  );
};

export default LeadList;
