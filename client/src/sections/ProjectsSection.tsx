import { type FC } from "react";
import { Box, Container, Grid, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SectionHeader from "../components/SectionHeader";
import ProjectCard from "../components/ProjectCard";
import { HOME_PROJECTS } from "../data/portfolioData";

const sectionMask =
  "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)";

const ProjectsSection: FC = () => (
  <Box
    id="projects"
    sx={{ py: { xs: 4, md: 11 }, position: "relative", overflow: "hidden" }}
  >
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(100, 90, 160, 0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(100, 90, 160, 0.04) 1px, transparent 1px)
        `,
        backgroundSize: "50px 50px",
        maskImage: sectionMask,
        WebkitMaskImage: sectionMask,
        animation: "gridBreathe 14s ease-in-out infinite",
        pointerEvents: "none",
      }}
    />

    <Box
      sx={{
        position: "absolute",
        top: "18%",
        left: "50%",
        transform: "translateX(-50%)",
        width: { xs: 200, md: 380 },
        height: { xs: 280, md: 480 },
        background:
          "radial-gradient(ellipse 45% 100% at 50% 20%, rgba(90, 150, 200, 0.15), transparent 80%)",
        filter: "blur(25px)",
        maskImage: sectionMask,
        WebkitMaskImage: sectionMask,
        pointerEvents: "none",
      }}
    />

    <Box
      sx={{
        position: "absolute",
        bottom: "18%",
        right: "15%",
        width: { xs: 160, md: 300 },
        height: { xs: 220, md: 380 },
        background:
          "radial-gradient(ellipse 50% 80% at 70% 70%, rgba(120, 80, 200, 0.13), transparent 80%)",
        filter: "blur(22px)",
        maskImage: sectionMask,
        WebkitMaskImage: sectionMask,
        pointerEvents: "none",
      }}
    />

    <Box
      sx={{
        position: "absolute",
        top: "25%",
        right: "-5%",
        width: { xs: 240, md: 440 },
        height: { xs: 240, md: 440 },
        borderRadius: "50%",
        background:
          "radial-gradient(circle, rgba(95, 78, 190, 0.08), transparent 70%)",
        filter: "blur(80px)",
        maskImage: sectionMask,
        WebkitMaskImage: sectionMask,
        animation: "orbMove4 26s ease-in-out infinite",
        pointerEvents: "none",
      }}
    />

    <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
      <SectionHeader
        badge="הפרויקטים שלנו"
        title="עבודות שמדברות בעד עצמן"
        subtitle="כל פרויקט הוא סיפור של אתגר, פתרון חכם, ותוצאה שמגאה."
      />
      <Grid container spacing={3}>
        {HOME_PROJECTS.map((project, i) => (
          <Grid item xs={12} md={4} key={project.title}>
            <ProjectCard project={project} delay={i * 130} />
          </Grid>
        ))}
      </Grid>
      <Box sx={{ display: "flex", justifyContent: "center", mt: { xs: 4, md: 6 } }}>
        <Button
          component={RouterLink}
          to="/projects"
          endIcon={<ArrowBackIcon />}
          sx={{
            gap: 1,
            px: 4,
            py: 1.3,
            borderRadius: "50px",
            border: "1px solid rgba(77, 212, 172, 0.28)",
            color: "#4DD4AC",
            fontWeight: 700,
            fontSize: "0.95rem",
            textTransform: "none",
            background: "rgba(30, 140, 120, 0.05)",
            transition: "all 0.3s ease",
            "&:hover": {
              background: "rgba(30, 140, 120, 0.12)",
              borderColor: "rgba(77, 212, 172, 0.5)",
              transform: "translateY(-3px)",
            },
          }}
        >
          לכל העבודות
        </Button>
      </Box>
    </Container>
  </Box>
);

export default ProjectsSection;
