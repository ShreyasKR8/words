import { fetchAllPosts, getPostById, insertPost } from "../db/postQueries.js";
import { body, validationResult } from "express-validator";

export const validatePost = [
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

export const createPost = async (req, res) => {
    const { title, content } = req.body;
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
        return res.status(400).send('Post not found');
    }

    res.json(post);
};

export const updatePost = async(req, res) => {
    res.json({
        message: `Updated post id - ${req.params.id}`,
    });
};

export const deletePost = async(req, res) => {
    res.json({
        message: `Deleted post id - ${req.params.id}`,
    });
};