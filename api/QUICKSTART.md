# 🏥 PharmaCare - Quick Start Guide

## 🎯 What You Have

A **complete, production-ready modern pharmacy management system** with:
- ✅ Professional dashboard
- ✅ Medicine catalog with HSN codes
- ✅ POS billing system
- ✅ Stock & inventory management
- ✅ Customer/patient management
- ✅ Supplier management
- ✅ Advanced reporting & analytics
- ✅ Tax compliance features
- ✅ Responsive design (desktop & mobile)
- ✅ Dark theme UI with Tailwind CSS

---

## 🚀 Getting Started

### 1. Database Setup

Ensure your database has these tables (as shown in the database diagrams):

**Required Tables:**
- `products` - Medicine catalog
- `store_details` - Stock batches with pricing
- `transactions_list` - Billing records
- `accounts` - Customers & suppliers
- `routes` - Delivery routes
- `tax` - Tax rates

**Key Fields:**
- Products: HSN code, tax rate, pricing
- Stock: Batch number, expiry date, quantity, price
- Transactions: Invoice details, customer info, payment
- Accounts: Name, phone, address, city

### 2. Access the System

**Dashboard** (Main entry point)
```
http://localhost/api/dashboard.php
```

**Menu Navigation:**
- 📊 Dashboard - Overview & KPIs
- 🧾 Billing - POS system
- 💊 Medicines - Product catalog
- 📦 Stock - Inventory management
- 👥 Customers - Patient profiles
- 🚚 Suppliers - Vendor management
- 📈 Reports - Analytics

---

## 💡 Key Features Explained

### 📊 Dashboard
Shows real-time metrics:
- Total medicines count
- Low stock items (< 10 units)
- Today's sales amount
- Active customers count
- Expiry alerts (< 30 days)
- Recent transactions

### 💊 Medicines Page
**Add Medicine:**
1. Click "Add Medicine" button
2. Fill in details:
   - Medicine name & short name
   - HSN code (for tax)
   - Manufacturer
   - Base price & tax rate
3. Save

**Search & Filter:**
- Search by name or HSN code
- Filter by manufacturer
- Quick edit/delete options

### 📦 Stock Management
**Add Stock Batch:**
1. Click "Add Stock"
2. Select medicine
3. Enter batch details:
   - Batch number
   - Expiry date
   - Quantity
   - Unit price & MRP
4. Save

**Monitor Stock:**
- View all batches
- See expiry warnings (yellow = < 30 days, red = expired)
- Track stock value
- Manage multiple batches per medicine

### 🧾 Billing/POS
**Process a Sale:**
1. Go to Billing page
2. Search & select medicine
3. Choose batch & enter quantity
4. Item added to cart
5. Enter customer details (optional)
6. Review totals (subtotal, tax, discount)
7. Select payment method
8. Enter amount paid
9. Click "Process Payment"
10. Print invoice

**Features:**
- Real-time tax calculation
- Multiple payment methods (Cash, Card, UPI)
- Discount support
- Stock auto-reduction

### 👥 Customers
**Register Patient:**
1. Click "Register Customer"
2. Enter details:
   - Name & mobile
   - Address & city
   - State & status
3. Save

**View History:**
- Total purchases
- Total spent
- Last purchase date
- Purchase history

### 🚚 Suppliers
**Add Supplier:**
1. Click "Add Supplier"
2. Enter details:
   - Supplier name & phone
   - Address & city
   - Bank details (optional)
3. Save

**Track Supplies:**
- View all deliveries
- Batch history
- Supply dates

### 📈 Reports
**Available Reports:**
- **Sales Summary**: Daily/monthly sales breakdown
- **Profit & Loss**: Revenue vs COGS
- **Stock Value**: Total inventory valuation
- **Tax Report**: GST compliance
- **Expiry Report**: Expired & expiring stock
- **Customer Report**: Top customers
- **Medicine Sales**: Best-selling medicines

**Usage:**
1. Select date range
2. Click on report tab
3. View metrics & tables
4. Export or print

---

## 🔧 Configuration

### Database Connection (`db.php`)
```php
$DB_HOST = "localhost";
$DB_USER = "root";
$DB_PASS = "";
$DB_NAME = "dzital_pharmacy";
```

### API Endpoints
All API endpoints use REST structure:
```
GET    /api/medicines.php?action=list       // Get medicines
POST   /api/medicines.php?action=create     // Add medicine
PUT    /api/medicines.php?action=update&id=1
DELETE /api/medicines.php?action=delete&id=1
```

---

## 📊 Common Tasks

### Daily Tasks

**Morning:**
```
1. Check Dashboard
   - Any low stock alerts?
   - Any expiry warnings?
   - Yesterday's sales total?

2. View Stock Status
   - Review low stock items
   - Plan replenishment orders

3. Check Expiry Alerts
   - Items expiring this month?
   - Remove expired items
```

**During Day:**
```
1. Process Customer Billing
   - Search medicine
   - Add to cart
   - Enter customer
   - Process payment

2. Update Stock
   - Receive goods
   - Add new batches
   - Update quantities
```

**Evening:**
```
1. View Daily Sales Report
   - Total sales amount
   - Number of transactions
   - Tax collected

2. Review Pending Payments
   - Any payment pending?
   - Follow up with customers
```

### Weekly Tasks
```
1. Generate Weekly Sales Report
2. Check Stock Valuation
3. Review Profit & Loss
4. Identify Low Stock Items
5. Plan Supplier Orders
```

### Monthly Tasks
```
1. Generate Tax Report (for GST)
2. Customer Analytics (top spenders)
3. Medicine Sales Analysis
4. Stock Audit
5. Financial Summary
```

---

## 🎯 Quick Tips

### 1. Medicine Search
- Search by name: "Aspirin"
- Search by HSN: "30021410"
- Search by manufacturer: "Cipla"

### 2. Stock Alerts
- 🟢 Green = Good stock (>50 units)
- 🟡 Yellow = Low stock (10-50 units)
- 🟠 Orange = Very low (< 10 units)
- 🔴 Red = Expired or critical

### 3. Batch Management
- Always track batch number
- Monitor expiry dates closely
- Use FIFO (First In, First Out)
- Remove expired stock immediately

### 4. Billing Tips
- Use walk-in customer for anonymous sales
- Save regular customer details for loyalty
- Apply bulk discounts if applicable
- Print invoice for every sale

### 5. Reporting
- Run sales report daily
- Run tax report monthly
- Check expiry report weekly
- Review customer patterns monthly

---

## 📱 Mobile Access

The system is **fully responsive**:
- ✓ Works on smartphones
- ✓ Works on tablets
- ✓ Works on desktops
- ✓ Touch-friendly interface

---

## ⚙️ System Requirements

**Minimum:**
- PHP 7.4+
- MySQL 5.7+
- 100 MB disk space
- XAMPP with Apache

**Recommended:**
- PHP 8.0+
- MySQL 8.0+
- 1 GB disk space
- Dedicated server

---

## 🔒 Security Notes

✅ All database queries use prepared statements
✅ SQL injection prevention enabled
✅ CORS headers configured
✅ Input validation on all forms
✅ Password fields recommended for user login (future feature)

---

## 📞 Error Handling

**Common Issues:**

1. **Database Connection Error**
   - Check db.php credentials
   - Verify MySQL is running
   - Check database exists

2. **Page Not Loading**
   - Check file path
   - Verify PHP is enabled
   - Check browser console (F12)

3. **Data Not Saving**
   - Check database permissions
   - Verify form validation
   - Check API endpoint

---

## 📈 Performance Tips

1. **Optimize Database**
   - Index frequently searched fields
   - Archive old transactions yearly
   - Clean up expired stock

2. **Cache Data**
   - Medicine list can be cached
   - Reduces database hits

3. **Monitor Growth**
   - Watch database size
   - Backup before size increases

---

## 🎓 Training Checklist

### Day 1: Basics
- [ ] Navigate dashboard
- [ ] Understand KPIs
- [ ] Access all menu items
- [ ] View sample data

### Day 2: Core Operations
- [ ] Add a medicine
- [ ] Add stock batch
- [ ] Process a billing
- [ ] View transaction

### Day 3: Management
- [ ] Register customer
- [ ] Add supplier
- [ ] View stock status
- [ ] Check expiry alerts

### Day 4: Reports
- [ ] Generate sales report
- [ ] View profit & loss
- [ ] Check stock value
- [ ] Run customer report

### Day 5: Advanced
- [ ] Search medicines
- [ ] Manage multiple batches
- [ ] Handle returns
- [ ] Process discounts

---

## 🚀 Advanced Features

### Stock Reduction
When billing, stock is automatically reduced:
- Select batch
- Enter quantity sold
- System updates remaining qty

### Tax Calculation
Automatic tax on billing:
- Gets medicine tax rate
- Calculates on subtotal
- Includes in final amount

### Customer Loyalty
Track customer spending:
- Total purchases
- Total spent
- Average purchase
- Last purchase date

### Batch Management
Handle multiple stock entries:
- Different suppliers
- Different prices
- Different expiry dates
- FIFO selection

---

## 📊 Sample Data Interpretation

### Dashboard Cards
- **Total Medicines**: All unique medicines in system
- **Low Stock**: Count of medicines < 10 units
- **Today's Sales**: Sum of invoices for today
- **Total Customers**: Count of active customers

### Stock Table
- **Batch**: Internal reference number
- **Expiry**: Date batch expires
- **Qty**: Current stock quantity
- **Price**: Unit price
- **Status**: Green/Yellow/Red alert

### Sales Report
- **Date**: Sale transaction date
- **Transactions**: Number of invoices
- **Amount**: Total sales value

---

## 🎯 Next Steps

1. **Import Sample Data** (optional)
   - Add 10-20 medicines
   - Add sample stock
   - Process test bills

2. **Customize**
   - Add your pharmacy name
   - Configure payment methods
   - Set tax rates

3. **Go Live**
   - Backup database
   - Train staff
   - Start operations

---

## 📞 Support

For issues or questions:
1. Check README.md for detailed API docs
2. Review database structure
3. Check browser console (F12) for errors
4. Verify database connection

---

## 📝 Notes

- All times are in 24-hour format
- Amounts are in INR (₹)
- Dates are in YYYY-MM-DD format
- Phone numbers are 10 digits
- HSN codes are 8 digits

---

**Ready to go! Start with Dashboard → Add Medicines → Process First Billing** 🎉
