import { type FC, useState } from "react";
import { Box, Button, Link, Typography } from "@mui/material";
import { colors, formatTime } from "../inbox/styles";
import { type Lead, setLeadDone } from "./api";

interface Props {
  lead: Lead;
  // Shown only to those who have more than one site
  siteName: string | null;
  onChanged: () => Promise<void>;
}

const linkSx = { color: colors.accent, overflowWrap: "anywhere" };

const LeadCard: FC<Props> = ({ lead, siteName, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      await setLeadDone(lead.id, !lead.done);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "משהו השתבש");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      component="article"
      sx={{ p: 2, background: colors.panel, border: `1px solid ${colors.line}`, borderRadius: "14px" }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2 }}>
        <Typography component="h2" sx={{ fontSize: 18, fontWeight: 700, overflowWrap: "anywhere" }}>
          {lead.name || "ללא שם"}
        </Typography>
        <Typography component="time" dateTime={lead.createdAt} sx={{ fontSize: 13, color: colors.muted, whiteSpace: "nowrap" }}>
          {formatTime(lead.createdAt)}
        </Typography>
      </Box>
      {siteName && <Typography sx={{ fontSize: 13, color: colors.muted }}>{siteName}</Typography>}
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.5, mt: 0.5 }}>
        {lead.phone && (
          <Link href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} dir="ltr" sx={linkSx}>
            {lead.phone}
          </Link>
        )}
        {lead.email && (
          <Link href={`mailto:${encodeURIComponent(lead.email).replace("%40", "@")}`} dir="ltr" sx={linkSx}>
            {lead.email}
          </Link>
        )}
      </Box>
      <Typography dir="auto" sx={{ my: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.6 }}>
        {lead.body}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
        <Button
          size="small"
          variant="outlined"
          disabled={busy}
          onClick={() => void toggle()}
          sx={{ color: colors.accent, borderColor: colors.line, borderRadius: "8px" }}
        >
          {lead.done ? "החזרה לפתוחות" : "סימון כטופל"}
        </Button>
        {lead.answeredAt && (
          <Typography sx={{ fontSize: 13, color: colors.muted }}>נשלחה תשובה במייל · {formatTime(lead.answeredAt)}</Typography>
        )}
      </Box>
      {error && (
        <Typography role="alert" sx={{ mt: 1, color: colors.error }}>
          {error}
        </Typography>
      )}
    </Box>
  );
};

export default LeadCard;
