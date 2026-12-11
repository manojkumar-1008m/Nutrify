const mongoose = require('mongoose')

let foodSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        minlength:[3,"Name must be at least 3 characters "]
    },
    category:{
        type:String,
        required:[true,"Category is required"],
        enum:["Fruits","Indian Dishes","Grains"]
    },
    image:{
        type:String,
        required:[true,"Image is required"],
        default:"100"
    },
    servingUnit:{
        type:String,
        required:[true,"Serving Unit is required"],
        default:"g"
    },
    calories:{
        type:Number,
        required:[true,"Calories is required"],
    },
     protein:{
        type:Number,
        required:[true,"Protein is required"],
    },
     carbs:{
        type:Number,
        required:[true,"Carbs is required"],
    },
     fats:{
        type:Number,
        required:[true,"Fats is required"],
    },
     fiber:{
        type:Number,
        required:[true,"Fiber is required"],
    },
     Sugar:{
        type:Number,
        required:[true,"Sugar is required"],
    },
     saturatedFat:{
        type:Number,
        required:[true,"SaturatedFat is required"],
    },
     cholestrol:{
        type:Number,
        required:[true,"Cholestrol is required"],
    },
     sodium:{
        type:Number,
        required:[true,"Sodium is required"],
    },
     potassium:{
        type:Number,
        required:[true,"Potassium is required"],
    },
     vitaminC:{
        type:Number,
        required:[true,"VitaminC is required"],
    },
     calcium:{
        type:Number,
        required:[true,"Calcium is required"],
    },
     iron:{
        type:Number,
        required:[true,"Iron is required"],
    },
    foodType:{
        type:String,
        required:[true,"Food Type is required"],
        enum:["Vegetrian","Non-Vegetarian"]
    }
},{timestamps:true})

let foodModel = mongoose.model("foods",foodSchema);

module.exports = foodModel;