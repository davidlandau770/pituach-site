import { type FC } from "react";
import { Box, Typography, Chip, Button } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { FEATURED_PROJECT } from "../data/portfolioData";
import { useInView } from "../hooks/useInView";
import icon from "../assets/mehadrinet.svg";

const PART_ICONS = [
  ShieldOutlinedIcon,
  AdminPanelSettingsOutlinedIcon,
  StorefrontOutlinedIcon,
];

const GOLD = "#E5B85C";

const FeaturedProject: FC = () => {
  const { ref, inView } = useInView(0.15);
  const p = FEATURED_PROJECT;

  return (
    <Box
      ref={ref}
      sx={{
        position: "relative",
        borderRadius: "22px",
        overflow: "hidden",
        mb: { xs: 3, md: 4 },
        p: { xs: 3, md: 5 },
        background:
          "linear-gradient(135deg, rgba(15, 118, 110, 0.16), rgba(14, 20, 38, 0.92) 55%)",
        border: `1px solid ${p.color}40`,
        boxShadow: "0 16px 50px rgba(0,0,0,0.3)",
        backdropFilter: "blur(20px)",
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(40px)",
        transition: "opacity 0.7s ease, transform 0.7s ease",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.1fr 1fr" },
        gap: { xs: 4, md: 6 },
        alignItems: "center",
      }}
    >
      {/* Main info */}
      <Box>
        <Box
          sx={{
            display: "inline-flex",
            px: 1.8,
            py: 0.5,
            mb: 2.5,
            borderRadius: "50px",
            border: `1px solid ${GOLD}55`,
            background: `${GOLD}12`,
          }}
        >
          <Typography sx={{ color: GOLD, fontSize: "0.78rem", fontWeight: 700 }}>
            הפרויקט המוביל שלנו
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
          <Box
            component="img"
            src={icon}
            alt="הלוגו של מהדרינט"
            sx={{
              width: { xs: 56, md: 68 },
              height: { xs: 56, md: 68 },
              borderRadius: "16px",
              boxShadow: `0 6px 22px ${p.color}40`,
              flexShrink: 0,
            }}
          />
          <Box>
            <Typography
              component="h3"
              sx={{
                fontSize: { xs: "1.8rem", md: "2.2rem" },
                fontWeight: 900,
                lineHeight: 1.1,
                color: "#E8F6F4",
              }}
            >
              {p.title}
            </Typography>
            <Typography sx={{ color: p.color, fontWeight: 600, fontSize: "1rem" }}>
              {p.tagline}
            </Typography>
          </Box>
        </Box>

        <Typography
          sx={{ color: "#B8CCE0", fontSize: "1.02rem", lineHeight: 1.85, mb: 3 }}
        >
          {p.description}
        </Typography>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8, mb: 3.5 }}>
          {p.tech.map((t) => (
            <Chip
              key={t}
              label={t}
              size="small"
              sx={{
                background: `${p.color}14`,
                border: `1px solid ${p.color}38`,
                color: "#9EE0D6",
                fontSize: "0.72rem",
                height: 24,
              }}
            />
          ))}
        </Box>

        <Button
          component="a"
          href={p.link}
          target="_blank"
          rel="noopener noreferrer"
          startIcon={<OpenInNewIcon />}
          sx={{
            gap: 1,
            px: 3.5,
            py: 1.2,
            borderRadius: "50px",
            background: "linear-gradient(135deg, #0F766E, #1E8A9A)",
            color: "#E8F8F4",
            fontWeight: 700,
            fontSize: "0.92rem",
            textTransform: "none",
            boxShadow: "0 4px 18px rgba(15, 118, 110, 0.35)",
            transition: "all 0.3s ease",
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: "0 9px 26px rgba(15, 118, 110, 0.5)",
            },
          }}
        >
          לאתר מהדרינט
        </Button>
      </Box>

      {/* Parts */}
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {p.parts.map((part, i) => {
          const Icon = PART_ICONS[i % PART_ICONS.length];
          return (
            <Box
              key={part.title}
              sx={{
                display: "flex",
                gap: 2,
                p: 2.5,
                borderRadius: "16px",
                background: "rgba(9, 13, 26, 0.55)",
                border: "1px solid rgba(100, 90, 155, 0.14)",
                opacity: inView ? 1 : 0,
                transform: inView ? "translateX(0)" : "translateX(-24px)",
                transition: `all 0.6s ease ${0.25 + i * 0.12}s`,
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: "11px",
                  background: `${p.color}18`,
                  border: `1px solid ${p.color}35`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon sx={{ color: p.color, fontSize: "1.3rem" }} />
              </Box>
              <Box>
                <Typography
                  sx={{ color: "#D4ECE8", fontWeight: 700, fontSize: "0.98rem", mb: 0.5 }}
                >
                  {part.title}
                </Typography>
                <Typography sx={{ color: "#A4B8CC", fontSize: "0.88rem", lineHeight: 1.7 }}>
                  {part.text}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default FeaturedProject;
