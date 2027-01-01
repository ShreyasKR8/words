import { deletePostbyId, fetchAllPosts, getPostById, insertPost, updatePostById } from "../db/postQueries.js";
import { body, validationResult } from "express-validator";

export const validateCreatePost = [
  body("title")
    .isString().withMessage("Title must be text")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ max: 150 }).withMessage("Title must be 150 characters or fewer"),
  body("content")
    .optional({ values: "null" })
    .isString().withMessage("Content must be text")
    .trim(),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

export const validateUpdatePost = [
    body("title")
        .optional()
        .isString()
        .trim()
        .notEmpty(),
    body("content")
        .optional({ values: "null" })
        .isString()
        .trim(),

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        next();
    },
];

export const createPost = async (req, res) => {
    const { title, content, published } = req.body;
    const post = {
        title,
        content,
        published: published ?? false,
        authorId: req.user.id,
    };

    const newPost = await insertPost(post);

    if(!newPost) {
        return res.status(400).json({ message: "post creation failed in db"});
    }

    res.json({
        message: `Post created titled: ${ newPost.title }`,
    });
};

export const getAllPosts = async(req, res) => {
    const posts =  await fetchAllPosts();
    
    res.json(posts);
};

export const getPostsByUser = async(req, res) => {
    res.json({
        message: "Posts retrieved",
    });
};

export const getPost = async(req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isSafeInteger(postId)) {
        return res.status(400).send('Invalid post ID');
    }

    const post = await getPostById(postId);
    if(!post) {
        return res.status(404).send('Post not found');
    }

    res.json(post);
};

export const updatePost = async(req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isSafeInteger(postId)) {
        return res.status(400).send('Invalid post ID');
    }

    const { title, content } = req.body;
    
    const updatedPost = {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
    }

    const result = await updatePostById(postId, req.user.id, updatedPost);

    if (result.count === 0) {
        return res.status(404).json({ message: "Post to update not found" });
    }
    
    res.json({
        message: `Updated post count - ${result.count}`,
    });
};

export const deletePost = async(req, res) => {

    const postId = Number(req.params.id);
    if (!Number.isSafeInteger(postId)) {
        return res.status(400).send('Invalid post ID');
    }

    const result = await deletePostbyId(postId, req.user.id);

    if (result.count === 0) {
        return res.status(404).json({ message: "Post not found" });
    }

    res.json({
        message: `Deleted post count - ${result.count}`,
    });
};