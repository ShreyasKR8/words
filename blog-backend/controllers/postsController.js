import { getPostById } from "../db/postQueries";

export const createPost = async(req, res) => {
    res.json({
        message: "Post created",
    });
};

export const getPosts = async(req, res) => {
    res.json({
        message: "Posts retrieved",
    });
};

export const getPost = async(req, res) => {
    const postId = Number(req.params.id);
    if (!Number.isSafeInteger(postId)) {
        return res.status(400).send('Invalid post ID');
    }

    const post = await getPostById(postId, req.user.id);
    if(!post) {
        return res.status(400).send('Post not found');
    }

    res.json({
        message: `Retrieved post id - ${req.params.id}`,
    });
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