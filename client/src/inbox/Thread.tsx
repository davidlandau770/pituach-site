import { type FC, type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, IconButton, TextField, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import { Link as RouterLink } from "react-router-dom";
import { getThread, markRead, sendReply, setDone, type Message } from "./api";
import { colors, fieldSx, formatTime, primaryButtonSx } from "./styles";
import { usePolling } from "./usePolling";

interface Props {
  id: string;
  siteName: (id: string) => string;
  maxReply: number;
  onChanged: () => void;
  onSignedOut: () => void;
}

/** What became of our answer: ticks like WhatsApp's, or words while it is on its way and when it failed */
const DeliveryMark: FC<{ message: Message }> = ({ message: { delivery, received, seen } }) => {
  if (delivery !== "sent") return <span>{delivery === "sending" ? "נשלח..." : "לא נשלח"}</span>;
  const label = seen ? "הלקוח ראה" : received ? "הגיע ללקוח" : "נשלח";
  const Icon = received || seen ? DoneAllIcon : DoneIcon;
  return (
    <Icon
      titleAccess={label}
      sx={{ fontSize: 17, color: seen ? colors.seen : "inherit" }}
    />
  );
};

// Works without https too, unlike crypto.randomUUID, for testing from a phone on the local network
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
};

const Thread: FC<Props> = ({ id, siteName, maxReply, onChanged, onSignedOut }) => {
  const load = useCallback(() => getThread(id), [id]);
  const { data, error, refresh } = usePolling(load, onSignedOut);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  // The id of the answer being written. It is kept until the server has it, so sending again after a lost
  // connection does not send the customer the same answer twice.
  const draft = useRef({ id: "", body: "" });

  const lastId = data?.messages.at(-1)?.id;
  useEffect(() => {
    if (!lastId) return;
    end.current?.scrollIntoView({ block: "end" });
    markRead(id, lastId).then(onChanged, () => undefined);
  }, [id, lastId, onChanged]);

  // The phone's keyboard makes the page shorter: the last message stays in sight above it
  useEffect(() => {
    const onResize = () => {
      if (document.activeElement?.tagName === "TEXTAREA") end.current?.scrollIntoView({ block: "end" });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setActionError("");
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "משהו השתבש");
    } finally {
      await refresh();
      onChanged();
      setBusy(false);
    }
  };

  const send = () => {
    const body = text.trim();
    if (!body || busy) return;
    if (draft.current.body !== body) draft.current = { id: newId(), body };
    void run(async () => {
      await sendReply(id, draft.current.id, body);
      draft.current = { id: "", body: "" };
      // What was typed meanwhile stays
      setText((now) => (now.trim() === body ? "" : now));
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      send();
    }
  };

  const conversation = data?.conversation;
  const contact = conversation && [conversation.email, conversation.phone].filter(Boolean);

  const bubble = (m: Message) => (
    <Box
      component="li"
      key={m.id}
      sx={{
        alignSelf: m.fromOwner ? "flex-end" : "flex-start",
        maxWidth: "85%",
        p: 1.5,
        borderRadius: "14px",
        background: m.fromOwner ? colors.own : colors.bubble,
      }}
    >
      <Typography dir="auto" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
        {m.body}
      </Typography>
      <Typography
        component="div"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          fontSize: 12,
          mt: 0.5,
          color: m.delivery === "failed" ? colors.error : colors.bubbleMuted,
        }}
      >
        {m.fromOwner && <DeliveryMark message={m} />}
        {m.delivery === "failed" && (
          <Button
            size="small"
            disabled={busy}
            onClick={() => void run(() => sendReply(id, m.id, m.body))}
            sx={{ color: colors.text, textDecoration: "underline", py: 0, minWidth: 0 }}
          >
            ניסיון נוסף
          </Button>
        )}
        <Box component="span" sx={{ marginInlineStart: "auto" }}>
          {formatTime(m.createdAt)}
        </Box>
      </Typography>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Box
        sx={{ display: "flex", alignItems: "center", gap: 1, p: 1.5, minHeight: 64, borderBottom: `1px solid ${colors.line}` }}
      >
        <IconButton
          component={RouterLink}
          to="/inbox"
          aria-label="חזרה לרשימה"
          sx={{ color: colors.text, display: { md: "none" } }}
        >
          <ArrowForwardIcon />
        </IconButton>
        {conversation && (
          <>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography component="h1" noWrap sx={{ fontWeight: 700 }}>
                {conversation.name || "ללא שם"}
              </Typography>
              <Typography sx={{ fontSize: 13, color: colors.muted, overflowWrap: "anywhere" }}>
                {siteName(conversation.siteId)}
                {contact?.map((value) => (
                  <span key={value}>
                    {" · "}
                    <bdi>{value}</bdi>
                  </span>
                ))}
                {conversation.details && ` · ${conversation.details}`}
              </Typography>
            </Box>
            <Button
              size="small"
              disabled={busy}
              onClick={() => void run(() => setDone(id, !conversation.done))}
              sx={{ color: colors.accent, border: `1px solid ${colors.line}`, borderRadius: "8px", whiteSpace: "nowrap", px: 1.5 }}
            >
              {conversation.done ? "פתיחה מחדש" : "סימון כטופל"}
            </Button>
          </>
        )}
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 2 }}>
        {!data && !error && <Typography sx={{ color: colors.muted }}>טוען...</Typography>}
        <Box component="ul" sx={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 1.25 }}>
          {data?.messages.map(bubble)}
        </Box>
        <div ref={end} />
      </Box>

      {(actionError || error) && (
        <Typography role="alert" sx={{ px: 2, pb: 1, color: colors.error }}>
          {actionError || error}
        </Typography>
      )}

      {data && (
        <Box sx={{ p: 1.5, borderTop: `1px solid ${colors.line}` }}>
          {data.replyProblem ? (
            <Typography sx={{ color: colors.muted }}>{data.replyProblem}</Typography>
          ) : (
            <>
              <Box sx={{ display: "flex", gap: 1, alignItems: "flex-end" }}>
                <TextField
                  multiline
                  maxRows={8}
                  size="small"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="התשובה שלך"
                  sx={{ ...fieldSx, flex: 1 }}
                  inputProps={{ "aria-label": "התשובה שלך", maxLength: maxReply, dir: text ? "auto" : "rtl" }}
                />
                <Button variant="contained" disabled={busy || !text.trim()} onClick={send} sx={{ ...primaryButtonSx, height: 40 }}>
                  שליחה
                </Button>
              </Box>
              <Typography sx={{ fontSize: 12, color: colors.muted, mt: 0.75 }}>
                {data.conversation.channel === "chat"
                  ? "התשובה תופיע ללקוח בצ'אט של האתר."
                  : "התשובה תישלח ללקוח במייל. אם הוא ישיב, תשובתו תגיע לתיבת המייל של האתר ולא לכאן."}
              </Typography>
            </>
          )}
        </Box>
      )}
    </Box>
  );
};

export default Thread;
