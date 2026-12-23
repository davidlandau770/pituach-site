import express from "express";
import contactRoutes from "../contact/routes/contact.routes";
import hubRoutes from "../hub/hub.routes";

const router = express.Router();

router.use("/api/contact", contactRoutes);
router.use("/api/hub", hubRoutes);

router.get("/api/ping", (_req, res) => {
  res.json([{ q: "אני חי?", a: "כן!!!" }]);
});

export default router;
