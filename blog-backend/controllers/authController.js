import { body, validationResult } from "express-validator";
import { createUser, getUserByEmail } from "../db/userQueries.js";
import bcrypt from "bcryptjs";
import passport from 'passport';

const alphaErr = "must only contain letters.";
const lengthErr = "must be between 1 and 50 characters.";

const validateUser = [
    body("firstname").trim()
        .notEmpty().withMessage("First name is required")
        .bail()
        .isAlpha().withMessage(`First name ${alphaErr}`)
        .isLength({ min: 1, max: 50 }).withMessage(`First name ${lengthErr}`),
    body("lastname").trim()
        .notEmpty().withMessage("Last name is required")
        .bail()
        .isAlpha().withMessage(`Last name ${alphaErr}`)
        .isLength({ min: 1, max: 50 }).withMessage(`Last name ${lengthErr}`),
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
    passwordConfirmationValidator, 
    () => {}
];

export const loginGet = (req, res) => {

};

export const loginPost = (req, res, next) => {

    passport.authenticate("jwt", { session: false }, (error, user, info, status) => {
        if (error) {
            return next(error);
        }
    });
}

export const logoutGet = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }

        res.redirect("/");
    });
};
