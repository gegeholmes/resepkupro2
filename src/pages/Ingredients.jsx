import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

function Ingredients() {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [userProfile, setUserProfile] = useState(null);
  const [bulkText, setBulkText] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    price: '',
    size: '',
    unit: 'gr',
    yield: 100
  });

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      if (authError) throw authError;
      if (!session) return;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profile) {
        setUserProfile(profile);
        await loadData(profile.org_id);
      }
    } catch (err) {
      console.error("💥 System Error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async (orgId) => {
    if (!orgId) return;
    const { data, error } = await supabase
      .from('ingredients')
      .select('*')
      .eq('org_id', orgId)
      .order('name', { ascending: true });

    if (!error) setIngredients(data || []);
  };

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    if (id === 'price' || id === 'size') {
      const rawValue = value.replace(/[^0-9]/g, '');
      const formatted = rawValue ? new Intl.NumberFormat('id-ID').format(rawValue) : '';
      setFormData({ ...formData, [id]: formatted });
    } else {
      setFormData({ ...formData, [id]: value });
    }
  };

  const getRawNumber = (val) => parseInt(val.toString().replace(/\./g, '')) || 0;

  const processBulkPaste = async () => {
    if (!bulkText.trim()) return alert("Please paste data from Excel first!");

    const rows = bulkText.trim().split('\n');
    const newItems = rows.map(row => {
      const cols = row.split('\t'); 
      return {
        name: cols[0]?.trim(),
        purchase_price: parseInt(cols[1]?.replace(/[^0-9]/g, '')) || 0,
        package_size: parseInt(cols[2]?.replace(/[^0-9]/g, '')) || 0,
        unit: cols[3]?.trim().toLowerCase() || 'gr',
        yield: parseInt(cols[4]) || 100,
        org_id: userProfile.org_id
      };
    }).filter(item => item.name && item.purchase_price > 0);

    if (newItems.length === 0) return alert("Data format not recognized.");

    if (window.confirm(`Add ${newItems.length} items at once?`)) {
      const { error } = await supabase.from('ingredients').insert(newItems);
      if (error) {
        alert("Failed: " + error.message);
      } else {
        alert("Data imported successfully!");
        setBulkText('');
        loadData(userProfile.org_id);
      }
    }
  };

  const saveIngredient = async () => {
    const { id, name, price, size, unit, yield: yld } = formData;
    const rawPrice = getRawNumber(price);
    const rawSize = getRawNumber(size);

    if (!name || rawPrice <= 0 || rawSize <= 0) return alert("Please complete the data!");

    const obj = {
      name,
      purchase_price: rawPrice,
      package_size: rawSize,
      unit,
      yield: yld,
      org_id: userProfile.org_id
    };

    if (isEditing) {
      const { error } = await supabase.from('ingredients').update(obj).eq('id', id);
      if (!error) {
        alert("Ingredient updated successfully!");
        cancelEdit();
        loadData(userProfile.org_id);
      } else {
        alert("Update failed: " + error.message);
      }
    } else {
      const { error } = await supabase.from('ingredients').insert([obj]);
      if (!error) {
        alert("Ingredient saved successfully!");
        setFormData({ id: '', name: '', price: '', size: '', unit: 'gr', yield: 100 });
        loadData(userProfile.org_id);
      } else {
        alert("Save failed: " + error.message);
      }
    }
  };

  const deleteIngredient = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      const { error } = await supabase.from('ingredients').delete().eq('id', id);
      if (!error) {
        alert("Ingredient deleted!");
        loadData(userProfile.org_id);
      } else {
        alert("Delete failed: " + error.message);
      }
    }
  };

  const startEdit = (item) => {
    setIsEditing(true);
    setFormData({
      id: item.id,
      name: item.name,
      price: item.purchase_price.toLocaleString('id-ID'),
      size: item.package_size.toLocaleString('id-ID'),
      unit: item.unit,
      yield: item.yield
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setFormData({ id: '', name: '', price: '', size: '', unit: 'gr', yield: 100 });
  };

  const filteredIngredients = ingredients.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div style={loadingOverlay}>Connecting to Database...</div>;

  return (
    <div style={pageStyle}>
      <div style={headerSectionStyle}>
        <h1 style={titleStyle}>Ingredients Master</h1>
        <p style={subtitleStyle}>Status: <b>{userProfile ? `Connected as ${userProfile.full_name}` : "Checking Access..."}</b></p>
      </div>

      {/* Batch Paste Section - Hidden during Edit */}
      {!isEditing && (
        <div style={{...cardStyle, marginBottom: '20px', border: '2px dashed #d4af37'}}>
          <h3 style={{marginTop: 0, fontSize: '14px'}}>🚀 Quick Batch Paste (from Excel)</h3>
          <p style={{fontSize: '11px', color: '#666'}}>Format: Name [Tab] Price [Tab] Size [Tab] Unit [Tab] Yield</p>
          <textarea 
            style={bulkInputStyle} 
            placeholder="Paste rows from Excel here..."
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <button onClick={processBulkPaste} style={{...btnSaveStyle, background: '#d4af37', color: '#1a1a1a', marginTop: '10px'}}>
            Import Bulk Data
          </button>
        </div>
      )}
      
      {/* Form Card */}
      <div style={cardStyle}>
        <h3 style={{marginTop: 0, fontSize: '14px'}}>{isEditing ? "✏️ Edit Ingredient" : "➕ Manual Add"}</h3>
        <div style={formGridStyle}>
          <div style={inputGroupStyle}><label style={labelStyle}>Ingredient Name</label><input type="text" id="name" value={formData.name} onChange={handleInputChange} style={inputStyle} placeholder="Example: Red Onion" /></div>
          <div style={inputGroupStyle}><label style={labelStyle}>Purchase Price (Rp)</label><input type="text" id="price" value={formData.price} onChange={handleInputChange} style={inputStyle} placeholder="0" /></div>
          <div style={inputGroupStyle}><label style={labelStyle}>Package Size</label><input type="text" id="size" value={formData.size} onChange={handleInputChange} style={inputStyle} placeholder="1000" /></div>
          <div style={inputGroupStyle}>
            <label style={labelStyle}>Unit</label>
            <select id="unit" value={formData.unit} onChange={handleInputChange} style={inputStyle}>
              <option value="gr">Gram (gr)</option>
              <option value="ml">Milliliter (ml)</option>
              <option value="pcs">Pieces (pcs)</option>
            </select>
          </div>
          <div style={inputGroupStyle}><label style={labelStyle}>Yield (%)</label><input type="number" id="yield" value={formData.yield} onChange={handleInputChange} style={inputStyle} /></div>
        </div>
        <div style={{display: 'flex', gap: '10px'}}>
          <button onClick={saveIngredient} style={btnSaveStyle}>{isEditing ? "Update Ingredient" : "Save Ingredient"}</button>
          {isEditing && <button onClick={cancelEdit} style={{...btnSaveStyle, background: '#eee', color: '#666'}}>Cancel</button>}
        </div>
      </div>

      {/* Table Card */}
      <div style={{...cardStyle, marginTop: '20px'}}>
        <div style={tableControlsStyle}>
          <input type="text" placeholder="🔍 Search ingredients..." style={searchStyle} onChange={(e) => setSearch(e.target.value)} />
          <div style={countBadgeStyle}>{filteredIngredients.length} Ingredients Registered</div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Ingredient Details</th>
                <th style={thStyle}>Purchase Price</th>
                <th style={thStyle}>Yield</th>
                <th style={thStyle}>Net Cost</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredIngredients.length > 0 ? (
                filteredIngredients.map((item) => {
                  const netto = (item.purchase_price / item.package_size) / (item.yield / 100);
                  return (
                    <tr key={item.id} style={trStyle}>
                      <td style={tdStyle}><div style={ingNameStyle}>{item.name}</div><div style={ingSubStyle}>ID: #{item.id.toString().slice(0,5)}</div></td>
                      <td style={tdStyle}><div style={priceTextStyle}>Rp {item.purchase_price.toLocaleString('id-ID')}</div><div style={ingSubStyle}>per {item.package_size} {item.unit}</div></td>
                      <td style={tdStyle}><span style={yieldBadgeStyle}>{item.yield}%</span></td>
                      <td style={tdStyle}><div style={nettoPriceStyle}>Rp {netto.toLocaleString('id-ID', {maximumFractionDigits: 2})}</div><div style={ingSubStyle}>Cost per {item.unit}</div></td>
                      <td style={tdStyle}>
                        <div style={{display: 'flex', gap: '8px'}}>
                          <button onClick={() => startEdit(item)} style={actionBtnStyle}>✏️</button>
                          <button onClick={() => deleteIngredient(item.id, item.name)} style={{...actionBtnStyle, background: '#ffebee'}}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan="5" style={{textAlign: 'center', padding: '40px', color: '#999'}}>No data found in database.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const bulkInputStyle = { width: '100%', height: '80px', padding: '12px', borderRadius: '12px', border: '1px solid #eee', background: '#fcfcfc', fontSize: '13px', fontFamily: 'monospace', outline: 'none' };
const loadingOverlay = { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f4f7f6', color: '#d4af37', fontWeight: 'bold', marginLeft: '260px' };
const pageStyle = { padding: '40px', background: '#f4f7f6', minHeight: '100vh', marginLeft: '260px', fontFamily: "'Inter', sans-serif" };
const headerSectionStyle = { marginBottom: '30px' };
const titleStyle = { fontSize: '2rem', fontWeight: '800', color: '#1a1a1a', margin: 0 };
const subtitleStyle = { color: '#666', marginTop: '5px' };
const cardStyle = { background: 'white', padding: '30px', borderRadius: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.05)' };
const formGridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px', marginBottom: '25px' };
const inputGroupStyle = { display: 'flex', flexDirection: 'column', gap: '8px' };
const labelStyle = { fontSize: '12px', fontWeight: '700', color: '#444' };
const inputStyle = { padding: '14px', border: '1.5px solid #eee', borderRadius: '12px', fontSize: '14px', background: '#f9f9f9' };
const btnSaveStyle = { padding: '14px 28px', background: '#1a1a1a', color: '#d4af37', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer' };
const actionBtnStyle = { padding: '8px', background: '#f5f5f5', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px' };
const tableControlsStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' };
const searchStyle = { padding: '12px 20px', borderRadius: '30px', border: '1px solid #ddd', width: '300px' };
const countBadgeStyle = { padding: '8px 16px', background: '#f0f0f0', borderRadius: '20px', fontSize: '12px', color: '#666', fontWeight: '600' };
const tableStyle = { width: '100%', borderCollapse: 'separate', borderSpacing: '0 8px' };
const thStyle = { padding: '15px 20px', textAlign: 'left', fontSize: '11px', color: '#999', textTransform: 'uppercase' };
const trStyle = { background: '#fff' };
const tdStyle = { padding: '20px', borderTop: '1px solid #f1f1f1', borderBottom: '1px solid #f1f1f1' };
const ingNameStyle = { fontWeight: '800', color: '#1a1a1a', fontSize: '16px' };
const ingSubStyle = { fontSize: '12px', color: '#999', marginTop: '4px' };
const priceTextStyle = { fontWeight: '600', color: '#444' };
const yieldBadgeStyle = { padding: '4px 10px', background: '#e8f5e9', color: '#2e7d32', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' };
const nettoPriceStyle = { color: '#27ae60', fontWeight: '800', fontSize: '17px' };

export default Ingredients;