const express = require('express')
const router = express.Router()



const{Login,Register,Users} = require('../controllers/userControllers');
const rateLimit = require('../middlewares/rateLimiter')
const {middleware,adminMiddleware} = require('../middlewares/authMiddleware')

router.get("/",middleware,adminMiddleware,Users)
router.post("/login",rateLimit,Login)
router.post("/register",rateLimit,Register)

module.exports = router;