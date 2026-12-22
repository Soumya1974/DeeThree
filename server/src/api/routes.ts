import { Router } from "express";
import authRouter from "../modules/auth/auth.routes";
import followRouter from "../modules/follow/follow.routes";
import profileRouter from "../modules/profile/profile.routes";

const apiRouter: Router = Router();

apiRouter.use(authRouter);
apiRouter.use(followRouter);
apiRouter.use(profileRouter);

export default apiRouter;
