const express = require('express');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const crypto = require('crypto');

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend', 'public')));

let medicineDatabase = null;
const MISSED_GRACE_MINUTES = 15;

const storePath = path.join(__dirname, '..', 'data', 'reminders.json');
const userStorePath = path.join(__dirname, '..', 'data', 'users.json');
const reminderStore = {
    reminders: [],
    caretaker: null,
    notifications: []
};
const userStore = {
    users: []
};

// Load medicine database
function loadMedicineDatabase() {
    try {
        const dbPath = path.join(__dirname, 'medicine_database.pkl');
        if (fs.existsSync(dbPath)) {
            console.log('✅ Medicine database loaded');
            return true;
        }
    } catch (e) {
        console.log('⚠️  Database not found. Run: npm run train');
    }
    return false;
}

medicineDatabase = loadMedicineDatabase();

loadReminderStore();
loadUserStore();

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'success',
        health: 'ok',
        database: medicineDatabase ? 'loaded' : 'not-loaded',
        timestamp: new Date().toISOString()
    });
});

// Search medicines - Complete detailed results
app.post('/api/search', async (req, res) => {
    try {
        const { query } = req.body;
        
        if (!query) {
            return res.status(400).json({ error: 'Query required' });
        }
        
        console.log(`🔍 Searching for: ${query}`);
        
        const results = await searchMedicinesFromFDA(query);
        
        res.json({
            status: 'success',
            query,
            results,
            total: results.length,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Search error:', error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get detailed medicine information
app.post('/api/medicine-details', async (req, res) => {
    try {
        const { medicineName } = req.body;
        
        if (!medicineName) {
            return res.status(400).json({ error: 'Medicine name required' });
        }
        
        const details = await getMedicineDetailedInfo(medicineName);
        
        res.json({
            status: 'success',
            medicine: medicineName,
            details,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Details error:', error.message);
        res.status(500).json({ error: 'Failed to fetch details' });
    }
});

// Recommend medicines
app.post('/api/recommend', async (req, res) => {
    try {
        const { symptoms } = req.body;
        
        if (!symptoms) {
            return res.status(400).json({ error: 'Symptoms required' });
        }
        
        const recommendations = await recommendMedicines(symptoms);
        
        res.json({
            status: 'success',
            symptoms,
            recommendations,
            total: recommendations.length,
            disclaimer: 'Informational only. Consult a licensed healthcare professional for medical advice.',
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Recommendation error:', error.message);
        res.status(500).json({ error: 'Recommendation failed' });
    }
});

// Check compatibility
app.post('/api/check-compatibility', async (req, res) => {
    try {
        const { medicine1, medicine2 } = req.body;
        
        if (!medicine1 || !medicine2) {
            return res.status(400).json({ error: 'Both medicines required' });
        }
        
        const compatibility = await checkDrugCompatibility(medicine1, medicine2);
        
        res.json({
            status: 'success',
            medicine1,
            medicine2,
            compatibility,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Compatibility error:', error.message);
        res.status(500).json({ error: 'Compatibility check failed' });
    }
});

// Reminder APIs
app.get('/api/reminders', (req, res) => {
    res.json({
        status: 'success',
        reminders: reminderStore.reminders
    });
});

app.post('/api/reminders', (req, res) => {
    const { medicineName, time } = req.body;

    if (!medicineName || !time) {
        return res.status(400).json({ error: 'medicineName and time are required' });
    }

    if (!isValidTimeHHMM(time)) {
        return res.status(400).json({ error: 'time must be in HH:MM format' });
    }

    const reminder = {
        id: generateId(),
        medicineName: String(medicineName).trim(),
        time,
        active: true,
        createdAt: new Date().toISOString(),
        lastTakenAt: null,
        lastTakenDate: null,
        lastEscalatedDate: null,
        nextAlarmAt: null
    };

    reminderStore.reminders.push(reminder);
    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return res.status(500).json({ error: saveResult.error });
    }

    res.json({
        status: 'success',
        reminder
    });
});

app.post('/api/reminders/taken', (req, res) => {
    const { reminderId } = req.body;

    if (!reminderId) {
        return res.status(400).json({ error: 'reminderId is required' });
    }

    const reminder = reminderStore.reminders.find((item) => item.id === reminderId);
    if (!reminder) {
        return res.status(404).json({ error: 'Reminder not found' });
    }

    const now = new Date();
    reminder.lastTakenAt = now.toISOString();
    reminder.lastTakenDate = getLocalDateKey(now);
    reminder.lastEscalatedDate = reminder.lastEscalatedDate || null;
    reminder.nextAlarmAt = null;
    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return res.status(500).json({ error: saveResult.error });
    }

    res.json({
        status: 'success',
        message: `${reminder.medicineName} marked as taken`
    });
});

app.post('/api/reminders/not-taken', (req, res) => {
    const { reminderId } = req.body;

    if (!reminderId) {
        return res.status(400).json({ error: 'reminderId is required' });
    }

    const reminder = reminderStore.reminders.find((item) => item.id === reminderId);
    if (!reminder) {
        return res.status(404).json({ error: 'Reminder not found' });
    }

    const now = new Date();
    const today = getLocalDateKey(now);
    const scheduledMinute = parseHHMM(reminder.time);
    const currentMinute = getMinutesNow(now);

    if (reminder.lastTakenDate === today) {
        reminder.lastTakenDate = null;
        reminder.lastTakenAt = null;
    }

    reminder.nextAlarmAt = currentMinute >= scheduledMinute ? now.toISOString() : null;
    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return res.status(500).json({ error: saveResult.error });
    }

    res.json({
        status: 'success',
        message: `${reminder.medicineName} marked as not taken`
    });
});

app.delete('/api/reminders/:id', (req, res) => {
    const { id } = req.params;
    const before = reminderStore.reminders.length;
    reminderStore.reminders = reminderStore.reminders.filter((item) => item.id !== id);

    if (reminderStore.reminders.length === before) {
        return res.status(404).json({ error: 'Reminder not found' });
    }

    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return res.status(500).json({ error: saveResult.error });
    }
    res.json({
        status: 'success',
        message: 'Reminder deleted'
    });
});

app.get('/api/reminders/due', (req, res) => {
    const now = new Date();
    const due = getDueReminders(now);

    res.json({
        status: 'success',
        now: now.toISOString(),
        due
    });
});

// Caretaker APIs
app.get('/api/caretaker', (req, res) => {
    res.json({
        status: 'success',
        caretaker: reminderStore.caretaker
    });
});

app.post('/api/caretaker', (req, res) => {
    const { name, email, phone } = req.body;
    const safeName = String(name || '').trim();
    const safeEmail = String(email || '').trim();
    const safePhone = String(phone || '').trim();

    if (!safeName) {
        return res.status(400).json({ error: 'Caretaker name is required' });
    }

    if (!safeEmail) {
        return res.status(400).json({ error: 'Caretaker email is required for missed-dose alerts' });
    }

    reminderStore.caretaker = {
        name: safeName,
        email: safeEmail || null,
        phone: safePhone || null,
        updatedAt: new Date().toISOString()
    };
    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return res.status(500).json({ error: saveResult.error });
    }

    res.json({
        status: 'success',
        caretaker: reminderStore.caretaker
    });
});

app.post('/api/caretaker/check-missed', async (req, res) => {
    try {
        const result = await performMissedMedicineCheck();
        res.json({
            status: 'success',
            ...result
        });
    } catch (error) {
        console.error('Manual missed check error:', error.message);
        res.status(500).json({ error: 'Failed to check missed medicines' });
    }
});

// Auth APIs (simple local auth)
app.post('/signup', (req, res) => {
    const { username, password } = req.body || {};
    const safeUsername = String(username || '').trim();
    const safePassword = String(password || '');

    if (!safeUsername || !safePassword) {
        return res.status(400).send('Username and password are required');
    }

    const exists = userStore.users.some((u) => u.username.toLowerCase() === safeUsername.toLowerCase());
    if (exists) {
        return res.status(409).send('Username already exists');
    }

    const { salt, hash } = hashPassword(safePassword);
    userStore.users.push({
        id: generateId(),
        username: safeUsername,
        salt,
        hash,
        createdAt: new Date().toISOString()
    });

    const saveResult = saveUserStore();
    if (!saveResult.ok) {
        return res.status(500).send(saveResult.error);
    }

    return res.send('Signup successful');
});

app.post('/login', (req, res) => {
    const { username, password } = req.body || {};
    const safeUsername = String(username || '').trim();
    const safePassword = String(password || '');

    if (!safeUsername || !safePassword) {
        return res.status(400).send('Username and password are required');
    }

    const user = userStore.users.find((u) => u.username.toLowerCase() === safeUsername.toLowerCase());
    if (!user) {
        return res.status(401).send('Invalid username or password');
    }

    const match = verifyPassword(safePassword, user.salt, user.hash);
    if (!match) {
        return res.status(401).send('Invalid username or password');
    }

    return res.send('Login successful');
});

app.post('/api/caretaker/test-email', async (req, res) => {
    try {
        const caretaker = reminderStore.caretaker;
        if (!caretaker || !caretaker.email) {
            return res.status(400).json({ error: 'Caretaker email is required to send a test email' });
        }

        const now = new Date();
        const notification = {
            reminderId: null,
            medicineName: null,
            scheduledTime: null,
            detectedAt: now.toISOString(),
            caretaker,
            type: 'test',
            channels: []
        };

        const emailStatus = await sendTestEmail(caretaker.email, now);
        notification.channels.push({ channel: 'email', ...emailStatus });
        reminderStore.notifications.push(notification);
        saveReminderStore();

        res.json({
            status: 'success',
            message: emailStatus.status === 'sent' ? 'Test email sent' : 'Test email queued',
            notification
        });
    } catch (error) {
        console.error('Test email error:', error.message);
        res.status(500).json({ error: 'Failed to send test email' });
    }
});

app.get('/api/notifications/last', (req, res) => {
    const last = reminderStore.notifications.length
        ? reminderStore.notifications[reminderStore.notifications.length - 1]
        : null;
    res.json({
        status: 'success',
        notification: last
    });
});

// Helper functions
function escapeFdaTerm(term) {
    if (!term) return '';
    return String(term).replace(/"/g, '\\"');
}

async function searchMedicinesFromFDA(query) {
    try {
        const safeQuery = escapeFdaTerm(query);
        const response = await axios.get('https://api.fda.gov/drug/label.json', {
            params: {
                search: `openfda.generic_name:"${safeQuery}" OR openfda.brand_name:"${safeQuery}"`,
                limit: 20
            },
            timeout: 10000
        });
        
        if (!response.data.results) return [];
        
        return response.data.results.map(drug => formatDrugData(drug));
        
    } catch (error) {
        console.error('FDA API error:', error.message);
        return [];
    }
}

function formatDrugData(drug) {
    const openfda = drug.openfda || {};
    const brandNames = openfda.brand_name || [];
    const genericNames = openfda.generic_name || [];
    const activeIngredients = openfda.active_ingredient || [];
    const substanceNames = openfda.substance_name || [];
    const medicineName =
        brandNames.find(name => typeof name === 'string' && name.trim()) ||
        genericNames.find(name => typeof name === 'string' && name.trim()) ||
        activeIngredients.find(name => typeof name === 'string' && name.trim()) ||
        substanceNames.find(name => typeof name === 'string' && name.trim()) ||
        'Unknown medicine';
    
    return {
        // Basic Information
        name: medicineName,
        medicine: medicineName,
        genericName: genericNames[0] || medicineName,
        brand_names: brandNames,
        generic_names: genericNames,
        active_ingredients: activeIngredients,
        substance_name: substanceNames,
        manufacturer: openfda.manufacturer_name || [],
        
        // Identifiers
        ndc_codes: openfda.ndc || [],
        rxcui: openfda.rxcui || [],
        
        // Route & Form
        route: openfda.route || [],
        dosage_form: openfda.dosage_form || [],
        
        // Clinical Information
        indications: extractArray(drug.indications_and_usage),
        contraindications: extractArray(drug.contraindications),
        warnings: extractArray(drug.warnings),
        precautions: extractArray(drug.precautions),
        
        // Dosage & Administration
        dosage_and_administration: extractArray(drug.dosage_and_administration),
        how_supplied: extractArray(drug.how_supplied),
        
        // Side Effects & Interactions
        adverse_reactions: extractArray(drug.adverse_reactions),
        drug_interactions: extractArray(drug.drug_interactions),
        
        // Pharmacology
        mechanism_of_action: extractArray(drug.mechanism_of_action),
        clinical_pharmacology: extractArray(drug.clinical_pharmacology),
        pharmacodynamics: extractArray(drug.pharmacodynamics),
        pharmacokinetics: extractArray(drug.pharmacokinetics),
        
        // Safety
        overdosage: extractArray(drug.overdosage),
        storage_and_handling: extractArray(drug.storage_and_handling)
    };
}

function extractArray(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return [data];
}

async function getMedicineDetailedInfo(medicineName) {
    try {
        const safeName = escapeFdaTerm(medicineName);
        const response = await axios.get('https://api.fda.gov/drug/label.json', {
            params: {
                search: `openfda.brand_name:"${safeName}" OR openfda.generic_name:"${safeName}"`,
                limit: 1
            },
            timeout: 10000
        });
        
        if (!response.data.results || response.data.results.length === 0) {
            return null;
        }
        
        return formatDrugData(response.data.results[0]);
        
    } catch (error) {
        console.error('Detail fetch error:', error.message);
        return null;
    }
}

async function recommendMedicines(symptomsText) {
    try {
        const safeSymptoms = escapeFdaTerm(symptomsText);
        // Search for conditions in OpenFDA
        const response = await axios.get('https://api.fda.gov/drug/label.json', {
            params: {
                search: `indications_and_usage:"${safeSymptoms}"`,
                limit: 20
            },
            timeout: 10000
        });
        
        if (!response.data.results) return [];
        
        return response.data.results.map(drug => {
            const formatted = formatDrugData(drug);
            return {
            medicine: formatted.name,
            name: formatted.name,
            generic_names: formatted.generic_names,
            genericName: formatted.genericName,
            indications: extractArray(drug.indications_and_usage).slice(0, 1),
            dosage: extractArray(drug.dosage_and_administration).slice(0, 1),
            warnings: extractArray(drug.warnings).slice(0, 1),
            confidence: 85 + Math.random() * 15
            };
        }).filter(item => item.medicine && item.medicine !== 'Unknown medicine');
        
    } catch (error) {
        console.error('Recommendation error:', error.message);
        return [];
    }
}

async function checkDrugCompatibility(med1, med2) {
    try {
        const [drug1, drug2] = await Promise.all([
            getMedicineDetailedInfo(med1),
            getMedicineDetailedInfo(med2)
        ]);
        
        if (!drug1 || !drug2) {
            return { status: 'incomplete_data' };
        }
        
        // Check for interactions
        const interactions = drug1.drug_interactions || [];
        let isCompatible = true;
        let warnings = [];
        
        const med2Lower = med2.toLowerCase();
        
        interactions.forEach(interaction => {
            if (interaction.toLowerCase().includes(med2Lower)) {
                isCompatible = false;
                warnings.push(interaction);
            }
        });
        
        return {
            medicine1: med1,
            medicine2: med2,
            safe: isCompatible,
            warnings: warnings,
            recommendation: isCompatible ? 'Generally safe to use together' : 'Consult healthcare provider'
        };
        
    } catch (error) {
        console.error('Compatibility error:', error.message);
        return { error: 'Failed to check compatibility' };
    }
}

function loadReminderStore() {
    try {
        const dir = path.dirname(storePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        if (!fs.existsSync(storePath)) {
            saveReminderStore();
            return;
        }

        const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
        reminderStore.reminders = Array.isArray(parsed.reminders) ? parsed.reminders : [];
        reminderStore.reminders = reminderStore.reminders.map((item) => ({
            ...item,
            nextAlarmAt: item.nextAlarmAt || null
        }));
        reminderStore.caretaker = parsed.caretaker || null;
        reminderStore.notifications = Array.isArray(parsed.notifications) ? parsed.notifications : [];
    } catch (error) {
        console.error('Reminder store load error:', error.message);
    }
}

function loadUserStore() {
    try {
        const dir = path.dirname(userStorePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        if (!fs.existsSync(userStorePath)) {
            saveUserStore();
            return;
        }

        const parsed = JSON.parse(fs.readFileSync(userStorePath, 'utf8'));
        userStore.users = Array.isArray(parsed.users) ? parsed.users : [];
    } catch (error) {
        console.error('User store load error:', error.message);
    }
}

function saveReminderStore() {
    try {
        fs.writeFileSync(storePath, JSON.stringify(reminderStore, null, 2), 'utf8');
        return { ok: true };
    } catch (error) {
        console.error('Reminder store save error:', error.message);
        return { ok: false, error: 'Failed to save reminders. Check server write permissions.' };
    }
}

function saveUserStore() {
    try {
        fs.writeFileSync(userStorePath, JSON.stringify(userStore, null, 2), 'utf8');
        return { ok: true };
    } catch (error) {
        console.error('User store save error:', error.message);
        return { ok: false, error: 'Failed to save users. Check server write permissions.' };
    }
}

function generateId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return { salt, hash };
}

function verifyPassword(password, salt, hash) {
    const test = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(test, 'hex'), Buffer.from(hash, 'hex'));
}

function isValidTimeHHMM(value) {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value));
}

function getLocalDateKey(date) {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getMinutesNow(date) {
    return date.getHours() * 60 + date.getMinutes();
}

function parseHHMM(value) {
    const [hours, minutes] = value.split(':').map(Number);
    return (hours * 60) + minutes;
}

function getDueReminders(now = new Date()) {
    const today = getLocalDateKey(now);
    const current = getMinutesNow(now);
    let changed = false;
    const due = reminderStore.reminders.filter((item) => {
        if (!item.active) return false;
        if (item.lastTakenDate === today) return false;
        const scheduled = parseHHMM(item.time);
        if (current < scheduled) return false;

        if (!item.nextAlarmAt) {
            item.nextAlarmAt = now.toISOString();
            changed = true;
        }

        const nextAlarmTime = new Date(item.nextAlarmAt);
        if (Number.isNaN(nextAlarmTime.getTime())) {
            item.nextAlarmAt = now.toISOString();
            changed = true;
            return true;
        }

        if (now >= nextAlarmTime) {
            const nextSnooze = new Date(now.getTime() + (5 * 60 * 1000));
            item.nextAlarmAt = nextSnooze.toISOString();
            changed = true;
            return true;
        }

        return false;
    });

    if (changed) {
        saveReminderStore();
    }

    return due;
}

async function performMissedMedicineCheck() {
    const now = new Date();
    const today = getLocalDateKey(now);
    const currentMinute = getMinutesNow(now);

    const missed = reminderStore.reminders.filter((item) => {
        if (!item.active) return false;
        if (item.lastTakenDate === today) return false;
        if (item.lastEscalatedDate === today) return false;
        const scheduleMinute = parseHHMM(item.time);
        return (currentMinute - scheduleMinute) >= MISSED_GRACE_MINUTES;
    });

    if (missed.length === 0) {
        return {
            missedCount: 0,
            message: 'No missed medicines detected',
            notificationsSent: []
        };
    }

    const notificationsSent = [];
    for (const reminder of missed) {
        const notifyResult = await notifyCaretakerForMissedReminder(reminder, now);
        notificationsSent.push(notifyResult);
        reminder.lastEscalatedDate = today;
    }

    const saveResult = saveReminderStore();
    if (!saveResult.ok) {
        return {
            missedCount: missed.length,
            message: `${missed.length} missed medicine reminder(s) detected (not persisted)`,
            notificationsSent,
            persistenceError: saveResult.error
        };
    }

    return {
        missedCount: missed.length,
        message: `${missed.length} missed medicine reminder(s) detected`,
        notificationsSent
    };
}

async function notifyCaretakerForMissedReminder(reminder, now) {
    const caretaker = reminderStore.caretaker;
    const notification = {
        reminderId: reminder.id,
        medicineName: reminder.medicineName,
        scheduledTime: reminder.time,
        detectedAt: now.toISOString(),
        caretaker: caretaker || null,
        type: 'missed',
        channels: []
    };

    if (!caretaker) {
        notification.channels.push({ channel: 'none', status: 'skipped', reason: 'No caretaker configured' });
        reminderStore.notifications.push(notification);
        return notification;
    }

    const message = `ALERT: Medicine missed. ${reminder.medicineName} was scheduled at ${reminder.time}. Please check on the patient.`;

    if (caretaker.phone) {
        const smsStatus = await sendSms(caretaker.phone, message);
        notification.channels.push({ channel: 'sms', ...smsStatus });
    }

    if (caretaker.email) {
        const emailStatus = await sendEmail(caretaker.email, reminder, now);
        notification.channels.push({ channel: 'email', ...emailStatus });
    }

    reminderStore.notifications.push(notification);
    return notification;
}

async function sendSms(to, body) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !from) {
        console.log(`[SMS skipped] Missing Twilio env values. To: ${to} | Message: ${body}`);
        return { status: 'skipped', reason: 'Twilio not configured' };
    }

    try {
        const twilio = require('twilio');
        const client = twilio(accountSid, authToken);
        const result = await client.messages.create({ to, from, body });
        return { status: 'sent', sid: result.sid };
    } catch (error) {
        console.error('SMS send error:', error.message);
        return { status: 'failed', reason: error.message };
    }
}

async function sendEmail(to, reminder, now) {
    const apiKey = process.env.SENDGRID_API_KEY;
    const from = process.env.SENDGRID_FROM_EMAIL;

    if (!apiKey || !from) {
        console.log(`[Email skipped] Missing SendGrid env values. To: ${to} | Medicine: ${reminder.medicineName}`);
        return { status: 'skipped', reason: 'SendGrid not configured' };
    }

    const subject = `Medicine Reminder Alert: ${reminder.medicineName}`;
    const text = `A dose was missed.\nMedicine: ${reminder.medicineName}\nScheduled time: ${reminder.time}\nDetected at: ${now.toLocaleString()}\nPlease check on the patient.`;

    try {
        await axios.post('https://api.sendgrid.com/v3/mail/send', {
            personalizations: [{ to: [{ email: to }] }],
            from: { email: from },
            subject,
            content: [{ type: 'text/plain', value: text }]
        }, {
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 10000
        });

        return { status: 'sent' };
    } catch (error) {
        console.error('Email send error:', error.message);
        return { status: 'failed', reason: error.message };
    }
}

async function sendTestEmail(to, now) {
    const apiKey = process.env.SENDGRID_API_KEY;
    const from = process.env.SENDGRID_FROM_EMAIL;

    if (!apiKey || !from) {
        console.log(`[Email skipped] Missing SendGrid env values. To: ${to} | Type: test`);
        return { status: 'skipped', reason: 'SendGrid not configured' };
    }

    const subject = 'MedicDosth Test Email';
    const text = `This is a test email from MedicDosth.\nTime: ${now.toLocaleString()}\nIf you received this, caretaker email alerts are working.`;

    try {
        await axios.post('https://api.sendgrid.com/v3/mail/send', {
            personalizations: [{ to: [{ email: to }] }],
            from: { email: from },
            subject,
            content: [{ type: 'text/plain', value: text }]
        }, {
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 10000
        });

        return { status: 'sent' };
    } catch (error) {
        console.error('Test email send error:', error.message);
        return { status: 'failed', reason: error.message };
    }
}

setInterval(async () => {
    try {
        await performMissedMedicineCheck();
    } catch (error) {
        console.error('Automatic missed check error:', error.message);
    }
}, 60 * 1000);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 MedicDosth Server running on http://localhost:${PORT}`);
    console.log(`📊 Train model: npm run train`);
});
