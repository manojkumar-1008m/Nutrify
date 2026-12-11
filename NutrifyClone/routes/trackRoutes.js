const express = require('express');
const router = express.Router();

const {addFoodToTrack,trackFood,trackFoodDate,deleteFoodFromTrack} = require('../controllers/trackControllers')
const{middleware} = require("../middlewares/authMiddleware")

router.post("/addfoodTrack",middleware,addFoodToTrack)
router.get("/mytrack/:id",middleware,trackFood)
router.get("/mytrackwithDate/:id/:date",middleware,trackFoodDate)
router.delete("/:trackId",middleware,deleteFoodFromTrack)

module.exports = router;