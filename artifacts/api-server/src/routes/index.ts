import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leadsRouter from "./leads";
import statsRouter from "./stats";
import scrapeRouter from "./scrape";
import botRouter from "./bot";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leadsRouter);
router.use(statsRouter);
router.use(scrapeRouter);
router.use(botRouter);

export default router;
