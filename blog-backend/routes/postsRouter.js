import { Router } from "express";
import {
    createPost, getAllPosts, getPost, deletePost, updatePost,
    validateCreatePost, validateUpdatePost,
} from "../controllers/postsController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js"; 

const postsRouter = Router();

postsRouter.get('/', getAllPosts);
postsRouter.post('/', isAuthenticated, validateCreatePost, createPost);

postsRouter.get('/:id', getPost);

postsRouter.patch('/:id', isAuthenticated, validateUpdatePost, updatePost)

postsRouter.delete('/:id', isAuthenticated, deletePost);

export default postsRouter;