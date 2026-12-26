import express from "express";
import postsRouter from "./routes/postsRouter.js";
import commentsRouter from "./routes/commentsRouter.js";
import authRouter from "./routes/authRouter.js";
import passport from "passport";
import "./config/passport.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(passport.initialize());

app.use('/auth', authRouter);
app.use('/api/posts', postsRouter);
app.use('/api/posts/:postId/comments', commentsRouter);

app.listen(PORT, () => {
    console.log(`Server listening at port ${PORT}`);
});