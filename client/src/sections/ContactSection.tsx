import { useState, type FC, type ChangeEvent } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Container,
} from "@mui/material";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import PhoneIcon from "@mui/icons-material/Phone";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import SectionHeader from "../components/SectionHeader";
import { VITE_API_URL, VITE_CLID } from "../helpers/environments";

interface FormData {
  name: string;
  email: string;
  message: string;
}

const fieldSx = (focused: string | null, name: string) => ({
  "& .MuiOutlinedInput-root": {
    borderRadius: "11px",
    background: "rgba(9, 13, 26, 0.95)",
    backdropFilter: "blur(10px)",
    color: "#D4DCEC",
    transition: "all 0.3s ease",
    "& fieldset": {
      borderColor:
        focused === name
          ? "rgba(120, 108, 190, 0.6)"
          : "rgba(100, 90, 155, 0.16)",
      transition: "all 0.3s ease",
    },
    "&:hover fieldset": {
      borderColor: "rgba(110, 100, 175, 0.35)",
    },
    "&.Mui-focused fieldset": {
      borderColor: "#7266B0 !important",
    },
  },
  "& .MuiInputLabel-root": {
    color: "#7A8BA8",
    right: 30,
    transformOrigin: "top right",
    "&.Mui-focused": { color: "#9A90C8" },
    "&.MuiInputLabel-shrink": {
      transform: "translate(0, -9px) scale(0.75)",
      right: 15,
    },
  },
  "& .MuiOutlinedInput-notchedOutline legend": {
    textAlign: "right",
  },
});

interface ContactItem {
  Icon: typeof EmailOutlinedIcon;
  label: string;
  color: string;
  href?: string;
}

const contactInfo: ContactItem[] = [
  {
    Icon: EmailOutlinedIcon,
    label: "מייל",
    color: "#B0A0FF",
    href: "mailto:770pituach@gmail.com",
  },
  {
    Icon: WhatsAppIcon,
    label: "וואטסאפ",
    color: "#4ADE80",
    href: "https://wa.me/18566778770/?text=*פיתוח%20770*%0Aשלום%20וברכה,%20רציתי%20לדעת:%20",
  },
  {
    Icon: PhoneIcon,
    label: "התקשרו אלינו",
    color: "#FFA07A",
    href: "tel:0559194449",
  },
];

const ContactSection: FC = () => {
  const [form, setForm] = useState<FormData>({
    name: "",
    email: "",
    message: "",
  });
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [focused, setFocused] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch(`${VITE_API_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          clientId: VITE_CLID,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || "משהו השתבש, נסו שוב מאוחר יותר");
      }

      setStatus("success");
      setForm({ name: "", email: "", message: "" });
    } catch (err: unknown) {
      setStatus("error");

      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("חלה שגיאה בלתי צפויה");
      }
    }
  };

  return (
    <Box
      id="contact"
      sx={{ py: { xs: 4, md: 8 }, position: "relative", overflow: "hidden" }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(90, 70, 160, 0.07), transparent 80%)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(100, 90, 160, 0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(100, 90, 160, 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
          maskImage:
            "linear-gradient(to bottom, transparent 5%, black 15%, black 85%, transparent 95%)",
          animation: "gridBreathe 12s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />

      <Box
        sx={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: { xs: 240, md: 420 },
          height: { xs: 300, md: 500 },
          background:
            "radial-gradient(ellipse 55% 90% at 50% 30%, rgba(130, 100, 220, 0.14), transparent 80%)",
          filter: "blur(25px)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          pointerEvents: "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          top: "10%",
          right: "5%",
          width: { xs: 240, md: 440 },
          height: { xs: 240, md: 440 },
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(95, 78, 190, 0.09), transparent 70%)",
          filter: "blur(70px)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          animation: "orbMove4 28s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          bottom: "10%",
          left: "-5%",
          width: { xs: 220, md: 420 },
          height: { xs: 220, md: 420 },
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(50, 130, 180, 0.08), transparent 70%)",
          filter: "blur(70px)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)",
          animation: "orbMove2 32s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />

      <Container maxWidth="md" sx={{ position: "relative", zIndex: 1 }}>
        <SectionHeader
          badge="צרו קשר"
          title="יאללה, בואו נעשה משהו גדול"
          subtitle="מוכנים להתחיל? השאירו פרטים ונחזור אליכם בהקדם."
        />

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            borderRadius: "22px",
            p: { xs: 3, md: 5 },
            background: "rgba(14, 20, 38, 0.85)",
            border: "1px solid rgba(100, 90, 155, 0.22)",
            backdropFilter: "blur(20px)",
            boxShadow: "0 16px 50px rgba(0,0,0,0.28)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              gap: 4,
              mb: 4,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {contactInfo.map(({ Icon, label, color, href }) => {
              const content = (
                <Box sx={{ textAlign: "center" }}>
                  <Box
                    sx={{ display: "flex", justifyContent: "center", mb: 0.6 }}
                  >
                    <Icon
                      sx={{
                        fontSize: "1.4rem",
                        color,
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </Box>
                  <Typography
                    sx={{
                      color,
                      fontSize: "0.88rem",
                      fontWeight: 500,
                      mb: 0.2,
                    }}
                  >
                    {label}
                  </Typography>
                </Box>
              );

              return href ? (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target={href.startsWith("mailto:") ? "_self" : "_blank"}
                  rel="noopener noreferrer"
                  style={{ textDecoration: "none" }}
                >
                  <Box
                    sx={{
                      cursor: "pointer",
                      transition: "transform 0.2s ease",
                      "&:hover": {
                        transform: "translateY(-3px)",
                        "& .MuiSvgIcon-root": { transform: "scale(1.15)" },
                      },
                    }}
                  >
                    {content}
                  </Box>
                </a>
              ) : (
                <Box key={label}>{content}</Box>
              );
            })}
          </Box>

          <Box
            sx={{
              height: 1,
              background: "rgba(100, 90, 155, 0.1)",
              mb: 4,
              borderRadius: "1px",
            }}
          />

          {status === "success" && (
            <Alert
              icon={<CheckCircleOutlineIcon sx={{ color: "#5AA880" }} />}
              severity="success"
              sx={{
                mb: 3,
                gap: 1,
                background: "rgba(80, 160, 120, 0.08)",
                border: "1px solid rgba(80, 160, 120, 0.22)",
                color: "#5AA880",
                borderRadius: "11px",
                "& .MuiAlert-icon": { color: "#5AA880" },
              }}
            >
              ההודעה נשלחה! נחזור אליכם בהקדם.
            </Alert>
          )}

          {status === "error" && (
            <Alert
              severity="error"
              sx={{
                mb: 3,
                gap: 1,
                background: "rgba(180, 80, 80, 0.08)",
                border: "1px solid rgba(180, 80, 80, 0.22)",
                color: "#C08080",
                borderRadius: "11px",
                "& .MuiAlert-icon": { color: "#C08080" },
              }}
            >
              {errorMessage || "שגיאה בשליחה — נסו שוב."}
            </Alert>
          )}

          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box
              sx={{
                display: "flex",
                gap: 2,
                flexDirection: { xs: "column", sm: "row" },
              }}
            >
              <TextField
                name="name"
                label="שם מלא"
                value={form.name}
                onChange={handleChange}
                onFocus={() => setFocused("name")}
                onBlur={() => setFocused(null)}
                required
                fullWidth
                sx={fieldSx(focused, "name")}
              />
              <TextField
                name="email"
                label="כתובת מייל"
                type="email"
                value={form.email}
                onChange={handleChange}
                onFocus={() => setFocused("email")}
                onBlur={() => setFocused(null)}
                required
                fullWidth
                sx={fieldSx(focused, "email")}
              />
            </Box>

            <TextField
              name="message"
              label="ספרו לנו על הפרויקט"
              value={form.message}
              onChange={handleChange}
              onFocus={() => setFocused("message")}
              onBlur={() => setFocused(null)}
              required
              multiline
              rows={5}
              fullWidth
              sx={fieldSx(focused, "message")}
            />

            <Button
              type="submit"
              disabled={status === "loading"}
              endIcon={
                status !== "loading" ? (
                  <SendIcon sx={{ transform: "scaleX(-1)", p: "1px" }} />
                ) : undefined
              }
              sx={{
                py: 1.7,
                borderRadius: "11px",
                background:
                  status === "loading"
                    ? "rgba(100, 88, 170, 0.35)"
                    : "linear-gradient(135deg, #6B5FA8, #4A7AA8)",
                color: "#E8E4F8",
                fontWeight: 700,
                fontSize: "0.97rem",
                textTransform: "none",
                gap: 1.5,
                boxShadow: "0 4px 18px rgba(90, 78, 165, 0.28)",
                transition: "all 0.3s ease",
                "&:hover:not(:disabled)": {
                  transform: "translateY(-2px)",
                  boxShadow: "0 9px 28px rgba(90, 78, 165, 0.42)",
                },
                "&:disabled": { color: "rgba(220, 210, 240, 0.45)" },
              }}
            >
              {status === "loading" ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CircularProgress size={17} sx={{ color: "#E8E4F8" }} />
                  שולח...
                </Box>
              ) : (
                "שליחת הודעה"
              )}
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default ContactSection;
