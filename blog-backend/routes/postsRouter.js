import { Router } from "express";
import {
    createPost, getAllPosts, getPost, deletePost, updatePost,
    validatePost
} from "../controllers/postsController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js"; 

const postsRouter = Router();

postsRouter.get('/', getAllPosts);
postsRouter.post('/', isAuthenticated, validatePost, createPost);

postsRouter.get('/:id', getPost);

postsRouter.patch('/:id', isAuthenticated, updatePost)

postsRouter.delete('/:id', isAuthenticated, deletePost);

export default postsRouter;