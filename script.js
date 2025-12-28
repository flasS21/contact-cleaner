// Global variables to store processed contacts
let cleanedContacts = [];

// Event listeners
document.getElementById('processBtn').addEventListener('click', processFile);
document.getElementById('downloadAndroid').addEventListener('click', downloadForAndroid);
document.getElementById('downloadiOS').addEventListener('click', downloadForiOS);
document.getElementById('downloadUniversal').addEventListener('click', downloadUniversal);

// Main function to process uploaded file
function processFile() {
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a file first!');
        return;
    }
    
    const fileName = file.name.toLowerCase();
    
    if (fileName.endsWith('.csv')) {
        parseCSV(file);
    } else if (fileName.endsWith('.vcf')) {
        parseVCF(file);
    } else {
        alert('Please upload a CSV or VCF file');
    }
}

// Parse CSV file using PapaParse
function parseCSV(file) {
    Papa.parse(file, {
        header: true,
        complete: function(results) {
            const contacts = extractContactsFromCSV(results.data);
            processContacts(contacts);
        },
        error: function(error) {
            alert('Error parsing CSV: ' + error.message);
        }
    });
}

// Extract contacts from CSV
function extractContactsFromCSV(data) {
    const contacts = [];
    
    data.forEach(row => {
        const name = row['Name'] || row['name'] || row['Full Name'] || row['DisplayName'] || '';
        const phone = row['Phone'] || row['phone'] || row['Mobile'] || row['mobile'] || 
                     row['Phone Number'] || row['Tel'] || '';
        
        if (phone) {
            contacts.push({ name, phone });
        }
    });
    
    return contacts;
}

// Parse VCF file
function parseVCF(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const vcfContent = e.target.result;
        const contacts = extractContactsFromVCF(vcfContent);
        processContacts(contacts);
    };
    
    reader.readAsText(file);
}

// Extract contacts from VCF content
function extractContactsFromVCF(vcfContent) {
    const contacts = [];
    const vCards = vcfContent.split('BEGIN:VCARD');
    
    vCards.forEach(vcard => {
        if (!vcard.trim()) return;
        
        let name = '';
        let phone = '';
        
        const lines = vcard.split('\n');
        
        lines.forEach(line => {
            line = line.trim();
            
            if (line.startsWith('FN:')) {
                name = line.substring(3).trim();
            }
            
            if (line.startsWith('TEL')) {
                const colonIndex = line.indexOf(':');
                if (colonIndex !== -1) {
                    phone = line.substring(colonIndex + 1).trim();
                }
            }
        });
        
        if (phone) {
            contacts.push({ name, phone });
        }
    });
    
    return contacts;
}

// Main processing: clean + dedupe
function processContacts(contacts) {
    const originalCount = contacts.length;
    
    contacts = contacts.map(contact => ({
        name: cleanName(contact.name),
        phone: cleanPhone(contact.phone)
    }));
    
    const uniqueContacts = removeDuplicates(contacts);
    cleanedContacts = uniqueContacts;
    displayResults(uniqueContacts, originalCount);
}

// Clean name (capitalize, remove special characters)
function cleanName(name) {
    if (!name) return 'Unknown';
    
    name = name.replace(/[^a-zA-Z\s]/g, '');
    
    const words = name.trim().split(/\s+/);
    const capitalizedWords = words.map(word => {
        if (word.length === 0) return '';
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });
    
    return capitalizedWords.join(' ');
}

// Clean phone number
function cleanPhone(phone) {
    return phone.replace(/[^\d+()]/g, '');
}

// Remove duplicates based on normalized phone number
function removeDuplicates(contacts) {
    const seen = new Map();
    
    contacts.forEach(contact => {
        const normalizedPhone = contact.phone.replace(/[^\d+]/g, '');
        
        if (!seen.has(normalizedPhone)) {
            seen.set(normalizedPhone, contact);
        }
    });
    
    return Array.from(seen.values());
}

// Display results
function displayResults(contacts, originalCount) {
    const resultsDiv = document.getElementById('results');
    const statsP = document.getElementById('stats');
    const contactList = document.getElementById('contactList');
    
    resultsDiv.style.display = 'block';
    
    const duplicatesRemoved = originalCount - contacts.length;
    statsP.innerHTML = `
        <strong>Original Contacts:</strong> ${originalCount}<br>
        <strong>Duplicates Removed:</strong> ${duplicatesRemoved}<br>
        <strong>Clean Contacts:</strong> ${contacts.length}
    `;
    
    contactList.innerHTML = contacts.map(contact => `
        <div class="contact-item">
            <div class="contact-name">${contact.name}</div>
            <div class="contact-phone">${contact.phone}</div>
        </div>
    `).join('');
}

// Android export (VCF 2.1 + CSV)
function downloadForAndroid() {
    let vcfContent = '';
    
    cleanedContacts.forEach(contact => {
        vcfContent += 'BEGIN:VCARD\n';
        vcfContent += 'VERSION:2.1\n';
        vcfContent += `N:${getLastName(contact.name)};${getFirstName(contact.name)};;;\n`;
        vcfContent += `FN:${contact.name}\n`;
        vcfContent += `TEL;CELL:${contact.phone}\n`;
        vcfContent += 'END:VCARD\n\n';
    });
    
    downloadFile(vcfContent, 'contacts_android.vcf', 'text/vcard');
    
    setTimeout(() => {
        const csv = Papa.unparse(cleanedContacts);
        downloadFile(csv, 'contacts_android.csv', 'text/csv');
    }, 500);
    
    alert('Downloaded:\n- contacts_android.vcf (direct import)\n- contacts_android.csv (Google Contacts import)');
}

// iOS export (VCF 3.0)
function downloadForiOS() {
    let vcfContent = '';
    
    cleanedContacts.forEach(contact => {
        vcfContent += 'BEGIN:VCARD\n';
        vcfContent += 'VERSION:3.0\n';
        vcfContent += `N:${getLastName(contact.name)};${getFirstName(contact.name)};;;\n`;
        vcfContent += `FN:${contact.name}\n`;
        vcfContent += `TEL;TYPE=CELL:${contact.phone}\n`;
        vcfContent += 'END:VCARD\n\n';
    });
    
    downloadFile(vcfContent, 'contacts_ios.vcf', 'text/x-vcard');
    alert('Downloaded contacts_ios.vcf.\nImport on iPhone by opening the file and choosing "Add All Contacts".');
}

// Universal export (VCF 3.0)
function downloadUniversal() {
    let vcfContent = '';
    
    cleanedContacts.forEach(contact => {
        vcfContent += 'BEGIN:VCARD\n';
        vcfContent += 'VERSION:3.0\n';
        vcfContent += `N:${getLastName(contact.name)};${getFirstName(contact.name)};;;\n`;
        vcfContent += `FN:${contact.name}\n`;
        vcfContent += `TEL;TYPE=CELL:${contact.phone}\n`;
        vcfContent += 'END:VCARD\n\n';
    });
    
    downloadFile(vcfContent, 'contacts_universal.vcf', 'text/vcard');
    alert('Downloaded contacts_universal.vcf (works on both Android and iPhone).');
}

// Helpers to split full name
function getFirstName(fullName) {
    const parts = fullName.trim().split(/\s+/);
    return parts[0] || '';
}

function getLastName(fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length > 1) {
        return parts.slice(1).join(' ');
    }
    return '';
}

// Generic download helper
function downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}
