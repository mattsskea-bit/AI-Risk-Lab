import { Router } from "express";

import { getCatalogue } from "../controllers/catalogue.controller.js";

const router = Router();

router.get("/", getCatalogue);

export default router;
