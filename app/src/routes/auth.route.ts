import { Router } from "express";
import { auth } from "../middlewares/auth.js";
import { register, login, logout, getMe } from "../controllers/auth.js";

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', auth,  logout);

router.get('/profile', auth, getMe);

export default router;