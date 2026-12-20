import { Routes, Route } from "react-router-dom";
import Portfolio from "./components/Portfolio";
import AllProjectsPage from "./pages/AllProjectsPage";

const App = () => (
  <Routes>
    <Route path="/" element={<Portfolio />} />
    <Route path="/projects" element={<AllProjectsPage />} />
    <Route path="*" element={<Portfolio />} />
  </Routes>
);

export default App;
