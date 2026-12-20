import { type FC, type ReactNode, useEffect, useState } from "react";
import { Box } from "@mui/material";
import NavBar from "../global/components/navBar/NavBar";
import FooterSection from "../sections/FooterSection";
import { PARTICLES } from "../data/portfolioData";

/** Background, particles, nav bar and footer shared by every page. */
const PageShell: FC<{ children: ReactNode }> = ({ children }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Box
      sx={{
        direction: "rtl",
        background: "#090D1A",
        minHeight: "100vh",
        color: "#DCE3F0",
        overflowX: "hidden",
      }}
    >
      <NavBar scrolled={scrolled} />
      {PARTICLES.map((p) => (
        <Box
          key={p.id}
          sx={{
            position: "fixed",
            bottom: "-20px",
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(160, 148, 220, 0.9), transparent 70%)",
            boxShadow: `0 0 ${p.size * 2}px rgba(140, 120, 210, 0.5)`,
            animation: `particleRise ${p.dur}s ease-in-out ${p.delay}s infinite`,
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      ))}
      {children}
      <FooterSection />
    </Box>
  );
};

export default PageShell;
