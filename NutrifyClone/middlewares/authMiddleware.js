const jwt  = require('jsonwebtoken')

const middleware = (req,res,next)=>{
    let auth = req.headers.authorization
    if(!auth){
        return res.status(401).send({"message":"Unauthorized User"})
    }
    else{
        let token = auth.split(" ")[1];
        if(!token){
            return res.status(401).send({"message":"Unauthorized User"})
        }
        else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    req.user = success;
                    next()
                }
                else{
                    return res.status(401).send({"message":"Invalid or expired token."})
                }
            })
        }
    }
}

const adminMiddleware = (req,res,next)=>{
    if(req.user.role != "admin"){
        return res.status(403).send("Only Admins")
    }
    else{
        next()
    }
}

module.exports = {middleware,adminMiddleware};