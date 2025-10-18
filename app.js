import express from 'express'
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';



const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }))

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/assignmentHelp', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.log(err));

// User Model
const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    phone: String
}, { timestamps: true });

const User = mongoose.model('User_collection', UserSchema);

// Assignment Model
const AssignmentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    phone: String,
    subject: String,
    deadline: Date,
    description: String,
    status: { type: String, default: 'Pending' },

}, { timestamps: true });

const Assignment = mongoose.model('Assignment_Data', AssignmentSchema);

// JWT Secret
const JWT_SECRET = 'your_jwt_secret_here';

// Register User
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashedPassword, phone });
        await User.create(user);

        const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '30d' });
        res.json({ token, user: { id: user._id, name: user.name, email: user.email, phone: user.phone } });
    } catch (error) {
        console.log(error)
        res.status(400).json({ error: error.message });
    }
});

// Login User
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        // console.log(req.body);
        const user = await User.findOne({ email });
        // console.log("user data ",user)  

        if (!user) throw new Error('User not found');

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) throw new Error('Invalid credentials');

        const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '30d' });
        res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
    } catch (error) {
        console.log(error)
        res.status(400).json({ error: error.message });
    }
});

// Submit Assignment
app.post('/api/assignments', async (req, res) => {
    try {
        // console.log("req.body", req.body);
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) throw new Error('Invalid token');
        const token = authHeader.split(' ')[1];


        const decoded = jwt.verify(token, JWT_SECRET);
        const { name, phone, subject, deadline, description } = req.body;
        const assignment = await Assignment.create({  userId: decoded.id ,
        name,phone,subject,deadline:new Date(deadline),description});
     

        res.json(assignment);
    } catch (error) {
        console.log("erorr_assignment", error)
        res.status(400).json({ error: error.message });
    }
});



// Start server
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));


// Now let's update the frontend to connect to this backend: