import { type FC, useEffect } from "react";
import { Box, Container, Grid, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PageShell from "../components/PageShell";
import SectionHeader from "../components/SectionHeader";
import FeaturedProject from "../components/FeaturedProject";
import ProjectCard from "../components/ProjectCard";
import { PROJECTS, FEATURED_PROJECT } from "../data/portfolioData";

// The featured project gets the large block at the top, so it is left out of the grid.
const OTHER_PROJECTS = PROJECTS.filter((p) => p.title !== FEATURED_PROJECT.title);

const AllProjectsPage: FC = () => {
  useEffect(() => {
    document.title = "כל העבודות | פיתוח 770";
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <PageShell>
      <Box
        component="main"
        sx={{
          pt: { xs: 14, md: 18 },
          pb: { xs: 6, md: 10 },
          position: "relative",
          overflow: "hidden",
        }}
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
            maskImage:
              "linear-gradient(to bottom, black 0%, black 80%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 80%, transparent 100%)",
            pointerEvents: "none",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <SectionHeader
            badge="כל העבודות"
            title="הפרויקטים שבנינו"
            subtitle="מהחדש לישן: מערכות, אפליקציות ואתרים שפיתחנו מהרעיון ועד ההשקה."
          />

          <FeaturedProject />

          <Grid container spacing={3}>
            {OTHER_PROJECTS.map((project, i) => (
              <Grid item xs={12} md={4} key={project.title}>
                <ProjectCard project={project} delay={(i % 3) * 130} />
              </Grid>
            ))}
          </Grid>

          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              gap: 2,
              flexWrap: "wrap",
              mt: { xs: 5, md: 8 },
            }}
          >
            <Button
              component={RouterLink}
              to="/"
              startIcon={<ArrowForwardIcon />}
              sx={{
                gap: 1,
                px: 4,
                py: 1.3,
                borderRadius: "50px",
                border: "1px solid rgba(120, 108, 190, 0.3)",
                color: "#C0B2FF",
                fontWeight: 700,
                textTransform: "none",
                "&:hover": { background: "rgba(100, 88, 180, 0.08)" },
              }}
            >
              לעמוד הראשי
            </Button>
            <Button
              component={RouterLink}
              to="/#contact"
              sx={{
                px: 4,
                py: 1.3,
                borderRadius: "50px",
                background: "linear-gradient(135deg, #6B5FA8, #4A7AA8)",
                color: "#E8E4F8",
                fontWeight: 700,
                textTransform: "none",
                boxShadow: "0 4px 18px rgba(90, 78, 165, 0.28)",
                "&:hover": { transform: "translateY(-2px)" },
              }}
            >
              רוצים פרויקט כזה? בואו נדבר
            </Button>
          </Box>
        </Container>
      </Box>
    </PageShell>
  );
};

export default AllProjectsPage;
