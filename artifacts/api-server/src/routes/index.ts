import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import credentialsRouter from "./credentials";
import vaultRouter from "./vault";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/credentials", credentialsRouter);
router.use("/vault", vaultRouter);

export default router;
