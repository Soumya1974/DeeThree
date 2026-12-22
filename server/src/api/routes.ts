import { Router } from "express";
import authRouter from "../modules/auth/auth.routes";
import followRouter from "../modules/follow/follow.routes";

const apiRouter: Router = Router();

apiRouter.use(authRouter);
apiRouter.use(followRouter);

export default apiRouter;
