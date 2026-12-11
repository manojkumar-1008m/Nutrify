const mongoose = require('mongoose');
const connectDb = async()=>{
    try{
       let data = await mongoose.connect(process.env.MONGO_URL)
       console.log("Connected to Database")
    }
    catch(err){
        console.log(err,"Failed to Connect with MongoDB")
    }
    
}


module.exports = connectDb