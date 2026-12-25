import { type FC, useCallback, useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { useParams } from "react-router-dom";
import { ApiError, getMe, login, logout, type Me, requestCode } from "./api";
import ConversationList from "./ConversationList";
import { hubApp } from "./hubApp";
import LoginForm from "./LoginForm";
import NotificationsDialog from "./NotificationsDialog";
import Thread from "./Thread";
import { colors } from "./styles";

/** The owner's inbox: the messages from every site in one place, answered from here. */
const InboxPage: FC = () => {
  const { id } = useParams();
  // undefined: not known yet, null: signed out
  const [me, setMe] = useState<Me | null>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [settings, setSettings] = useState(false);

  const loadMe = useCallback(
    () =>
      getMe().then(
        (value) => {
          setError("");
          setMe(value);
          hubApp?.signedIn();
        },
        (err: unknown) => {
          if (err instanceof ApiError && err.status === 401) setMe(null);
          else setError(err instanceof Error ? err.message : "משהו השתבש");
        },
      ),
    [],
  );

  useEffect(() => {
    document.title = "מרכז הפניות | פיתוח 770";
    void loadMe();
  }, [loadMe]);

  const onSignedOut = useCallback(() => setMe(null), []);
  const onChanged = useCallback(() => setVersion((v) => v + 1), []);
  const siteName = (siteId: string) => me?.sites.find((s) => s.id === siteId)?.name ?? siteId;

  const signOut = () =>
    logout().then(onSignedOut, (err: unknown) => setError(err instanceof Error ? err.message : "היציאה נכשלה"));

  return (
    <Box
      sx={{
        direction: "rtl",
        height: "100dvh",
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
        <LoginForm title="מרכז הפניות" requestCode={requestCode} login={login} onDone={() => void loadMe()} />
      )}
      {me && (
        <>
          <Box
            component="header"
            sx={{
              display: { xs: id ? "none" : "flex", md: "flex" },
              alignItems: "center",
              justifyContent: "space-between",
              px: 2,
              py: 1,
              borderBottom: `1px solid ${colors.line}`,
            }}
          >
            <Typography sx={{ fontWeight: 700, fontSize: 18 }}>מרכז הפניות</Typography>
            <Box>
              {hubApp && (
                <Button size="small" onClick={() => setSettings(true)} sx={{ color: colors.accent }}>
                  התראות
                </Button>
              )}
              <Button size="small" onClick={() => void signOut()} sx={{ color: colors.muted }}>
                יציאה
              </Button>
            </Box>
          </Box>
          {settings && <NotificationsDialog sites={me.sites} onClose={() => setSettings(false)} onSignedOut={onSignedOut} />}
          <Box
            component="main"
            sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "360px minmax(0, 1fr)" } }}
          >
            <Box
              sx={{
                display: { xs: id ? "none" : "block", md: "block" },
                minHeight: 0,
                background: colors.panel,
                borderInlineEnd: `1px solid ${colors.line}`,
              }}
            >
              <ConversationList sites={me.sites} selectedId={id} version={version} onSignedOut={onSignedOut} />
            </Box>
            <Box sx={{ display: { xs: id ? "block" : "none", md: "block" }, minHeight: 0 }}>
              {id ? (
                <Thread
                  key={id}
                  id={id}
                  siteName={siteName}
                  maxReply={me.maxReply}
                  onChanged={onChanged}
                  onSignedOut={onSignedOut}
                />
              ) : (
                <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                  <Typography sx={{ color: colors.muted }}>בחרו שיחה מהרשימה</Typography>
                </Box>
              )}
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
};

export default InboxPage;
