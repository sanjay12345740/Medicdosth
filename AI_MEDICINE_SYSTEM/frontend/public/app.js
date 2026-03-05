// ============================================
// MEDICINE RECOMMENDATION SYSTEM
// Frontend JavaScript
// ============================================

const API_URL = "http://localhost:3000/api";

// ============================================
// SECTION NAVIGATION
// ============================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = link.getAttribute("href").substring(1);
        showSection(targetId);
        
        // Update active nav link
        document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
        link.classList.add("active");
    });
});

function showSection(sectionId) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active");
    });
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showSpinner(show = true) {
    const spinner = document.getElementById("loadingSpinner");
    if (spinner) {
        spinner.style.display = show ? "flex" : "none";
    }
}

function formatText(text) {
    if (!text) return "Not specified";
    // Truncate long text
    if (text.length > 500) {
        return text.substring(0, 500) + "...";
    }
    return text;
}

function sanitizeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// SEARCH FUNCTIONALITY
// ============================================

const searchForm = document.getElementById("searchForm");
if (searchForm) {
    searchForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const query = document.getElementById("medicineName").value.trim();
        
        if (!query) {
            alert("Please enter a medicine name");
            return;
        }
        
        await searchMedicines(query);
    });
}

async function searchMedicines(query) {
    showSpinner(true);
    const resultsDiv = document.getElementById("searchResults");
    
    try {
        const response = await fetch(`${API_URL}/search`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, limit: 10 })
        });
        
        const data = await response.json();
        
        const results = data.results || data.medicines || [];
        if (data.status === "success" && results.length > 0) {
            displaySearchResults(results);
        } else {
            resultsDiv.innerHTML = `<div class="error">âŒ No medicines found for "${query}". Try a different search.</div>`;
        }
    } catch (error) {
        resultsDiv.innerHTML = `<div class="error">âŒ Error: ${error.message}</div>`;
        console.error("Search error:", error);
    } finally {
        showSpinner(false);
    }
}

function displaySearchResults(medicines) {
    const resultsDiv = document.getElementById("searchResults");
    resultsDiv.innerHTML = "";
    
    medicines.forEach((med, index) => {
        const card = document.createElement("div");
        card.className = "medicine-card";
        card.innerHTML = `
            <div class="medicine-header">
                <div>
                    <div class="medicine-name">${index + 1}. ${sanitizeHtml(med.name)}</div>
                    ${med.genericName ? `<p style="color: #666; margin-top: 0.5rem;"><strong>Generic:</strong> ${sanitizeHtml(med.genericName)}</p>` : ""}
                </div>
            </div>
            
            ${med.manufacturer ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ­ Manufacturer</div>
                    <div class="medicine-detail-content">${sanitizeHtml(med.manufacturer)}</div>
                </div>
            ` : ""}
            
            ${med.indications ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ’Š Indications & Usage</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.indications))}</div>
                </div>
            ` : ""}
            
            ${med.dosage ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ“‹ Dosage & Administration</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.dosage))}</div>
                </div>
            ` : ""}
            
            ${med.sideEffects ? `
                <div class="medicine-detail" style="border-left-color: var(--warning);">
                    <div class="medicine-detail-label" style="color: var(--warning);">âš ï¸ Side Effects</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.sideEffects))}</div>
                </div>
            ` : ""}
            
            ${med.warnings ? `
                <div class="medicine-detail" style="border-left-color: var(--danger);">
                    <div class="medicine-detail-label" style="color: var(--danger);">ðŸš¨ Warnings</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.warnings))}</div>
                </div>
            ` : ""}
            
            ${med.contraindications ? `
                <div class="medicine-detail" style="border-left-color: var(--danger);">
                    <div class="medicine-detail-label" style="color: var(--danger);">âŒ Contraindications</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.contraindications))}</div>
                </div>
            ` : ""}
            
            ${med.interactions ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ”— Drug Interactions</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.interactions))}</div>
                </div>
            ` : ""}
        `;
        resultsDiv.appendChild(card);
    });
}

// ============================================
// AI RECOMMENDATION FUNCTIONALITY
// ============================================

const recommendForm = document.getElementById("recommendForm");
if (recommendForm) {
    recommendForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const symptoms = document.getElementById("symptoms").value.trim();
        
        if (!symptoms) {
            alert("Please describe your symptoms");
            return;
        }
        
        await getMedicineRecommendations(symptoms);
    });
}

async function getMedicineRecommendations(symptoms) {
    showSpinner(true);
    const resultsDiv = document.getElementById("recommendationResults");
    
    try {
        const response = await fetch(`${API_URL}/recommend`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ symptoms })
        });
        
        const data = await response.json();
        
        const recs = data.recommendations || [];
        if (data.status === "success" && recs.length > 0) {
            displayRecommendations(recs, data.disclaimer);
        } else {
            resultsDiv.innerHTML = `<div class="warning">âš ï¸ No recommendations found. Please try different symptoms.</div>`;
        }
    } catch (error) {
        resultsDiv.innerHTML = `<div class="error">âŒ Error: ${error.message}</div>`;
        console.error("Recommendation error:", error);
    } finally {
        showSpinner(false);
    }
}

function displayRecommendations(recommendations, disclaimer) {
    const resultsDiv = document.getElementById("recommendationResults");
    resultsDiv.innerHTML = `
        <div class="disclaimer">
            <strong>âš ï¸ Medical Disclaimer:</strong> ${disclaimer}
        </div>
    `;
    
    recommendations.forEach((med, index) => {
        const scoreColor = med.matchScore > 70 ? "var(--success)" : med.matchScore > 40 ? "var(--warning)" : "var(--danger)";
        
        const card = document.createElement("div");
        card.className = "medicine-card";
        card.innerHTML = `
            <div class="medicine-header">
                <div>
                    <div class="medicine-name">${index + 1}. ${sanitizeHtml(med.name)}</div>
                    ${med.genericName ? `<p style="color: #666; margin-top: 0.5rem;"><strong>Generic:</strong> ${sanitizeHtml(med.genericName)}</p>` : ""}
                </div>
                <div class="medicine-score" style="background: ${scoreColor};">
                    Match: ${med.matchScore.toFixed(1)}%
                </div>
            </div>
            
            ${med.indications ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ’Š For</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.indications))}</div>
                </div>
            ` : ""}
            
            ${med.dosage ? `
                <div class="medicine-detail">
                    <div class="medicine-detail-label">ðŸ’‰ Dosage</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.dosage))}</div>
                </div>
            ` : ""}
            
            ${med.sideEffects ? `
                <div class="medicine-detail" style="border-left-color: var(--warning);">
                    <div class="medicine-detail-label" style="color: var(--warning);">âš ï¸ Side Effects</div>
                    <div class="medicine-detail-content">${formatText(sanitizeHtml(med.sideEffects))}</div>
                </div>
            ` : ""}
        `;
        resultsDiv.appendChild(card);
    });
}

// ============================================
// COMPATIBILITY CHECK FUNCTIONALITY
// ============================================

const compatibilityForm = document.getElementById("compatibilityForm");
if (compatibilityForm) {
    compatibilityForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const medicine1 = document.getElementById("medicine1").value.trim();
        const medicine2 = document.getElementById("medicine2").value.trim();
        
        if (!medicine1 || !medicine2) {
            alert("Please enter both medicines");
            return;
        }
        
        if (medicine1.toLowerCase() === medicine2.toLowerCase()) {
            alert("Please enter two different medicines");
            return;
        }
        
        await checkCompatibility(medicine1, medicine2);
    });
}

async function checkCompatibility(medicine1, medicine2) {
    showSpinner(true);
    const resultsDiv = document.getElementById("compatibilityResults");
    
    try {
        const response = await fetch(`${API_URL}/check-compatibility`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ medicine1, medicine2 })
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            displayCompatibilityResult(data);
        } else {
            resultsDiv.innerHTML = `<div class="error">âŒ ${data.error || "Error checking compatibility"}</div>`;
        }
    } catch (error) {
        resultsDiv.innerHTML = `<div class="error">âŒ Error: ${error.message}</div>`;
        console.error("Compatibility error:", error);
    } finally {
        showSpinner(false);
    }
}

function displayCompatibilityResult(data) {
    const resultsDiv = document.getElementById("compatibilityResults");
    
    const compatibleClass = data.compatible ? "compatible" : "incompatible";
    const compatibleText = data.compatible ? "âœ… COMPATIBLE" : "âŒ INCOMPATIBLE";
    
    let html = `
        <div class="compatibility-result">
            <h3>Compatibility Check Result</h3>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1.5rem 0;">
                <div style="text-align: center; padding: 1rem; background: var(--light); border-radius: 8px;">
                    <strong>${sanitizeHtml(data.medicine1)}</strong>
                </div>
                <div style="text-align: center; padding: 1rem; background: var(--light); border-radius: 8px;">
                    <strong>${sanitizeHtml(data.medicine2)}</strong>
                </div>
            </div>
            
            <div class="compatibility-badge ${compatibleClass}">
                ${compatibleText}
            </div>
            
            <div style="margin: 1.5rem 0;">
                <h4>Safety Score: ${data.safetyScore}%</h4>
                <div style="background: var(--light); border-radius: 8px; height: 20px; overflow: hidden;">
                    <div style="background: ${data.safetyScore > 70 ? 'var(--success)' : data.safetyScore > 40 ? 'var(--warning)' : 'var(--danger)'}; height: 100%; width: ${data.safetyScore}%;"></div>
                </div>
            </div>
    `;
    
    if (data.warnings && data.warnings.length > 0) {
        html += `
            <div class="warnings">
                <strong>âš ï¸ Warnings:</strong>
                <ul style="margin: 0.5rem 0 0 1.5rem;">
        `;
        data.warnings.forEach(warning => {
            html += `<li>${sanitizeHtml(warning)}</li>`;
        });
        html += `
                </ul>
            </div>
        `;
    } else {
        html += `
            <div class="success">
                <strong>âœ… Good News:</strong> No known interactions between these medicines detected.
            </div>
        `;
    }
    
    html += `
            <div class="disclaimer" style="margin-top: 1.5rem;">
                <strong>âš ï¸ Important:</strong> Always consult with a healthcare professional before taking any medicines together.
            </div>
        </div>
    `;
    
    resultsDiv.innerHTML = html;
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener("DOMContentLoaded", () => {
    // Show dashboard on load
    showSection("dashboard");
    
    // Check API health
    fetch(`${API_URL}/health`)
        .then(r => r.json())
        .then(data => {
            console.log("âœ… API Health:", data);
        })
        .catch(err => {
            console.warn("âš ï¸ API Connection Error:", err.message);
            console.log("Make sure the server is running on http://localhost:3000");
        });
});

// ============================================
// MEDICINE TRACKER FUNCTIONALITY
// ============================================

const trackerForm = document.getElementById("trackerForm");
if (trackerForm) {
    trackerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const name = document.getElementById("trackerMedicineName").value.trim();
        const form = document.getElementById("form").value;
        const dosage = document.getElementById("dosage").value;
        const dosageUnit = document.getElementById("dosageUnit").value.trim();
        const frequency = document.getElementById("frequency").value;
        const time = document.getElementById("time").value;
        const duration = document.getElementById("duration").value;
        
        await addMedicine(name, dosage, dosageUnit, form, frequency, time, duration);
    });
}

async function addMedicine(name, dosage, dosageUnit, form, frequency, time, duration) {
    showSpinner(true);
    try {
        const response = await fetch(`${API_URL}/medicines/add`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, dosage, dosageUnit, form, frequency, time, duration })
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            alert(`âœ… Medicine added: ${name} - ${dosage}${dosageUnit} (${form}) ${frequency}`);
            trackerForm.reset();
            await loadMedicineList();
        } else {
            alert(`âŒ Error: ${data.error}`);
        }
    } catch (error) {
        alert(`âŒ Error adding medicine: ${error.message}`);
        console.error("Add medicine error:", error);
    } finally {
        showSpinner(false);
    }
}

async function loadMedicineList() {
    try {
        const response = await fetch(`${API_URL}/medicines/list`);
        const data = await response.json();
        
        const listDiv = document.getElementById("medicineList");
        
        if (data.medicines.length === 0) {
            listDiv.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-pills"></i>
                    <p>No medicines added yet</p>
                    <p style="font-size: 0.9rem; color: #aaa;">Add medicines to your schedule above</p>
                </div>
            `;
            return;
        }
        
        listDiv.innerHTML = data.medicines.map(med => `
            <div class="medicine-item">
                <div class="medicine-info">
                    <h4>ðŸ’Š ${med.name}</h4>
                    <div class="medicine-details">
                        <span><strong>Dosage:</strong> ${med.dosage}${med.dosageUnit ? med.dosageUnit : ''}</span>
                        <span><strong>Form:</strong> ${med.form ? med.form : 'N/A'}</span>
                        <span><strong>Frequency:</strong> ${med.frequency}</span>
                        <span><strong>Time:</strong> ${med.time}</span>
                        <span><strong>Duration:</strong> ${med.duration} days (${new Date(med.startDate).toLocaleDateString()} - ${new Date(med.endDate).toLocaleDateString()})</span>
                        <span class="medicine-status ${med.taken ? '' : 'pending'}">
                            ${med.taken ? 'âœ… Taken' : 'â³ Pending'}
                            ${med.lastTaken ? ` (Last: ${new Date(med.lastTaken).toLocaleTimeString()})` : ''}
                        </span>
                    </div>
                </div>
                <div class="medicine-actions">
                    ${!med.taken ? `<button class="btn-small btn-mark" onclick="markMedicineTaken('${med.id}')">
                        <i class="fas fa-check"></i> Mark Taken
                    </button>` : ''}
                    <button class="btn-small btn-delete" onclick="deleteMedicine('${med.id}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join("");
        
    } catch (error) {
        console.error("Load medicine list error:", error);
    }
}

async function markMedicineTaken(medicineId) {
    try {
        const response = await fetch(`${API_URL}/medicines/taken`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ medicineId })
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            alert(`âœ… ${data.message}`);
            await loadMedicineList();
        } else {
            alert(`âŒ Error: ${data.error}`);
        }
    } catch (error) {
        alert(`âŒ Error: ${error.message}`);
        console.error("Mark medicine taken error:", error);
    }
}

async function deleteMedicine(medicineId) {
    if (!confirm("Are you sure you want to delete this medicine from your schedule?")) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/medicines/${medicineId}`, {
            method: "DELETE"
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            alert(`âœ… ${data.message}`);
            await loadMedicineList();
        } else {
            alert(`âŒ Error: ${data.error}`);
        }
    } catch (error) {
        alert(`âŒ Error: ${error.message}`);
        console.error("Delete medicine error:", error);
    }
}

// ============================================
// CARETAKER MANAGEMENT FUNCTIONALITY
// ============================================

const caretakerForm = document.getElementById("caretakerForm");
if (caretakerForm) {
    caretakerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const name = document.getElementById("caretakerName").value.trim();
        const phone = document.getElementById("caretakerPhone").value.trim();
        const email = document.getElementById("caretakerEmail").value.trim();
        
        await addCaretaker(name, phone, email);
    });
}

async function addCaretaker(name, phone, email) {
    showSpinner(true);
    try {
        const response = await fetch(`${API_URL}/caretaker/add`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, phone, email })
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            alert(`âœ… Caretaker added: ${name}`);
            caretakerForm.reset();
            await loadCaretakerList();
        } else {
            alert(`âŒ Error: ${data.error}`);
        }
    } catch (error) {
        alert(`âŒ Error adding caretaker: ${error.message}`);
        console.error("Add caretaker error:", error);
    } finally {
        showSpinner(false);
    }
}

async function loadCaretakerList() {
    try {
        const response = await fetch(`${API_URL}/caretaker/list`);
        const data = await response.json();
        
        const listDiv = document.getElementById("caretakerList");
        
        if (data.caretakers.length === 0) {
            listDiv.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <p>No caretakers added yet</p>
                    <p style="font-size: 0.9rem; color: #aaa;">Add caretakers who will receive notifications</p>
                </div>
            `;
            return;
        }
        
        listDiv.innerHTML = data.caretakers.map(caretaker => `
            <div class="caretaker-item">
                <div class="caretaker-info">
                    <h4>ðŸ‘¤ ${caretaker.name}</h4>
                    <div class="caretaker-details">
                        <span><i class="fas fa-phone"></i> <strong>Phone:</strong> ${caretaker.phone}</span>
                        <span><i class="fas fa-envelope"></i> <strong>Email:</strong> ${caretaker.email}</span>
                        <span><strong>Added:</strong> ${new Date(caretaker.createdAt).toLocaleDateString()}</span>
                        <span><strong>Notifications Received:</strong> ${caretaker.notifications ? caretaker.notifications.length : 0}</span>
                    </div>
                </div>
                <div class="caretaker-actions">
                    <button class="btn-small btn-delete" onclick="deleteCaretaker('${caretaker.id}')">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </div>
            </div>
        `).join("");
        
    } catch (error) {
        console.error("Load caretaker list error:", error);
    }
}

async function deleteCaretaker(caretakerId) {
    if (!confirm("Are you sure you want to remove this caretaker?")) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/caretaker/${caretakerId}`, {
            method: "DELETE"
        });
        
        const data = await response.json();
        
        if (data.status === "success") {
            alert(`âœ… ${data.message}`);
            await loadCaretakerList();
        } else {
            alert(`âŒ Error: ${data.error}`);
        }
    } catch (error) {
        alert(`âŒ Error: ${error.message}`);
        console.error("Delete caretaker error:", error);
    }
}

// Load medicine and caretaker lists on page load
document.addEventListener("DOMContentLoaded", () => {
    loadMedicineList();
    loadCaretakerList();
});

// Add button to manually trigger missed medicine check
document.addEventListener("DOMContentLoaded", () => {
    const caretakerSection = document.getElementById("caretaker");
    if (caretakerSection) {
        const checkButton = document.createElement("button");
        checkButton.className = "btn btn-primary";
        checkButton.innerHTML = '<i class="fas fa-bell"></i> Check Missed Medicines Now';
        checkButton.style.marginTop = "2rem";
        checkButton.style.marginRight = "1rem";
        checkButton.addEventListener("click", checkMissedMedicinesManually);
        
        const caretakerContainer = caretakerSection.querySelector(".caretaker-container");
        if (caretakerContainer) {
            caretakerContainer.appendChild(checkButton);
        }
    }
});

async function checkMissedMedicinesManually() {
    showSpinner(true);
    try {
        const response = await fetch(`${API_URL}/caretaker/check-missed`, {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });
        
        const data = await response.json();
        
        if (data.missedCount > 0) {
            alert(`âš ï¸ ${data.message}\n\nNotifications sent to ${data.notificationsSent.length} caretaker(s)`);
        } else {
            alert(`âœ… ${data.message}`);
        }
    } catch (error) {
        alert(`âŒ Error: ${error.message}`);
        console.error("Check missed medicines error:", error);
    } finally {
        showSpinner(false);
    }
}

// ============================================
// SERVICE WORKER REGISTRATION
// ============================================

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(reg => {
        console.log('âœ… Service Worker registered');
    }).catch(err => {
        console.warn('âš ï¸ Service Worker registration failed:', err);
    });
}






