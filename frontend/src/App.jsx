import React, { useState, useEffect, useMemo } from 'react';
import Select from 'react-select';

// css
const styles = `
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; background-color: #f8f9fa; }
  .app-container { max-width: 1200px; margin: 0 auto; }
  h1 { text-align: center; color: #333; }
  .filters-container { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; margin-bottom: 20px; padding: 20px; background-color: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
  .filter-group { display: flex; flex-direction: column; min-width: 250px; }
  .filter-group label { margin-bottom: 5px; font-weight: bold; color: #555; }
  .filter-buttons { display: flex; gap: 10px; margin-top: 23px; }
  .filter-buttons button { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; }
  .apply-btn { background-color: #4CAF50; color: white; }
  .clear-btn { background-color: #f44336; color: white; }
  table { width: 100%; border-collapse: collapse; box-shadow: 0 2px 15px rgba(0,0,0,0.1); background-color: white; }
  th, td { border: 1px solid #ddd; text-align: left; padding: 12px; }
  th { background-color: #4CAF50; color: white; }
  tfoot tr { background-color: #f2f2f2; font-weight: bold; }
  .total-label { text-align: right; }
  .loading, .error { text-align: center; font-size: 1.2em; padding: 20px; }
  .error { color: #D8000C; }
`;

function App() {
  const [data, setData] = useState([]);
  // --- UPDATED STATE ---
  const [grandTotalQty, setGrandTotalQty] = useState(0); 
  const [grandTotalAmount, setGrandTotalAmount] = useState(0); 

  const [filterOptions, setFilterOptions] = useState({ categories: [], branches: [], suppliers: [] });
  const [selectedFilters, setSelectedFilters] = useState({ category: [], branch: [], supplier: [] });
  const [appliedFilters, setAppliedFilters] = useState({ category: [], branch: [], supplier: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/filters').then(res => res.json()).then(setFilterOptions);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    appliedFilters.category.forEach(val => params.append('category', val));
    appliedFilters.branch.forEach(val => params.append('branch', val));
    appliedFilters.supplier.forEach(val => params.append('supplier', val));

    fetch(`/api/data?${params.toString()}`)
      .then(res => res.json())
      .then(result => {
        -
        setData(result.data);
        setGrandTotalQty(result.grandTotalQty);
        setGrandTotalAmount(result.grandTotalAmount); 
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [appliedFilters]);

  //use memo is used for memorization and not waste time re-rendering the options
  const categoryOptions = useMemo(() => filterOptions.categories.map(c => ({ label: c, value: c })), [filterOptions.categories]);
  const branchOptions = useMemo(() => filterOptions.branches.map(b => ({ label: b, value: b })), [filterOptions.branches]);
  const supplierOptions = useMemo(() => filterOptions.suppliers.map(s => ({ label: s, value: s })), [filterOptions.suppliers]);

  const handleMultiSelectChange = (selectedItems, filterName) => {
    setSelectedFilters(prev => ({ ...prev, [filterName]: selectedItems || [] }));
  };

  const handleApply = () => {
    const applied = {
      category: selectedFilters.category.map(opt => opt.value),
      branch: selectedFilters.branch.map(opt => opt.value),
      supplier: selectedFilters.supplier.map(opt => opt.value),
    };
    setAppliedFilters(applied);
  };

  const handleClear = () => {
    setSelectedFilters({ category: [], branch: [], supplier: [] });
    setAppliedFilters({ category: [], branch: [], supplier: [] });
  };

  return (
    <div className="app-container">
      <style>{styles}</style>
      <h1>Aggregated Sales Data</h1>

      
      <div className="filters-container">
        <div className="filter-group">
          <label>Category</label>
          <Select isMulti options={categoryOptions} value={selectedFilters.category} onChange={(s) => handleMultiSelectChange(s, 'category')} placeholder="Select Categories..." />
        </div>
        <div className="filter-group">
          <label>Branch</label>
          <Select isMulti options={branchOptions} value={selectedFilters.branch} onChange={(s) => handleMultiSelectChange(s, 'branch')} placeholder="Select Branches..." />
        </div>
        <div className="filter-group">
          <label>Supplier</label>
          <Select isMulti options={supplierOptions} value={selectedFilters.supplier} onChange={(s) => handleMultiSelectChange(s, 'supplier')} placeholder="Select Suppliers..." />
        </div>
        <div className="filter-buttons">
          <button className="apply-btn" onClick={handleApply}>Apply</button>
          <button className="clear-btn" onClick={handleClear}>Clear</button>
        </div>
      </div>

      {loading ? <p className="loading">Loading data...</p> : error ? <p className="error">Error: {error}</p> : (
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Branch</th>
              <th>Supplier Filter</th>
              <th>Article No</th>
              <th>Total Net Sales Qty</th>
              <th>Total Net Amount</th>
              <th>Total Net Sales Cost</th>
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? data.map((item, index) => (
              <tr key={`${item.articleNo}-${index}`}>
                <td>{item.category}</td>
                <td>{item.branch}</td>
                <td>{item.supplier}</td>
                <td>{item.articleNo}</td>
                <td>{item.netSalesQty}</td>
                <td>{item.netAmount.toFixed(2)}</td>
                <td>{item.netSalesCost.toFixed(2)}</td>
              </tr>
            )) : <tr><td colSpan="7" style={{textAlign: 'center'}}>No data matches your selection.</td></tr>}
          </tbody>
          
          <tfoot>
            <tr>
              <td colSpan="4" className="total-label">Grand Totals</td>
              <td>{grandTotalQty}</td>
              <td>{grandTotalAmount.toFixed(2)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}

export default App;