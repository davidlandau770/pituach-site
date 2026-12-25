import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Portfolio from "./components/Portfolio";
import AllProjectsPage from "./pages/AllProjectsPage";

// Only for the site's owner, so visitors do not download it
const InboxPage = lazy(() => import("./inbox/InboxPage"));
// Only for clients whose sites we built
const LeadsPage = lazy(() => import("./leads/LeadsPage"));

const App = () => (
  <Routes>
    <Route path="/" element={<Portfolio />} />
    <Route path="/projects" element={<AllProjectsPage />} />
    <Route
      path="/inbox/:id?"
      element={
        <Suspense fallback={null}>
          <InboxPage />
        </Suspense>
      }
    />
    <Route
      path="/leads"
      element={
        <Suspense fallback={null}>
          <LeadsPage />
        </Suspense>
      }
    />
    <Route path="*" element={<Portfolio />} />
  </Routes>
);

export default App;
