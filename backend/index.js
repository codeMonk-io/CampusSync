require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const commentRoutes = require('./routes/comments');
const createRegistrationRoutes = require('./routes/registrations');
const calendarRoutes = require('./routes/calendar');
const Event = require('./models/Event');
const reminderCron = require('./cron/reminderCron');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  socket.on('join-event', (eventId) => {
    socket.join(eventId);
  });

  socket.on('disconnect', () => {});
});

// Make io accessible to routes
app.set('io', io);

app.use(cors());
app.use(express.json());

// ================= ROUTES =================
// Auth:          /api/auth/register, /api/auth/login, /api/auth/me
// Events:        /api/events, /api/events/:id, /api/events/trending, /api/events/recommended
// Comments:      /api/events/:id/comments, /api/comments/:commentId
// Registrations: /api/events/:id/register, /api/events/:id/registrations, /api/registrations/my
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api', commentRoutes);
app.use('/api', createRegistrationRoutes(io));
app.use('/api/calendar', calendarRoutes);

app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

app.use(errorHandler);

const seedDatabase = async () => {
  try {
    const count = await Event.countDocuments();

    if (count === 0) {
      await Event.insertMany([
        {
          title: "Tech Innovators Forum",
          description: "Tech talks and networking with industry leaders",
          notices: ["Bring your student ID for entry", "Refreshments will be provided"],
          type: "Seminar",
          status: "Upcoming",
          venue: "Auditorium",
          date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
        },
        {
          title: "Web Dev Workshop",
          description: "Hands-on web development workshop",
          notices: ["Laptop required", "Pre-install Node.js v18+"],
          type: "Workshop",
          status: "Upcoming",
          venue: "Lab 101",
          date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
        },
        {
          title: "Campus Hackathon 2026",
          description: "48-hour coding marathon",
          notices: ["Team size: 2-4 members", "Registration closes 2 days before the event"],
          type: "Hackathon",
          status: "Upcoming",
          venue: "Innovation Hub",
          date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
        },
        {
          title: "AI & ML Symposium",
          description: "Exploring artificial intelligence frontiers",
          notices: [],
          type: "Seminar",
          status: "Upcoming",
          venue: "Grand Hall",
          date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000)
        }
      ]);

      console.log('Seeded 4 dummy events');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
};

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MONGO_URI is not defined');
  process.exit(1);
}

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas');

    seedDatabase();

    // Start the reminder cron job after DB connection is established
    // This ensures Mongoose queries work when the cron ticks
    reminderCron.start();

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });