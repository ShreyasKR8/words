import { Router } from 'express'
import { 
    registerGet, 
    loginGet,
    logoutGet,
    registerPost,
    loginPost,
} from '../controllers/authController.js'
import passport from 'passport';

const authRouter = Router();

authRouter.get('/register', registerGet);
authRouter.post('/register', registerPost);

authRouter.get('/login', loginGet);
authRouter.post('/login', 
    passport.authenticate("local", { session: false }),
    loginPost,
);

authRouter.get('/logout', logoutGet);

export default authRouter;