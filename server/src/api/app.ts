import express from "express";
import cookieParser from "cookie-parser";
import apiRouter from "./routes.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { AppError } from "../shared/errors/AppError.ts";

const app = express();
app.set("trust proxy", 1);
app.use(express.json( { limit: "10kb"} ));
app.use(cookieParser());

app.use("/api", apiRouter);



app.use((req, res, next) => {
    next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
});

app.use(errorHandler);

export default app;