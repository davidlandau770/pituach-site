import { type FC, useCallback, useState } from "react";
import { Box, Button, Dialog, FormControlLabel, Switch, Typography } from "@mui/material";
import { getDevice, setMutedSites, testNotification, type Site } from "./api";
import { hubApp } from "./hubApp";
import { colors, primaryButtonSx } from "./styles";
import { usePolling } from "./usePolling";

interface Props {
  sites: Site[];
  onClose: () => void;
  onSignedOut: () => void;
}

/** Which sites this phone gets notifications from. Only in the Android app. */
const NotificationsDialog: FC<Props> = ({ sites, onClose, onSignedOut }) => {
  const { data, error, refresh } = usePolling(getDevice, onSignedOut);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; failed: boolean }>();
  const device = data?.device;

  const run = useCallback(
    async (action: () => Promise<unknown>, done = "") => {
      setBusy(true);
      setResult(undefined);
      try {
        await action();
        if (done) setResult({ text: done, failed: false });
      } catch (err) {
        setResult({ text: err instanceof Error ? err.message : "משהו השתבש", failed: true });
      } finally {
        await refresh();
        setBusy(false);
      }
    },
    [refresh],
  );

  const toggle = (id: string, on: boolean) => {
    if (!device) return;
    void run(() => setMutedSites(on ? device.muted.filter((site) => site !== id) : [...device.muted, id]));
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="notifications-title"
      slotProps={{
        paper: {
          sx: { direction: "rtl", background: colors.panel, backgroundImage: "none", color: colors.text, borderRadius: "16px", p: 3 },
        },
      }}
    >
      <Typography id="notifications-title" component="h2" sx={{ fontSize: 20, fontWeight: 700, mb: 1 }}>
        התראות בטלפון הזה
      </Typography>

      {!data && !error && <Typography sx={{ color: colors.muted }}>טוען...</Typography>}
      {data && !data.ready && <Typography sx={{ color: colors.muted }}>שליחת ההתראות עוד לא הוגדרה בשרת.</Typography>}
      {data?.ready && !device && (
        <Typography sx={{ color: colors.muted }}>
          הטלפון עוד לא נרשם להתראות. זה אמור לקרות תוך כמה שניות. אם לא, סגרו את האפליקציה ופתחו אותה מחדש.
        </Typography>
      )}
      {data?.ready && device && (
        <>
          {!device.allowed && (
            <Box sx={{ mb: 1.5 }}>
              <Typography sx={{ color: colors.error }}>ההתראות של האפליקציה כבויות בהגדרות הטלפון.</Typography>
              <Button onClick={() => hubApp?.openNotificationSettings()} sx={{ color: colors.accent, px: 0 }}>
                פתיחת ההגדרות
              </Button>
            </Box>
          )}
          <Typography sx={{ color: colors.muted }}>על הודעות מאילו אתרים להודיע:</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", my: 1 }}>
            {sites.map((site) => (
              <FormControlLabel
                key={site.id}
                labelPlacement="start"
                label={site.name}
                sx={{ m: 0, justifyContent: "space-between", minHeight: 48 }}
                control={
                  <Switch
                    checked={!device.muted.includes(site.id)}
                    disabled={busy}
                    onChange={(_e, on) => toggle(site.id, on)}
                    sx={{
                      "& .MuiSwitch-track": { background: colors.muted },
                      "& .MuiSwitch-switchBase.Mui-checked": { color: colors.accent },
                      "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { background: colors.accent },
                    }}
                  />
                }
              />
            ))}
          </Box>
          <Button
            disabled={busy}
            onClick={() => void run(testNotification, "נשלחה התראה. היא אמורה להופיע תוך כמה שניות.")}
            sx={{ color: colors.accent, alignSelf: "flex-start", px: 0 }}
          >
            שליחת התראת ניסיון
          </Button>
        </>
      )}

      {(result || error) && (
        <Typography role="status" sx={{ mt: 1, color: error || result?.failed ? colors.error : colors.muted }}>
          {result?.text || error}
        </Typography>
      )}
      <Button variant="contained" onClick={onClose} sx={{ ...primaryButtonSx, mt: 2 }}>
        סגירה
      </Button>
    </Dialog>
  );
};

export default NotificationsDialog;
