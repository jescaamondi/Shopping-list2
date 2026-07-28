'use client';

import { useState, useEffect } from 'react';

export default function Home() {
  const [recipesMaster, setRecipesMaster] = useState([]);
  const [predictiveDraft, setPredictiveDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [familySize, setFamilySize] = useState(1);
  const [weeksDuration, setWeeksDuration] = useState(1);
  const [selectedMeals, setSelectedMeals] = useState({});
  const [checkedItems, setCheckedItems] = useState({});

  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('food');
  const [manualAdditions, setManualAdditions] = useState([]);

  useEffect(() => {
    async function loadAppData() {
      try {
        const [recipesRes, predictRes] = await Promise.all([
          fetch('http://localhost:8000/api/recipes'),
          fetch('http://localhost:8000/api/predictive-draft')
        ]);

        if (!recipesRes.ok || !predictRes.ok) throw new Error('Data sync broken.');
        
        setRecipesMaster(await recipesRes.json());
        setPredictiveDraft(await predictRes.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadAppData();
  }, []);

  const toggleMealSelect = (mealId) => {
    setSelectedMeals(prev => ({ ...prev, [mealId]: !prev[mealId] }));
  };

  const handleAddCustomItem = (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const custom = {
      id: 'manual-' + Date.now(),
      name: newItemName.trim(),
      qty: 1,
      unit: newItemCategory === 'food' ? 'units' : 'pcs',
      aisle: newItemCategory === 'food' ? 'Custom Groceries' : 'Cleaning Supplies',
      type: newItemCategory
    };

    setManualAdditions(prev => [custom, ...prev]);
    setNewItemName('');
  };

  const buildCompiledLists = () => {
    const foodList = {};
    const householdList = {};

    recipesMaster.forEach(meal => {
      if (selectedMeals[meal.id]) {
        meal.ingredients.forEach(ing => {
          const key = `${ing.name}-${ing.unit}`;
          const calculatedQty = ing.qty * familySize * weeksDuration;

          if (foodList[key]) {
            foodList[key].qty += calculatedQty;
          } else {
            foodList[key] = { name: ing.name, qty: calculatedQty, unit: ing.unit, aisle: ing.aisle };
          }
        });
      }
    });

    manualAdditions.forEach(item => {
      const key = `${item.name}-${item.unit}`;
      const target = item.type === 'food' ? foodList : householdList;
      if (target[key]) {
        target[key].qty += item.qty;
      } else {
        target[key] = { name: item.name, qty: item.qty, unit: item.unit, aisle: item.aisle };
      }
    });

    predictiveDraft.forEach(item => {
      const key = `${item.item_name}-${item.unit}`;
      const calculatedQty = 1 * weeksDuration;
      if (householdList[key]) {
        householdList[key].qty += calculatedQty;
      } else {
        householdList[key] = { name: item.item_name, qty: calculatedQty, unit: item.unit, aisle: item.aisle_category };
      }
    });

    return { food: Object.values(foodList), household: Object.values(householdList) };
  };

  const compiled = buildCompiledLists();

  return (
    <div className="container">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 className="app-title">SmartList Pro</h1>
          <p className="app-subtitle">Automated Family Grocery Ecosystem</p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px', background: 'white', padding: '12px 16px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Family Size</label>
            <input type="number" value={familySize} min="1" onChange={(e) => setFamilySize(parseInt(e.target.value) || 1)} style={{ width: '60px', padding: '6px', fontSize: '16px', fontWeight: 'bold', border: '1px solid #cbd5e1', borderRadius: '8px', textAlign: 'center', color: '#2563eb' }} />
          </div>
          <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '16px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Duration (Wks)</label>
            <input type="number" value={weeksDuration} min="1" onChange={(e) => setWeeksDuration(parseInt(e.target.value) || 1)} style={{ width: '60px', padding: '6px', fontSize: '16px', fontWeight: 'bold', border: '1px solid #cbd5e1', borderRadius: '8px', textAlign: 'center', color: '#2563eb' }} />
          </div>
        </div>
      </header>

      {error && <div style={{ padding: '16px', background: '#fef2f2', color: '#991b1b', borderRadius: '12px', marginBottom: '20px' }}>Backend connection error. Re-run Python server.</div>}
      
      {!loading && !error && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
      
          <section className="card-section">
            <h2 className="section-title-food" style={{ color: '#1d4ed8', borderBottomColor: '#bfdbfe' }}>🍳 Step 1: Select Planned Meals & Items</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              {recipesMaster.map(meal => (
                <button key={meal.id} onClick={() => toggleMealSelect(meal.id)} style={{ padding: '16px', borderRadius: '14px', border: selectedMeals[meal.id] ? '2px solid #2563eb' : '1px solid #e2e8f0', background: selectedMeals[meal.id] ? '#eff6ff' : '#f8fafc', color: '#1e293b', fontWeight: '700', fontSize: '16px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.1s' }}>
                  {selectedMeals[meal.id] ? '✅ ' : '⬜ '} {meal.name}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddCustomItem} style={{ display: 'flex', gap: '10px', borderTop: '1px dashed #e2e8f0', paddingTop: '16px' }}>
              <input type="text" placeholder="Add an extra item..." value={newItemName} onChange={(e) => setNewItemName(e.target.value)} style={{ flex: 2, padding: '12px', border: '1px solid #cbd5e1', borderRadius: '10px' }} />
              <select value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)} style={{ flex: 1, padding: '12px', border: '1px solid #cbd5e1', borderRadius: '10px', background: 'white' }}>
                <option value="food">🥑 Food</option>
                <option value="household">🧼 Household</option>
              </select>
              <button type="submit" style={{ padding: '12px 18px', background: '#0f172a', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>Add</button>
            </form>
          </section>

          <section className="card-section">
            <h2 className="section-title-food">🥑 Category-Sorted Grocery Shopping List</h2>
            {compiled.food.length === 0 ? (
              <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>Select meals or items above to generate requirements.</p>
            ) : (
              compiled.food.map((item, idx) => {
                const isChecked = !!checkedItems[`f-${idx}`];
                return (
                  <div key={idx} className={`large-list-item ${isChecked ? 'struck-card' : ''}`}>
                    <label className="checkbox-label">
                      <input 
                        type="checkbox" 
                        className="huge-checkbox" 
                        checked={isChecked} 
                        onChange={() => setCheckedItems(prev => ({ ...prev, [`f-${idx}`]: !prev[`f-${idx}`] }))} 
                      />
                      <div>
                        <span className={isChecked ? 'struck-text' : ''} style={{ display: 'block' }}>{item.name}</span>
                        <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: 'bold' }}>📍 Location: {item.aisle}</span>
                      </div>
                    </label>
                    <span className="item-badge">{Number(item.qty.toFixed(1))} {item.unit}</span>
                  </div>
                );
              })
            )}
          </section>

          <section className="card-section">
            <h2 className="section-title-household">🧼 Household & Monthly Appliances Draft</h2>
            {compiled.household.length === 0 ? (
              <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>No household entries active.</p>
            ) : (
              compiled.household.map((item, idx) => {
                const isChecked = !!checkedItems[`h-${idx}`];
                return (
                  <div key={idx} className={`large-list-item ${isChecked ? 'struck-card' : ''}`}>
                    <label className="checkbox-label">
                      <input 
                        type="checkbox" 
                        className="huge-checkbox" 
                        checked={isChecked} 
                        onChange={() => setCheckedItems(prev => ({ ...prev, [`h-${idx}`]: !prev[`h-${idx}`] }))} 
                      />
                      <span className={isChecked ? 'struck-text' : ''}>{item.name}</span>
                    </label>
                    <span className="item-badge">{Number(item.qty.toFixed(1))} {item.unit}</span>
                  </div>
                );
              })
            )}
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }} className="no-print">
            <button 
              className="action-btn"
              onClick={() => window.print()}
              style={{ background: '#475569', border: 'none', color: 'white', padding: '16px', borderRadius: '14px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              🖨️ Print / Save List as PDF
            </button>

            <button 
              className="action-btn"
              style={{ background: '#2563eb', border: 'none', color: 'white', padding: '16px', borderRadius: '14px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}
              onClick={async () => {
                const allItems = [...compiled.food, ...compiled.household].map(item => ({
                  name: item.name,
                  qty: item.qty
                }));

                if (allItems.length === 0) return alert("Your shopping list is empty!");

                try {
                  const response = await fetch('http://localhost:8000/api/log-purchase', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ items: allItems })
                  });

                  if (!response.ok) throw new Error("Database sync failed.");
                  
                  alert("🎉 Trip Completed! Your purchase patterns have been successfully saved to SQLite.");
                  window.location.reload();
                } catch (err) {
                  alert("Error logging purchase: " + err.message);
                }
              }}
            >
              className="action-btn"
              Confirm & Save Final Shopping List ✨
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
