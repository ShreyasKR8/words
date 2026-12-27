import { Router } from 'express'
import { 
    registerPost,
    loginPost,
} from '../controllers/authController.js'
import passport from 'passport';

const authRouter = Router();

authRouter.post('/register', registerPost);

authRouter.post('/login', 
    passport.authenticate("local", { session: false }),
    loginPost,
);

// authRouter.get('/logout', logoutGet);

export default authRouter;