import { body, validationResult } from "express-validator";
import { createUser, getUserByEmail, getUserByUsername } from "../db/userQueries.js";
import bcrypt from "bcryptjs";
import jwt from 'jsonwebtoken';

const alphaErr = "must only contain letters.";
const lengthErr = "must be between 1 and 50 characters.";

const validateUser = [
    body("name").trim()
        .notEmpty().withMessage("Name is required")
        .bail()
        .isAlpha().withMessage(`Name ${alphaErr}`)
        .isLength({ min: 1, max: 50 }).withMessage(`Name ${lengthErr}`),
    body('username')
        .trim()
        .notEmpty()
        .withMessage('Username is required')
        .isLength({ min: 3, max: 20 })
        .withMessage('Username must be between 3 and 20 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores')
        .toLowerCase(),
    body("email").trim()
        .notEmpty().withMessage('Email is required')
        .bail()
        .isEmail().withMessage('Please enter a valid email address')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required')
        .bail()
        .isLength({ min: 5 })
        .withMessage(
            'Password must be at least 5 characters'
        ),
];

const passwordConfirmationValidator = body('confirmpassword')
    .custom((value, { req }) => {
        if (!value) {
            throw new Error('Please confirm your password');
        }

        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    });

export const registerGet = async (req, res) => {
    res.render('auth/register-form', {
        errors: [],
        formData: {},
    });
}

export const registerPost = [
    validateUser,
    // passwordConfirmationValidator, 
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, username, email, password } = req.body;

        const userByUserName = await getUserByUsername(username);
        const userByEmail = await getUserByEmail(email);

        if (userByEmail || userByUserName) {
            return res.status(409).json({
                message: "This email or username is already registered",
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = await createUser({
            name,
            userName: username,
            email,
            passwordHash,
        });

        return res.status(201).json({
            message: "User created",
            newUser,
        });
    }
];

export const loginGet = (req, res) => {

};

export const loginPost = (req, res) => {
    const token = jwt.sign(
        { sub: String(req.user.id) },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

    return res.status(200).json({ token });
};

export const logoutGet = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }

        res.redirect("/");
    });
};
