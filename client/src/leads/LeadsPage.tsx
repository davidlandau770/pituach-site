import { type FC, useCallback, useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { ApiError, logout, type Site } from "../inbox/api";
import LoginForm from "../inbox/LoginForm";
import { colors } from "../inbox/styles";
import { getMe, login, requestCode } from "./api";
import LeadList from "./LeadList";

/** For our clients: the contact forms that were sent from their own site. */
const LeadsPage: FC = () => {
  // undefined: not known yet, null: signed out
  const [me, setMe] = useState<{ email: string; sites: Site[] } | null>();
  const [error, setError] = useState("");

  const loadMe = useCallback(
    () =>
      getMe().then(
        (value) => {
          setError("");
          setMe(value);
        },
        (err: unknown) => {
          if (err instanceof ApiError && err.status === 401) setMe(null);
          else setError(err instanceof Error ? err.message : "משהו השתבש");
        },
      ),
    [],
  );

  useEffect(() => {
    document.title = "הפניות מהאתר | פיתוח 770";
    void loadMe();
  }, [loadMe]);

  const onSignedOut = useCallback(() => setMe(null), []);

  const signOut = () =>
    logout().then(onSignedOut, (err: unknown) => setError(err instanceof Error ? err.message : "היציאה נכשלה"));

  return (
    <Box
      sx={{
        direction: "rtl",
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: colors.page,
        color: colors.text,
      }}
    >
      {error && (
        <Box role="alert" sx={{ p: 2, display: "flex", gap: 2, alignItems: "center", color: colors.error }}>
          {error}
          <Button onClick={() => void loadMe()} sx={{ color: colors.accent }}>
            ניסיון נוסף
          </Button>
        </Box>
      )}
      {me === undefined && !error && <Typography sx={{ m: "auto", color: colors.muted }}>טוען...</Typography>}
      {me === null && (
        <LoginForm title="הפניות מהאתר" requestCode={requestCode} login={login} onDone={() => void loadMe()} />
      )}
      {me && (
        <Box sx={{ width: "100%", maxWidth: 820, mx: "auto", px: 2, py: 2 }}>
          <Box component="header" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: 2 }}>
            <Typography component="h1" sx={{ fontWeight: 700, fontSize: 22 }}>
              {me.sites.length === 1 ? `הפניות מ${me.sites[0].name}` : "הפניות מהאתרים"}
            </Typography>
            <Button size="small" onClick={() => void signOut()} sx={{ color: colors.muted }}>
              יציאה
            </Button>
          </Box>
          <main>
            <LeadList sites={me.sites} onSignedOut={onSignedOut} />
          </main>
        </Box>
      )}
    </Box>
  );
};

export default LeadsPage;
