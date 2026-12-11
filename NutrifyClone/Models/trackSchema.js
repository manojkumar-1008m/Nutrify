const mongoose = require('mongoose');
let trackSchema = mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"UserId is required"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"Food is Mandatory"]
    },
    date:{
        type:String,
        required:[true,"Date is required"],
        default:()=>{
            const date = new Date();
            return `${date.getDate()}/${date.getMonth()+1}/${date.getFullYear()}`;
        }
    },
    quantity:{
        type:Number,
        required:[true,"Quantity is required"],
        min:[0.1,"Quantity must be greater than zero"]
    },
    mealType:{
        type:String,
        enum:["Breakfast","Lunch","Dinner","Snack"],
        default:"Snack"
    }
},{timestamps:true})


let trackModel = mongoose.model("tracks",trackSchema);

module.exports= trackModel;