import express from "express";
import cors from "./middlewares/cors";
import router from "./middlewares/router";
import handleError from "./middlewares/handleServerError";
import { PORT } from "./helpers/environments";

const app = express();

app.use(cors);
// A chat update carries the last messages of the conversation, more than the usual limit
app.use("/api/hub/messages", express.json({ limit: "1mb" }));
app.use(express.json());
app.use(router);
app.use(handleError);

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
