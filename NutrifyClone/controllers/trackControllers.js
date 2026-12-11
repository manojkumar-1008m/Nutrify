const trackModel = require('../Models/trackSchema');

const parseApiDate = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!match) return null;

    const [, year, month, day] = match;
    const parsedDate = new Date(Number(year), Number(month) - 1, Number(day));
    if (parsedDate.getFullYear() !== Number(year) || parsedDate.getMonth() !== Number(month) - 1 || parsedDate.getDate() !== Number(day)) {
        return null;
    }
    return `${parsedDate.getDate()}/${parsedDate.getMonth() + 1}/${parsedDate.getFullYear()}`;
};

const addFoodToTrack = async (req, res) => {
    const { foodId, date, quantity, mealType = 'Snack' } = req.body;
    const storedDate = parseApiDate(date);
    if (!foodId || !storedDate || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
        return res.status(400).send({ message: 'A food, valid date, and positive quantity are required.' });
    }

    try {
        const track = await trackModel.create({
            userId: req.user.id,
            foodId,
            date: storedDate,
            quantity,
            mealType
        });
        return res.status(201).send({ message: 'Food added to your day.', track });
    } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') {
            return res.status(400).send({ message: err.message });
        }
        console.error(err);
        return res.status(500).send({ message: 'Unable to add this food right now.' });
    }
};

const trackFood = async (req, res) => {
    const { id } = req.params;
    if (id !== req.user.id) {
        return res.status(403).send({ message: 'You can only view your own food log.' });
    }

    try {
        const data = await trackModel.find({ userId: id });
        return res.status(200).send(data);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to load your food log.' });
    }
};

const trackFoodDate = async (req, res) => {
    const { id, date: dateParam } = req.params;
    if (id !== req.user.id) {
        return res.status(403).send({ message: 'You can only view your own food log.' });
    }

    const storedDate = parseApiDate(dateParam);
    if (!storedDate) {
        return res.status(400).send({ message: 'Please provide a valid date.' });
    }

    try {
        const data = await trackModel.find({ userId: id, date: storedDate }).populate('foodId');
        return res.status(200).send(data);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Unable to load your food log.' });
    }
};

const deleteFoodFromTrack = async (req, res) => {
    try {
        const track = await trackModel.findOneAndDelete({
            _id: req.params.trackId,
            userId: req.user.id
        });
        if (!track) {
            return res.status(404).send({ message: 'This meal could not be found in your food log.' });
        }
        return res.status(200).send({ message: 'Meal removed from your food log.' });
    } catch (err) {
        if (err.name === 'CastError') {
            return res.status(400).send({ message: 'Invalid meal identifier.' });
        }
        console.error(err);
        return res.status(500).send({ message: 'Unable to remove this meal right now.' });
    }
};

module.exports = { addFoodToTrack, trackFood, trackFoodDate, deleteFoodFromTrack };
