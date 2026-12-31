require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const Alert = require('./models/Alert');
const Drill = require('./models/Drill');
const Incident = require('./models/Incident');
const Resource = require('./models/Resource');
const { authMiddleware, JWT_SECRET } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/drillora';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper to compute resource status from quantity
function computeResourceStatus(qty) {
  if (qty <= 0) return 'Depleted';
  if (qty < 20) return 'Low Stock';
  return 'Available';
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Drillora Disaster Management API',
    mongoConnected: mongoose.connection.readyState === 1
  });
});

// ========================
// AUTH ROUTES
// ========================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, location, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: ['citizen', 'responder', 'admin'].includes(role) ? role : 'citizen',
      location: location || 'Central District',
      phone: phone || ''
    });

    const token = jwt.sign(
      { id: user._id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        location: user.location,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ message: 'Unable to register user. Ensure MongoDB is running.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        location: user.location,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Login failed. Ensure MongoDB is running.' });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load profile.' });
  }
});

// ========================
// DASHBOARD OVERVIEW STATS
// ========================
app.get('/api/dashboard', authMiddleware, async (req, res) => {
  try {
    const [alerts, drills, incidents, resources] = await Promise.all([
      Alert.find().sort({ createdAt: -1 }),
      Drill.find().sort({ scheduledDate: 1 }),
      Incident.find().sort({ createdAt: -1 }),
      Resource.find().sort({ name: 1 })
    ]);

    const activeAlerts = alerts.filter((a) => a.status === 'Active').length;
    const criticalAlerts = alerts.filter((a) => a.status === 'Active' && a.severity === 'Critical').length;
    const upcomingDrills = drills.filter((d) => d.status !== 'Completed').length;
    const completedDrills = drills.filter((d) => d.status === 'Completed').length;
    const openIncidents = incidents.filter((i) => i.status !== 'Resolved').length;
    const availableResources = resources.reduce((sum, r) => sum + (r.quantity || 0), 0);

    const readinessScore = Math.min(
      100,
      Math.max(42, 65 + completedDrills * 6 - criticalAlerts * 8 - openIncidents * 2 + Math.min(resources.length * 3, 18))
    );

    res.json({
      stats: {
        activeAlerts,
        criticalAlerts,
        upcomingDrills,
        completedDrills,
        openIncidents,
        availableResources,
        readinessScore
      },
      alerts,
      drills,
      incidents,
      resources
    });
  } catch (err) {
    console.error('Dashboard error:', err.message);
    res.status(500).json({ message: 'Failed to load dashboard data.' });
  }
});

// ========================
// ALERTS CRUD
// ========================
app.get('/api/alerts', authMiddleware, async (req, res) => {
  try {
    const alerts = await Alert.find().sort({ createdAt: -1 });
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch alerts.' });
  }
});

app.post('/api/alerts', authMiddleware, async (req, res) => {
  try {
    const { title, type, severity, region, description } = req.body;
    if (!title || !type || !region) {
      return res.status(400).json({ message: 'Title, type, and region are required.' });
    }
    const alert = await Alert.create({
      title,
      type,
      severity: severity || 'Moderate',
      region,
      description: description || '',
      createdBy: req.user.id
    });
    res.status(201).json(alert);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create alert.' });
  }
});

app.patch('/api/alerts/:id', authMiddleware, async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update alert.' });
  }
});

app.delete('/api/alerts/:id', authMiddleware, async (req, res) => {
  try {
    await Alert.findByIdAndDelete(req.params.id);
    res.json({ message: 'Alert deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete alert.' });
  }
});

// ========================
// DRILLS CRUD
// ========================
app.get('/api/drills', authMiddleware, async (req, res) => {
  try {
    const drills = await Drill.find().sort({ scheduledDate: 1 });
    res.json(drills);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch drills.' });
  }
});

app.post('/api/drills', authMiddleware, async (req, res) => {
  try {
    const { title, category, scheduledDate, location, participants, notes } = req.body;
    if (!title || !scheduledDate || !location) {
      return res.status(400).json({ message: 'Title, date, and location are required.' });
    }
    const drill = await Drill.create({
      title,
      category: category || 'Evacuation',
      scheduledDate,
      location,
      participants: Number(participants) || 25,
      notes: notes || '',
      createdBy: req.user.id
    });
    res.status(201).json(drill);
  } catch (err) {
    res.status(500).json({ message: 'Failed to schedule drill.' });
  }
});

app.patch('/api/drills/:id', authMiddleware, async (req, res) => {
  try {
    const drill = await Drill.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!drill) return res.status(404).json({ message: 'Drill not found.' });
    res.json(drill);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update drill.' });
  }
});

app.delete('/api/drills/:id', authMiddleware, async (req, res) => {
  try {
    await Drill.findByIdAndDelete(req.params.id);
    res.json({ message: 'Drill removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove drill.' });
  }
});

// ========================
// INCIDENTS CRUD
// ========================
app.get('/api/incidents', authMiddleware, async (req, res) => {
  try {
    const incidents = await Incident.find().sort({ createdAt: -1 });
    res.json(incidents);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch incidents.' });
  }
});

app.post('/api/incidents', authMiddleware, async (req, res) => {
  try {
    const { title, type, severity, location, description } = req.body;
    if (!title || !type || !location || !description) {
      return res.status(400).json({ message: 'All incident fields are required.' });
    }
    const incident = await Incident.create({
      title,
      type,
      severity: severity || 'Moderate',
      location,
      description,
      reportedBy: req.user.id,
      reporterName: req.user.name || 'Community Member'
    });
    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ message: 'Failed to report incident.' });
  }
});

app.patch('/api/incidents/:id', authMiddleware, async (req, res) => {
  try {
    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!incident) return res.status(404).json({ message: 'Incident not found.' });
    res.json(incident);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update incident.' });
  }
});

// ========================
// RESOURCES CRUD
// ========================
app.get('/api/resources', authMiddleware, async (req, res) => {
  try {
    const resources = await Resource.find().sort({ name: 1 });
    res.json(resources);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch resources.' });
  }
});

app.post('/api/resources', authMiddleware, async (req, res) => {
  try {
    const { name, category, quantity, unit, location } = req.body;
    const qty = Number(quantity);
    if (!name || Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Resource name and valid quantity are required.' });
    }
    const resource = await Resource.create({
      name,
      category: category || 'Medical',
      quantity: qty,
      unit: unit || 'units',
      location: location || 'Main Depot',
      status: computeResourceStatus(qty)
    });
    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add resource.' });
  }
});

app.patch('/api/resources/:id', authMiddleware, async (req, res) => {
  try {
    const qty = Math.max(0, Number(req.body.quantity));
    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { quantity: qty, status: computeResourceStatus(qty) },
      { new: true }
    );
    if (!resource) return res.status(404).json({ message: 'Resource not found.' });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update resource.' });
  }
});

app.delete('/api/resources/:id', authMiddleware, async (req, res) => {
  try {
    await Resource.findByIdAndDelete(req.params.id);
    res.json({ message: 'Resource deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete resource.' });
  }
});

// SPA Fallback for frontend routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Connect to MongoDB and start server
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB at', MONGO_URI);
  })
  .catch((err) => {
    console.warn('⚠️  MongoDB connection warning:', err.message);
    console.warn('   Start MongoDB locally or update MONGO_URI in .env to enable database persistence.');
  })
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Drillora server running at http://localhost:${PORT}`);
    });
  });
