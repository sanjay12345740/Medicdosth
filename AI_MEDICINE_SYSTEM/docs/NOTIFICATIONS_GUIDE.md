# Automatic Medicine Reminder & Caretaker Notification System

## Overview
The system automatically checks for missed medicines every minute and sends real-time notifications to caretakers via SMS and/or email.

---

## Features

### 1. **Automatic Medicine Monitoring**
- âœ… Runs every minute (configurable via cron schedule)
- âœ… Checks if it's time for any medicine
- âœ… Verifies if the medicine has been marked as taken
- âœ… Only tracks medicines within their scheduled duration

### 2. **Automatic Caretaker Notifications**
When a medicine is missed:
- ðŸ”” Console logs notification details
- ðŸ“± Sends SMS via Twilio (if configured)
- ðŸ“§ Sends Email via SendGrid (if configured)
- ðŸ’¾ Stores notification history in the system

### 3. **Notification Details**
Each notification includes:
- Patient's missed medicine name
- Dosage amount
- Scheduled time
- Current time when missed
- Caretaker's name, phone, and email

---

## How It Works

### Step 1: Add Medicines
```javascript
POST /api/medicines/add
{
    "name": "Aspirin",
    "dosage": 500,
    "frequency": "Twice a day",
    "time": "09:00",  // HH:MM format
    "duration": 7     // days
}
```

### Step 2: Add Caretakers
```javascript
POST /api/caretaker/add
{
    "name": "Dr. John",
    "phone": "+1234567890",
    "email": "john@example.com"
}
```

### Step 3: System Automatically Monitors
- Every minute, the system checks: `performMissedMedicineCheck()`
- If medicine time matches AND medicine not taken â†’ NOTIFY CARETAKER
- Notifications include timestamp, medicine details, caretaker info

### Step 4: Manual Trigger (Optional)
Users can manually check for missed medicines:
```javascript
POST /api/caretaker/check-missed
```

---

## Setting Up SMS Notifications (Twilio)

### 1. Create Twilio Account
- Go to: https://www.twilio.com/
- Sign up for free trial account
- You get $15 free credits

### 2. Get Your Credentials
- Account SID: Found in Twilio Console
- Auth Token: Found in Twilio Console
- Twilio Phone Number: Purchase a number in Twilio Console

### 3. Add to .env File
```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
```

### 4. Install Twilio Package (Optional)
```bash
npm install twilio
```

### 5. SMS Message Example
```
ðŸš¨ ALERT: Patient has missed 1 medicine(s): Aspirin at 09:15:32 AM
Dosage: 500mg
Frequency: Twice a day
Contact: [Patient Name]
```

---

## Setting Up Email Notifications (SendGrid)

### 1. Create SendGrid Account
- Go to: https://sendgrid.com/
- Sign up for free account
- You get 100 free emails per day

### 2. Get Your API Key
- Dashboard â†’ Settings â†’ API Keys
- Create new API key (Full Access recommended)
- Copy the key

### 3. Add to .env File
```
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@medicinereminder.com
```

### 4. Install SendGrid Package (Optional)
```bash
npm install @sendgrid/mail
```

### 5. Email Example
```
Subject: Medicine Reminder Alert - Patient Missed Medicine

Body:
---
ALERT: Patient has missed 1 medicine(s)

Medicine Details:
- Name: Aspirin
- Dosage: 500mg
- Frequency: Twice a day
- Scheduled Time: 09:00 AM
- Current Time: 09:15 AM
- Minutes Overdue: 15

Please check on the patient immediately.

System: medicdosth - Automated Medicine Reminder
---
```

---

## API Endpoints

### Check Missed Medicines (Manual)
```
POST /api/caretaker/check-missed
Response: List of missed medicines and notifications sent
```

### Get All Medicines
```
GET /api/medicines/list
Response: Array of all medicines with status (taken/pending)
```

### Get Caretakers
```
GET /api/caretaker/list
Response: Array of all caretakers with notification history
```

### Get Medicine Log
```
GET /api/medicines/log
Response: Complete log of when medicines were taken
```

---

## Configuration

### Change Check Frequency
In `backend/server.js`, modify the cron schedule:

```javascript
// Current: Every minute
cron.schedule('* * * * *', () => { ... });

// Examples:
// Every 5 minutes: '*/5 * * * * *'
// Every hour: '0 * * * *'
// Every day at 9 AM: '0 9 * * *'
```

### Cron Schedule Format
```
* * * * *
â”‚ â”‚ â”‚ â”‚ â”‚
â”‚ â”‚ â”‚ â”‚ â””â”€â”€â”€ Day of week (0-6, 0 = Sunday)
â”‚ â”‚ â”‚ â””â”€â”€â”€â”€â”€ Month (1-12)
â”‚ â”‚ â””â”€â”€â”€â”€â”€â”€â”€ Day of month (1-31)
â”‚ â””â”€â”€â”€â”€â”€â”€â”€â”€â”€ Hour (0-23)
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Minute (0-59)
```

---

## Testing the System

### 1. Test Without SMS/Email Setup
- System logs all notifications to console
- Perfect for testing and development
- No external API required

### 2. Manual Trigger
- Click "Check Missed Medicines Now" button
- Or make API call: `POST /api/caretaker/check-missed`
- View results immediately

### 3. Real Test with Twilio
```bash
# Set environment variables
export TWILIO_ACCOUNT_SID=your_sid
export TWILIO_AUTH_TOKEN=your_token
export TWILIO_PHONE_NUMBER=your_number

# Restart server
npm start
```

### 4. View Notifications
- Check console logs for notification details
- Check caretaker's phone for SMS
- Check caretaker's email inbox

---

## Notification Flow Diagram

```
Medicine Added (Time: 09:00)
        â†“
Every Minute Check (Cron Job)
        â†“
Is current time = medicine time? â†’ NO â†’ Continue
        â†“ YES
Is medicine marked as taken? â†’ YES â†’ Continue
        â†“ NO (MISSED!)
Create Notification Object
        â†“
Send to Caretaker(s)
        â”œâ”€ Log to Console âœ“
        â”œâ”€ Send SMS (if TWILIO setup) 
        â”œâ”€ Send Email (if SENDGRID setup)
        â””â”€ Store in Database âœ“
        â†“
Wait 1 minute â†’ Repeat
```

---

## Common Issues & Solutions

### Issue: Notifications not sending
**Solution:** 
1. Check console logs for errors
2. Verify environment variables are set
3. Check Twilio/SendGrid API keys are correct
4. Ensure .env file is in project root

### Issue: Too many notifications
**Solution:**
1. Change cron schedule to longer intervals
2. Mark medicine as taken to stop notifications
3. Remove expired medicines from list

### Issue: SMS not received
**Solution:**
1. Verify Twilio number in .env
2. Check phone number format (+1234567890)
3. Ensure Twilio account has sufficient balance

### Issue: Emails going to spam
**Solution:**
1. Set up SendGrid sender verification
2. Add SPF and DKIM records to DNS
3. Use official domain email address

---

## Integration Examples

### JavaScript (Frontend)
```javascript
// Manual trigger
async function checkMissedMedicines() {
    const response = await fetch('/api/caretaker/check-missed', {
        method: 'POST'
    });
    const data = await response.json();
    console.log(data.message);
}
```

### Node.js (Backend)
```javascript
// Automatic checking via cron
cron.schedule('*/5 * * * *', () => {
    const result = performMissedMedicineCheck();
    if (result.missedCount > 0) {
        console.log('Missed medicines detected!');
    }
});
```

---

## Production Deployment

### Recommended Settings
1. Change cron to every 30 minutes: `'0 */30 * * * *'`
2. Set up Twilio for SMS reliability
3. Set up SendGrid for email delivery
4. Use environment variables (never hardcode credentials)
5. Add error handling and retries
6. Set up monitoring/logging

### Deployment Checklist
- [ ] SMS API configured (Twilio)
- [ ] Email API configured (SendGrid)
- [ ] .env file with credentials
- [ ] Environment variables set on server
- [ ] Cron schedule adjusted for production
- [ ] Error logging enabled
- [ ] Database backups enabled

---

## Advanced Customization

### Send to Multiple Channels
The system supports:
1. Console logging (always on)
2. SMS via Twilio
3. Email via SendGrid
4. WhatsApp (via Twilio)
5. Custom webhooks

### Custom Notification Templates
Modify the notification message in `performMissedMedicineCheck()`:

```javascript
message: `ðŸš¨ ALERT: Patient has missed ${missedMedicines.length} medicine(s)...`
```

### Retry Logic
Add retry attempts for failed notifications:

```javascript
async function sendNotificationWithRetry(caretaker, notification, maxRetries = 3) {
    let attempts = 0;
    while (attempts < maxRetries) {
        try {
            sendNotificationToCaretaker(caretaker, notification);
            return true;
        } catch (error) {
            attempts++;
            await delay(5000); // Wait 5 seconds before retry
        }
    }
    return false;
}
```

---

## Support & Resources

- **Twilio Documentation:** https://www.twilio.com/docs
- **SendGrid Documentation:** https://docs.sendgrid.com
- **Node-Cron:** https://github.com/kelektiv/node-cron
- **Express.js:** https://expressjs.com

---

## License
This system is part of medicdosth - AI-Powered Medicine Recommendation System.

---

## Last Updated
February 5, 2026

---

