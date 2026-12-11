const express = require("express");
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const foodModel = require('./Models/FoodSchema');
const trackModel = require('./Models/trackSchema');
const userModel = require('./Models/UserSchema');
require('dotenv').config();
const helmet = require('helmet')
const limiter = require('express-rate-limit');
const cors = require('cors')

// Creating a Server
const app = express();
app.use(express.json())
app.use(helmet())
app.use(cors())

const rateLimit = limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"Please Try After 5 Min"
})

app.use("/login",rateLimit)
app.use("/register",rateLimit)


// Middleware
function middleware(req,res,next){
    let auth = req.headers.authorization
    if(!auth){
        res.status(401).send({"message":"Unauthorized User"})
    }
    else{
        let token = auth.split(" ")[1];
        if(!token){
            res.status(401).send({"message":"Unauthorized User"})
        }
        else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    req.user = success;
                    console.log(success)
                    next()
                }
                else{
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}

// Auth Middleware
function AuthMiddleware(req,res,next){
    if(req.user.role != "admin"){
        res.status(401).send("Only Admins")
    }
    else{
        next()
    }
}


// Register Endpoint
app.post('/register',async(req,res)=>{
    let userCred = req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hpass)=>{
            if(hpass){
                userCred.password = hpass;
                let user = await userModel.create(userCred)
                res.status(201).send({"message":"Your Info Registered Successfully"})    
            }
        })
        
    }
    catch(err){
        console.log(err)
    }
})


// Login Endpoint
app.post('/login',async(req,res)=>{
    let userCred = req.body;
    try{
        let data = await userModel.findOne({email:userCred.email})
        if(!data){
            res.send({"message":"User Not Found"})
        }
        else{
           bcrypt.compare(userCred.password,data.password,(err,success)=>{
            if(success){
                jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
                    res.send({"Message":"User Login Successful","Token":token})
                })
            }
            else{
                res.send({"message":"Invalid Credentials"})
            }
           })
        }
    }

    catch(err){ 
        console.log(err)
    }
})

// Food Endpoint
app.get('/foods',middleware,async(req,res)=>{
    try{
        let data =await foodModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err)
    }
})
// Searching a Specific Food Item
app.get("/foods/:name",middleware,async(req,res)=>{
    let userFood = req.params.name
    try{
        let data = await foodModel.find({name:{$regex:userFood,$options:"i"}})
   
    if(!data){
        res.status(404).send({"message":"Food Item Not Found"})
    }
    else{
        res.send(data)
    }

}
    catch(err){
        res.status(500).send({"messsage":"Server Failed to Load"})
        console.log(err)
    }
})

// user Adding Food Data Into Track
app.post("/addfoodTrack",middleware,async(req,res)=>{
    let userData = req.body;
    try{
        let data = await trackModel.create(userData);
        res.status(201).send({"message":"Food Data Added to Track Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Add Data"})
        console.log(err)
    }
})

// Track my Food i have eaten
app.get("/mytrack/:id",middleware,async(req,res)=>{
    let id = req.params.id;

    try{
        let data = await trackModel.find({userId:id})
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Load"})
        console.log(err)
        }
})

// Track my food i have Eaten with date
app.get("/mytrackwithDate/:id/:date",middleware,async(req,res)=>{
    let id = req.params.id;
    let dates = new Date(req.params.date);

    let StringDate = dates.getDate()+"/"+(dates.getMonth()+1)+"/"+dates.getFullYear();
    

    try{
        let data = await trackModel.find({userId:id,date:StringDate}).populate('userId').populate("foodId")
        res.send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Load"})
        console.log(err)
    }
})

// Users Endpoint
app.get("/users",middleware,AuthMiddleware,async(req,res)=>{
    try{
        let data = await userModel.find()
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server failed to Load"})

        console.log(err)
    }
})

// Add Food
app.post("/addFood",middleware,AuthMiddleware,async(req,res)=>{
    try{
        let data = req.body;
        let userData = await foodModel.create(req.body);
        res.status(201).send({"message":"Food Added Successfully"})
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Add Data"})
        console.log(err)
    }
})

// Connecting to database
mongoose.connect(process.env.MONGO_URL)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


// Assigning a Port Number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 3000")
})