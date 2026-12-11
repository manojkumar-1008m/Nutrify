const foodModel = require('../Models/FoodSchema');

const Foods = async (req, res) => {
    try {
        const data = await foodModel.find();
        return res.send(data);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to load foods right now.' });
    }
};

const Search = async (req, res) => {
    try {
        const data = await foodModel.find({ name: { $regex: req.params.name, $options: 'i' } });
        if (!data.length) {
            return res.status(404).send({ message: 'Food item not found.' });
        }
        return res.send(data);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to search foods right now.' });
    }
};

const addNewFood = async (req, res) => {
    try {
        const food = await foodModel.create(req.body);
        return res.status(201).send({ message: 'Food added successfully.', food });
    } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') {
            return res.status(400).send({ message: err.message });
        }
        console.error(err);
        return res.status(500).send({ message: 'Unable to add this food right now.' });
    }
};

module.exports = { Foods, Search, addNewFood };
