import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import bcrypt from "bcryptjs";
import { getUserById, getUserByEmail } from "../db/userQueries.js";

const localStrategy =
    new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
        try {
            console.log('Attempting login:', email);
            const user = await getUserByEmail(email);

            if (!user) {
                return done(null, false, {
                    message: "Incorrect email or password",
                });
            }

            const match = await bcrypt.compare(
                password,
                user.passwordHash
            );

            if (!match) {
                return done(null, false, {
                    message: "Incorrect email or password",
                });
            }
            
            console.log('Login Successful:', email);
            return done(null, user);
        }
        catch (err) {
            return done(err);
        }
    });

let opts = {};
opts.jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken();
opts.secretOrKey = process.env.JWT_SECRET;

const jwtStrategy =
    new JwtStrategy(opts,
        async (payload, done) => {
            try {
                const user = await getUserById(Number(payload.sub));

                return done(null, user || false);
            } catch (err) {
                return done(err);
            }
        });

passport.use(localStrategy);
passport.use(jwtStrategy);