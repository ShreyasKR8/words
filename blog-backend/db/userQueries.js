import { prisma } from "../lib/prisma.js";

export const getUserById = async (id) => {
    return prisma.user.findUnique({
        where: { id },
    });
}

export const getUserByEmail = async (email) => {
    return prisma.user.findFirst({
        where: { email },
    });
};

export const getUserByUsername = async (username) => {
    return prisma.user.findFirst({
        where: { userName: username },
    });
}

export const createUser = async (userData) => {
    return prisma.user.create({
        data: userData,
    });
};
