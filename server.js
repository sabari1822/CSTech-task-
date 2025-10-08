const express = require('express');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3001;
const filePath = path.join(__dirname, 'data-mb(Sheet1).csv');

// (The /api/filters endpoint)
app.get('/api/filters', (req, res) => {
    const categories = new Set();
    const branches = new Set();
    const suppliers = new Set();

    fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
            if (row.CategoryShortName) categories.add(row.CategoryShortName);
            if (row.branch) branches.add(row.branch);
            if (row['Supplier Filter']) suppliers.add(row['Supplier Filter']);
        })
        .on('end', () => {
            res.json({
                categories: Array.from(categories).sort(),
                branches: Array.from(branches).sort(),
                suppliers: Array.from(suppliers).sort(),
            });
        })
        .on('error', (err) => res.status(500).json({ error: 'Could not read data file.' }));
});

// (The /api/data endpoint)
app.get('/api/data', (req, res) => {
    const categories = req.query.category ? [].concat(req.query.category) : [];
    const branches = req.query.branch ? [].concat(req.query.branch) : [];
    const suppliers = req.query.supplier ? [].concat(req.query.supplier) : [];
    
    const aggregationMap = new Map();

    fs.createReadStream(filePath)
        .on('error', (err) => res.status(500).json({ error: 'Could not read data file.' }))
        .pipe(csv())
        .on('data', (data) => {
            const categoryMatch = categories.length === 0 || categories.includes(data.CategoryShortName);
            const branchMatch = branches.length === 0 || branches.includes(data.branch);
            const supplierMatch = suppliers.length === 0 || suppliers.includes(data['Supplier Filter']);

            if (categoryMatch && branchMatch && supplierMatch) {
                const key = `${data.ArticleNo}-${data.CategoryShortName}-${data.branch}-${data['Supplier Filter']}`;
                if (aggregationMap.has(key)) {
                    const existingEntry = aggregationMap.get(key);
                    existingEntry.netSalesQty += parseInt(data.NetSlsQty, 10) || 0;
                    existingEntry.netAmount += parseFloat(data.NetAmount) || 0;
                    existingEntry.netSalesCost += parseFloat(data.NetSlsCostValue) || 0;
                } else {
                    aggregationMap.set(key, {
                        category: data.CategoryShortName,
                        branch: data.branch,
                        supplier: data['Supplier Filter'],
                        articleNo: data.ArticleNo,
                        netSalesQty: parseInt(data.NetSlsQty, 10) || 0,
                        netAmount: parseFloat(data.NetAmount) || 0,
                        netSalesCost: parseFloat(data.NetSlsCostValue) || 0,
                    });
                }
            }
        })
        .on('end', () => {
            const aggregatedData = Array.from(aggregationMap.values());
            
            
            const grandTotalQty = aggregatedData.reduce((total, item) => total + item.netSalesQty, 0);
            // Calculate the grand total for NetAmount
            const grandTotalAmount = aggregatedData.reduce((total, item) => total + item.netAmount, 0);

            // Send back an object with both totals
            res.json({
                data: aggregatedData,
                grandTotalQty: grandTotalQty,
                grandTotalAmount: grandTotalAmount,
            });
        });
});

app.listen(port, () => {
    console.log(`✅ Server is running on http://localhost:${port}`);
});