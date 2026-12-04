import express from "express";
import postsRouter from "./routes/postsRouter.js";
import commentsRouter from "./routes/commentsRouter.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use('/api/posts', postsRouter);
app.use('/api/posts/:postId/comments', commentsRouter);

app.listen(PORT, () => {
    console.log(`Server listening at port ${PORT}`);
});