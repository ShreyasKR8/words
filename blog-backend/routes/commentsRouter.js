import { Router } from "express";
import { createComment, getComments, getComment, deleteComment } from "../controllers/commentsController.js";

const commentsRouter = Router({ mergeParams: true });

commentsRouter.get('/', getComments);
commentsRouter.post('/', createComment);

commentsRouter.get('/:commentId', getComment);

commentsRouter.delete('/:commentId', deleteComment);

export default commentsRouter;