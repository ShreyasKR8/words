import passport from "passport";

export const isAuthenticated = passport.authenticate(
    'jwt', 
    { session: false }
    //returns 401 Unauthorized if the token is missing, invalid or expired
);