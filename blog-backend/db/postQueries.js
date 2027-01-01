import { prisma } from "../lib/prisma.js";

export const getPostById = async (id) => {
    return prisma.post.findFirst({
        where: {
            id,
            published: true,
        },
        include: { comments: true },
    });
};

export const insertPost = async (post) => {
    return prisma.post.create({
        data: post,
    });
};

export const fetchAllPosts = async () => {
    return prisma.post.findMany({
        include: { comments: true },
    });
};

export const updatePostById = async (id, authorId, postChanges) => {
    return prisma.post.updateMany({ //many for easier error handling
        where: {
            id, authorId,
        },
        data: postChanges,
    });
};

export const deletePostbyId = async (id, authorId) => {
    const result = await prisma.post.deleteMany({ //many for easier error handling
        where: {
            id,
            authorId,
        },
    });

    return result;
};