import { prisma } from "../lib/prisma";

export const getPostById = async (id, authorId) => {
    return prisma.post.findUnique({
        where: {
            id,
            authorId,
        }
    });
}