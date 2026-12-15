# ⚡ Quick Reference - Safe Code Patterns

## Always Use These Patterns

### 1. Database Queries - Safe
```php
<?php
// ✅ SAFE - Prepared statement
$sql = "SELECT * FROM products WHERE id = ? AND status = ?";
$result = $db->query($sql, [$id, 'active'], "is");

// ✅ SAFE - Multiple parameters
$sql = "INSERT INTO transactions (name, amount, date) VALUES (?, ?, ?)";
$db->query($sql, [$name, $amount, $date], "sds");

// ❌ NEVER - String concatenation
$sql = "SELECT * FROM products WHERE id = " . $_GET['id'];

// ❌ NEVER - Trust user input directly
$sql = "SELECT * FROM users WHERE name = '" . $name . "'";
?>
```

### 2. Input Validation - Safe
```php
<?php
// ✅ SAFE - Validate required fields
validate_required($_POST, ['name', 'amount']);

// ✅ SAFE - Sanitize input
$name = sanitize_input($_POST['name']);
$amount = floatval($_POST['amount']);

// ✅ SAFE - Type checking
if (!is_numeric($amount)) {
    api_error("Amount must be numeric", 422);
}

// ❌ NEVER - Trust $_GET directly
$name = $_GET['name'];

// ❌ NEVER - Skip validation
$amount = $_POST['amount'];
?>
```

### 3. Error Handling - Safe
```php
<?php
// ✅ SAFE - Try-catch block
try {
    $sql = "SELECT * FROM products WHERE id = ?";
    $result = $db->query($sql, [$id], "i");
    api_success(['product' => $result]);
} catch (Exception $e) {
    api_error("Failed to fetch product", 500);
}

// ✅ SAFE - Check response status
if ($result) {
    // Process result
} else {
    api_error("No data found", 404);
}

// ❌ NEVER - Ignore errors
$result = $db->query($sql, $params, $types);
echo json_encode($result);

// ❌ NEVER - Show database errors to users
echo "Error: " . $db->error;
?>
```

### 4. HTML Output - Safe
```javascript
// ✅ SAFE - Escape HTML
const name = sanitizeHtml(item.name);
document.getElementById('output').textContent = name;

// ✅ SAFE - Use textContent not innerHTML
element.textContent = "Safe text";

// ✅ SAFE - For HTML content, escape first
const html = sanitizeHtml(userInput);
element.innerHTML = html;

// ❌ NEVER - Direct innerHTML
element.innerHTML = item.name;

// ❌ NEVER - Template literals with user data
const html = `<p>${item.name}</p>`;

// ❌ NEVER - eval() or similar
eval(userCode);
```

### 5. API Communication - Safe
```javascript
// ✅ SAFE - Use safeApiFetch
const data = await safeApiFetch('/api/medicines.php?action=list');
if (data) {
    console.log(data.data);
}

// ✅ SAFE - With error handling
try {
    const data = await safeApiFetch(url);
    if (!data) {
        showErrorMessage('Failed to load data');
        return;
    }
    // Use data
} catch (error) {
    console.error('API error:', error);
}

// ❌ NEVER - No error checking
const response = await fetch(url);
const data = await response.json();
use(data.someField);

// ❌ NEVER - Assume response format
const list = data.items; // What if it's data.medicines?

// ❌ NEVER - No null checks
const item = data.data[0]; // What if data is null?
```

### 6. Form Submission - Safe
```javascript
// ✅ SAFE - Validate and sanitize
async function submitForm(event) {
    event.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const amount = document.getElementById('amount').value.trim();
    
    if (!name || !amount) {
        showErrorMessage('All fields required');
        return;
    }
    
    try {
        const response = await fetch('/api/endpoint.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, amount })
        });
        
        const data = await response.json();
        if (data.status === 'success') {
            showSuccess('Saved!');
        } else {
            showErrorMessage(data.message);
        }
    } catch (error) {
        showErrorMessage('An error occurred');
    }
}

// ❌ NEVER - No validation
form.onsubmit = () => {
    fetch('/api/endpoint.php', {
        method: 'POST',
        body: new FormData(form)
    }).then(r => r.json()).then(d => { /* use d */ });
}
```

---

## Common Tasks - Safe Implementations

### Task 1: Create New API Endpoint

**Template:**
```php
<?php
/**
 * Module API - Description
 */
header("Content-Type: application/json");
enable_cors();

require_once __DIR__ . '/../db.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'list':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getList();
            break;
            
        case 'get':
            if ($method !== 'GET') api_error("Method not allowed", 405);
            getById();
            break;
            
        case 'create':
            if ($method !== 'POST') api_error("Method not allowed", 405);
            create();
            break;
            
        default:
            api_error("Unknown action", 404);
    }
} catch (Exception $e) {
    api_error($e->getMessage(), 500);
}

function getList() {
    global $db;
    
    $page = intval($_GET['page'] ?? 1);
    $limit = intval($_GET['limit'] ?? 20);
    $offset = ($page - 1) * $limit;
    
    $items = $db->fetchAll(
        "SELECT * FROM items LIMIT ? OFFSET ?",
        [$limit, $offset],
        "ii"
    );
    
    api_success(['items' => $items]);
}

function create() {
    global $db;
    
    $data = json_decode(file_get_contents('php://input'), true);
    validate_required($data, ['name']);
    
    $sql = "INSERT INTO items (name) VALUES (?)";
    $db->query($sql, [$data['name']], "s");
    
    api_success(['id' => $db->getConnection()->insert_id], "Created", 201);
}
?>
```

### Task 2: Create New Dashboard Card

**Template:**
```html
<!-- KPI Card -->
<div class="bg-gradient-to-br from-blue-900 to-blue-800 rounded-lg p-6 border border-blue-700">
    <div class="flex items-center justify-between">
        <div>
            <p class="text-blue-200 text-sm font-medium">Card Title</p>
            <p id="card-value" class="text-3xl font-bold text-white mt-2">0</p>
        </div>
        <svg class="w-12 h-12 text-blue-300 opacity-50" fill="currentColor" viewBox="0 0 20 20">
            <!-- Icon here -->
        </svg>
    </div>
</div>

<script>
async function loadCardData() {
    const data = await safeApiFetch('/api/endpoint.php?action=stat');
    if (data && data.data) {
        document.getElementById('card-value').textContent = 
            parseInt(data.data.value) || 0;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCardData);
} else {
    loadCardData();
}
</script>
```

### Task 3: Create New Modal Form

**Template:**
```html
<!-- Modal -->
<div id="modalForm" class="hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div class="bg-[#0a0f14] rounded-lg p-6 max-w-md w-full border border-slate-700">
        <h2 class="text-xl font-bold text-white mb-4">Form Title</h2>
        
        <form onsubmit="handleSubmit(event)">
            <div class="mb-4">
                <label class="block text-sm font-medium text-white mb-1">Field Name</label>
                <input type="text" id="fieldName" required 
                    class="w-full bg-[#0d1218] text-white border border-slate-700 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600">
            </div>
            
            <div class="flex gap-2">
                <button type="submit" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition">
                    Save
                </button>
                <button type="button" onclick="closeModal('modalForm')" 
                    class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded transition">
                    Cancel
                </button>
            </div>
        </form>
    </div>
</div>

<script>
function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

async function handleSubmit(event) {
    event.preventDefault();
    
    const name = document.getElementById('fieldName').value.trim();
    if (!name) {
        showErrorMessage('Name is required');
        return;
    }
    
    try {
        const response = await fetch('/api/endpoint.php?action=create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        
        const data = await response.json();
        if (data.status === 'success') {
            closeModal('modalForm');
            loadData(); // Reload data
        } else {
            showErrorMessage(data.message);
        }
    } catch (error) {
        showErrorMessage('Failed to save');
    }
}
</script>
```

---

## Validation Patterns

### Phone Number
```php
$phone = $_POST['phone'] ?? '';
if (!preg_match('/^\d{10}$/', preg_replace('/\D/', '', $phone))) {
    api_error("Invalid phone number", 422);
}
```

### Email
```php
$email = $_POST['email'] ?? '';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    api_error("Invalid email address", 422);
}
```

### Date
```php
$date = $_POST['date'] ?? '';
if (!DateTime::createFromFormat('Y-m-d', $date)) {
    api_error("Invalid date format (YYYY-MM-DD)", 422);
}
```

### Numeric Range
```php
$amount = floatval($_POST['amount'] ?? 0);
if ($amount <= 0 || $amount > 100000) {
    api_error("Amount must be between 0 and 100000", 422);
}
```

### String Length
```php
$name = $_POST['name'] ?? '';
if (strlen($name) < 2 || strlen($name) > 100) {
    api_error("Name must be 2-100 characters", 422);
}
```

---

## Debugging Tips

### Check API Response
```javascript
async function debugApi(url) {
    const response = await fetch(url);
    const data = await response.json();
    console.log('Status:', response.status);
    console.log('Headers:', response.headers);
    console.log('Data:', data);
}

// Usage: debugApi('/api/medicines.php?action=list')
```

### Check Database Connection
```powershell
# In terminal
mysql -u root -e "SELECT 1;" 
# Expected: Returns 1
```

### View Error Log
```powershell
Get-Content "logs/error.log" -Tail 20
```

### Check JavaScript Errors
```
Press F12 → Console → Look for red errors
```

---

## Performance Tips

### Caching
```javascript
// Cache data for 1 minute
const cache = {};
async function getCachedData(url) {
    if (cache[url] && cache[url].time > Date.now() - 60000) {
        return cache[url].data;
    }
    const data = await safeApiFetch(url);
    cache[url] = { data, time: Date.now() };
    return data;
}
```

### Pagination
```php
$page = intval($_GET['page'] ?? 1);
$limit = intval($_GET['limit'] ?? 20);
$offset = ($page - 1) * $limit;
// Get offset+limit items
```

### Lazy Loading
```javascript
// Load data on scroll
window.addEventListener('scroll', () => {
    if (isNearBottom()) loadMoreData();
});
```

---

## Security Checklist - Use Before Publishing

- [ ] No string concatenation in SQL
- [ ] All inputs validated
- [ ] All outputs escaped
- [ ] Try-catch blocks on all APIs
- [ ] Error logging enabled
- [ ] No sensitive data in error messages
- [ ] CORS properly configured
- [ ] Database user has minimal privileges
- [ ] Backup created
- [ ] Error log location documented

---

**Keep this reference handy when coding!** 📚

