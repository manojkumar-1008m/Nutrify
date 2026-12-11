const express = require('express')
const router = express.Router()


const{Foods,Search,addNewFood} = require('../controllers/foodControllers')

const{middleware,adminMiddleware} = require('../middlewares/authMiddleware')

router.get("/foods",middleware,Foods)
router.get("/foods/:name",middleware,Search)
router.post("/addFood",middleware,adminMiddleware,addNewFood)

module.exports = router;