import { type FC, type ElementType, useState } from "react";
import { Box, Typography, Chip, Button, type SvgIconProps } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import type { ProjectItem } from "../data/portfolioData";
import { useInView } from "../hooks/useInView";

const GOLD = "#E5B85C";

const ProjectCard: FC<{ project: ProjectItem; delay: number }> = ({
  project,
  delay,
}) => {
  const { ref, inView } = useInView(0.18);
  const [hovered, setHovered] = useState(false);
  const Icon = project.icon as ElementType<SvgIconProps>;
  const highlighted = Boolean(project.badge);

  const idleBorder = highlighted
    ? `${project.color}55`
    : "rgba(100, 90, 155, 0.1)";
  const hoverBorder = highlighted
    ? `${project.color}90`
    : "rgba(110, 98, 180, 0.3)";

  return (
    <Box
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      sx={{
        borderRadius: "18px",
        overflow: "hidden",
        border: `1px solid ${hovered ? hoverBorder : idleBorder}`,
        background: "rgba(14, 20, 38, 0.88)",
        backdropFilter: "blur(20px)",
        opacity: inView ? 1 : 0,
        transform: inView
          ? hovered
            ? "translateY(-9px)"
            : "translateY(0)"
          : "translateY(40px)",
        transition: `opacity 0.65s ease ${delay}ms, transform 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease`,
        boxShadow: hovered
          ? "0 22px 55px rgba(0,0,0,0.4)"
          : highlighted
            ? `0 6px 26px ${project.color}22`
            : "0 4px 18px rgba(0,0,0,0.25)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        sx={{
          height: 180,
          background: project.gradient,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: "28px 28px",
          }}
        />
        {hovered && (
          <Box
            sx={{
              position: "absolute",
              left: 0,
              right: 0,
              height: "1.5px",
              background:
                "linear-gradient(90deg, transparent, rgba(160, 140, 220, 0.5), transparent)",
              animation: "scanLine 1.8s linear infinite",
            }}
          />
        )}
        {project.badge && (
          <Box
            sx={{
              position: "absolute",
              top: 14,
              right: 14,
              px: 1.5,
              py: 0.4,
              borderRadius: "50px",
              border: `1px solid ${GOLD}60`,
              background: "rgba(9, 13, 26, 0.6)",
              backdropFilter: "blur(8px)",
              zIndex: 2,
            }}
          >
            <Typography sx={{ color: GOLD, fontSize: "0.72rem", fontWeight: 700 }}>
              {project.badge}
            </Typography>
          </Box>
        )}
        {project.image ? (
          <Box
            component="img"
            src={project.image}
            alt={`הלוגו של ${project.title}`}
            sx={{
              width: 72,
              height: 72,
              borderRadius: "18px",
              boxShadow: `0 8px 26px ${project.color}45`,
              transition: "transform 0.4s ease",
              transform: hovered ? "scale(1.1) rotate(4deg)" : "scale(1)",
              zIndex: 1,
            }}
          />
        ) : (
          <Box
            sx={{
              width: 68,
              height: 68,
              borderRadius: "18px",
              background: "rgba(255,255,255,0.07)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "transform 0.4s ease",
              transform: hovered ? "scale(1.1) rotate(4deg)" : "scale(1)",
              zIndex: 1,
            }}
          >
            <Icon sx={{ fontSize: "2rem", color: "rgba(255,255,255,0.8)" }} />
          </Box>
        )}
      </Box>

      <Box sx={{ p: 3, flex: 1, display: "flex", flexDirection: "column" }}>
        <Typography
          component="h3"
          sx={{
            fontSize: "1.05rem",
            fontWeight: 700,
            color: project.color,
            mb: 1.5,
            textShadow: `0 0 10px ${project.color}50`,
          }}
        >
          {project.title}
        </Typography>
        <Typography
          sx={{
            color: "#B4C8DC",
            fontSize: "0.95rem",
            lineHeight: 1.75,
            mb: 2.5,
            flex: 1,
          }}
        >
          {project.description}
        </Typography>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 0.7,
            mb: project.link ? 2 : 0,
          }}
        >
          {project.tech.map((t) => (
            <Chip
              key={t}
              label={t}
              size="small"
              sx={{
                background: "rgba(100, 90, 160, 0.1)",
                border: "1px solid rgba(110, 100, 170, 0.2)",
                color: "#B8AAFF",
                fontSize: "0.7rem",
                height: 23,
              }}
            />
          ))}
        </Box>
        {project.link && (
          <Button
            component="a"
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<OpenInNewIcon />}
            size="small"
            sx={{
              gap: 1,
              borderRadius: "50px",
              border: `1px solid ${project.color}40`,
              color: project.color,
              fontSize: "0.78rem",
              fontWeight: 600,
              textTransform: "none",
              px: 2,
              py: 0.6,
              background: `${project.color}08`,
              transition: "all 0.3s ease",
              "&:hover": {
                background: `${project.color}18`,
                borderColor: `${project.color}80`,
              },
            }}
          >
            {project.linkLabel ?? "צפייה בפרויקט"}
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default ProjectCard;
