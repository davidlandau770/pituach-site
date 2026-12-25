import { type FC, type FormEvent, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import { colors, fieldSx, primaryButtonSx } from "./styles";

interface Props {
  title: string;
  requestCode: (email: string) => Promise<unknown>;
  login: (email: string, code: string) => Promise<unknown>;
  onDone: () => void;
}

const LoginForm: FC<Props> = ({ title, requestCode, login, onDone }) => {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (sent) {
        await login(email, code);
        onDone();
      } else {
        await requestCode(email);
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "משהו השתבש");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      sx={{
        m: "auto",
        width: "min(380px, calc(100% - 32px))",
        display: "flex",
        flexDirection: "column",
        gap: 2,
        p: 4,
        background: colors.panel,
        border: `1px solid ${colors.line}`,
        borderRadius: "16px",
      }}
    >
      <Typography component="h1" sx={{ fontSize: 24, fontWeight: 700 }}>
        {title}
      </Typography>
      {sent ? (
        <>
          <Typography sx={{ color: colors.muted }}>
            אם הכתובת {email} מורשית, נשלח אליה קוד בן 6 ספרות. הוא תקף ל-10 דקות.
          </Typography>
          <TextField
            key="code"
            autoFocus
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="הקוד מהמייל"
            sx={fieldSx}
            inputProps={{ "aria-label": "הקוד מהמייל", inputMode: "numeric", autoComplete: "one-time-code", dir: "ltr" }}
          />
        </>
      ) : (
        <>
          <Typography sx={{ color: colors.muted }}>נשלח לך קוד כניסה למייל.</Typography>
          <TextField
            key="email"
            autoFocus
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="כתובת מייל"
            sx={fieldSx}
            inputProps={{ "aria-label": "כתובת מייל", autoComplete: "email", dir: "ltr" }}
          />
        </>
      )}
      {error && (
        <Typography role="alert" sx={{ color: colors.error }}>
          {error}
        </Typography>
      )}
      <Button type="submit" variant="contained" disabled={busy} sx={primaryButtonSx}>
        {busy ? "רגע..." : sent ? "כניסה" : "שליחת קוד"}
      </Button>
      {sent && (
        <Button
          onClick={() => {
            setSent(false);
            setCode("");
            setError("");
          }}
          sx={{ color: colors.accent }}
        >
          חזרה להזנת מייל
        </Button>
      )}
    </Box>
  );
};

export default LoginForm;
