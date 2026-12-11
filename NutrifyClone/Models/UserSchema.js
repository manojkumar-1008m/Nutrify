const mongoose = require('mongoose');

let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        minlength:[3,"Name must be at least 3 characters "]
    },
    age:{
        type:Number,
        required:[true,"Age is required"],
        min:[18,"Age must be at least 18 years old"]    
    },
    email:{
        type:String,
        required:[true,"Email is required"],
        unique:[true,"Email already exists"]
    },
    password:{
        type:String,
        required:[true,"Password is required"],
        minlength:[8,"Password must be atleast 8 characters"]
    },
    height:{
        type:Number,
        required:[true,"Height is required"],
    },
    weight:{
        type:Number,
        required:[true,"Weight is required"],
    },
    role:{
        type:String,
        required:[true,"Role is required"],
        enum:["user","admin"]
    }
},{timestamps:true})


let  userModel = mongoose.model("users",userSchema);

module.exports = userModel;