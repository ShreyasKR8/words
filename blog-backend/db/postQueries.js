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