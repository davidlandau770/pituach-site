import express from "express";
import { sendContactController } from "../controllers/contact.controller";
import { siteCount } from "../config/sites";
import {
  CENTRAL_SHEET_ID,
  FIREBASE_SERVICE_ACCOUNT_JSON,
  GOOGLE_SERVICE_ACCOUNT_JSON,
  HUB_OWNER_EMAILS,
  MAIL_FROM_ADDRESS,
  RESEND_API_KEY,
} from "../../helpers/environments";

import { databaseReady } from "../../integrations/postgres";

const router = express.Router();

router.post("/", sendContactController);

// Shows which parts of the contact hub are configured, without any values.
router.get("/status", (_req, res) => {
  res.json({
    sites: siteCount(),
    centralSheet: Boolean(CENTRAL_SHEET_ID),
    googleServiceAccount: Boolean(GOOGLE_SERVICE_ACCOUNT_JSON),
    resend: Boolean(RESEND_API_KEY),
    mailFrom: Boolean(MAIL_FROM_ADDRESS),
    hubDatabase: databaseReady(),
    hubOwners: HUB_OWNER_EMAILS.length > 0,
    hubNotifications: Boolean(FIREBASE_SERVICE_ACCOUNT_JSON),
  });
});

export default router;
