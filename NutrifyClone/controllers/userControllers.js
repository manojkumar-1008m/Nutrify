const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../Models/UserSchema');

const publicUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role
});

const createToken = (user) => jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email, name: user.name },
    process.env.secret_key,
    { expiresIn: '7d' }
);

const Users = async (req, res) => {
    try {
        const users = await userModel.find()
            .select('name email age height weight role createdAt')
            .sort({ createdAt: -1 })
            .lean();
        return res.status(200).send(users);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to load user details right now.' });
    }
};

const Register = async (req, res) => {
    const { name, age, email, password, height, weight } = req.body;
    if (!name || !age || !email || !password || !height || !weight) {
        return res.status(400).send({ message: 'Name, age, email, password, height, and weight are required.' });
    }
    if (!process.env.secret_key) {
        return res.status(500).send({ message: 'Authentication is not configured on the server.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await userModel.create({
            name,
            age,
            email,
            password: hashedPassword,
            height,
            weight,
            role: 'user'
        });
        return res.status(201).send({
            message: 'Your account was created successfully.',
            token: createToken(user),
            user: publicUser(user)
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).send({ message: 'An account with this email already exists.' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).send({ message: Object.values(err.errors).map((error) => error.message).join(' ') });
        }
        console.error(err);
        return res.status(500).send({ message: 'Unable to create your account right now.' });
    }
};

const Login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).send({ message: 'Email and password are required.' });
    }
    if (!process.env.secret_key) {
        return res.status(500).send({ message: 'Authentication is not configured on the server.' });
    }

    try {
        const user = await userModel.findOne({ email });
        const validPassword = user && await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).send({ message: 'Invalid email or password.' });
        }
        return res.status(200).send({
            message: 'Welcome back.',
            token: createToken(user),
            user: publicUser(user)
        });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to sign in right now.' });
    }
};

module.exports = { Login, Register, Users };
