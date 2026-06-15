import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate, useLocation } from 'react-router-dom';

function ManageRecipeDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  
  const [recipes, setRecipes] = useState([]);
  const [outlets, setOutlets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [recipeIngredients, setRecipeIngredients] = useState([]);

  const [selectedRecipeId, setSelectedRecipeId] = useState('');
  const [filters, setFilters] = useState({ outlet: '', category: '' });
  
  const [editData, setEditData] = useState({ name: '', category: '', outlet: '', method: '', image_url: '' });
  const [newIng, setNewIng] = useState({ id: '', qty: '' });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return navigate('/login');

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setUserProfile(profile);
        await Promise.all([
          fetchOutlets(profile),
          fetchIngredients(profile.org_id)
        ]);
        
        const params = new URLSearchParams(location.search);
        const idFromUrl = params.get('id');
        if (idFromUrl) setSelectedRecipeId(idFromUrl);
      }
    } catch (err) {
      console.error("Access error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOutlets = async (profile) => {
    let data;
    if (profile.role === 'owner') {
      const { data: ownerData } = await supabase.from('outlets').select('name').eq('org_id', profile.org_id);
      data = ownerData;
    } else {
      const { data: staffData } = await supabase.from('user_outlet_access').select('outlets(name)').eq('user_id', profile.id);
      data = staffData?.map(item => item.outlets) || [];
    }
    setOutlets(data || []);
  };

  const fetchIngredients = async (orgId) => {
    const { data } = await supabase.from('ingredients').select('*').eq('org_id', orgId).order('name');
    setIngredients(data || []);
  };

  // 1. Refresh Daftar Resep (Hanya untuk Dropdown)
  useEffect(() => {
    if (userProfile) refreshRecipeList();
  }, [filters, userProfile]);

  const refreshRecipeList = async () => {
    let query = supabase.from('recipes').select('id, name, category, outlet').eq('org_id', userProfile.org_id);
    if (filters.outlet) query = query.eq('outlet', filters.outlet);
    if (filters.category) query = query.eq('category', filters.category);
    
    const { data } = await query.order('name');
    setRecipes(data || []);

    if (data) {
      const uniqueCats = [...new Set(data.map(r => r.category).filter(Boolean))];
      setCategories(uniqueCats);
    }
  };

  // 2. Load Detail LANGSUNG dari Database saat ID dipilih
  useEffect(() => {
    if (selectedRecipeId) {
      loadFullDetails();
    } else {
      resetForm();
    }
  }, [selectedRecipeId]);

  const loadFullDetails = async () => {
    try {
      // Ambil data resep terbaru
      const { data: recipe, error } = await supabase
        .from('recipes')
        .select('*')
        .eq('id', selectedRecipeId)
        .single();

      if (error) throw error;

      if (recipe) {
        setEditData({
          name: recipe.name,
          category: recipe.category || '',
          outlet: recipe.outlet || '',
          method: recipe.method || '',
          image_url: recipe.image_url
        });
        setPreview(recipe.image_url);
        
        // Ambil ingredients
        const { data: ingData } = await supabase
          .from('recipe_ingredients')
          .select('*, ingredients(*)')
          .eq('recipe_id', selectedRecipeId);
        
        setRecipeIngredients(ingData || []);
      }
    } catch (err) {
      console.error("Gagal load detail:", err.message);
    }
  };

  const resetForm = () => {
    setEditData({ name: '', category: '', outlet: '', method: '', image_url: '' });
    setRecipeIngredients([]);
    setPreview(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEditData({ ...editData, image: file });
      setPreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file) => {
    const fileName = `${Date.now()}_${file.name.replace(/\s/g, '_')}`;
    const { error } = await supabase.storage.from('resep').upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from('resep').getPublicUrl(fileName).data.publicUrl;
  };

  const updateMenuInfo = async () => {
    setLoading(true);
    try {
      let finalImageUrl = editData.image_url;
      if (editData.image) finalImageUrl = await uploadImage(editData.image);

      const { error } = await supabase.from('recipes').update({
        name: editData.name,
        category: editData.category,
        outlet: editData.outlet,
        image_url: finalImageUrl
      }).eq('id', selectedRecipeId);

      if (error) throw error;
      alert("Recipe info updated!");
      refreshRecipeList();
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addIngredient = async () => {
    if (!newIng.id || !newIng.qty) return;
    const { error } = await supabase.from('recipe_ingredients').insert([{
      recipe_id: selectedRecipeId,
      ingredient_id: newIng.id,
      amount_needed: newIng.qty
    }]);
    if (error) alert(error.message);
    else {
      setNewIng({ id: '', qty: '' });
      loadFullDetails(); // Refresh list
    }
  };

  const deleteIng = async (id) => {
    if (window.confirm("Remove this ingredient?")) {
      await supabase.from('recipe_ingredients').delete().eq('id', id);
      loadFullDetails();
    }
  };

  const saveSOP = async () => {
    const { error } = await supabase.from('recipes')
      .update({ method: editData.method })
      .eq('id', selectedRecipeId);
    if (error) alert(error.message);
    else alert("SOP Saved!");
  };

  if (loading && !userProfile) return <div style={loadingStyle}>Loading Management System...</div>;

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <h2 style={headerStyle}>Manage Recipe Details</h2>

        <div style={filterCardStyle}>
          <div style={filterGrid}>
            <div style={inputGroup}>
              <label style={labelStyle}>Filter Outlet</label>
              <select style={selectStyle} value={filters.outlet} onChange={(e) => setFilters({...filters, outlet: e.target.value})}>
                <option value="">All Outlets</option>
                {outlets.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}
              </select>
            </div>
            <div style={inputGroup}>
              <label style={labelStyle}>Filter Category</label>
              <select style={selectStyle} value={filters.category} onChange={(e) => setFilters({...filters, category: e.target.value})}>
                <option value="">All Categories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={inputGroup}>
              <label style={{...labelStyle, color: '#d4af37'}}>Select Recipe</label>
              <select style={{...selectStyle, border: '2px solid #d4af37'}} value={selectedRecipeId} onChange={(e) => setSelectedRecipeId(e.target.value)}>
                <option value="">-- Choose Recipe --</option>
                {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {selectedRecipeId && (
          <>
            <div style={cardStyle}>
              <h3 style={sectionTitle}>✏️ Edit Menu Info</h3>
              <div style={editGrid}>
                <div>
                  <div style={inputGroup}>
                    <label style={labelStyle}>Menu Name</label>
                    <input style={inputStyle} value={editData.name} onChange={(e) => setEditData({...editData, name: e.target.value})} />
                  </div>
                  <div style={inputGroup}>
                    <label style={labelStyle}>Category</label>
                    <input style={inputStyle} list="edit-cats" value={editData.category} onChange={(e) => setEditData({...editData, category: e.target.value})} />
                    <datalist id="edit-cats">
                      {categories.map(c => <option key={c} value={c} />)}
                    </datalist>
                  </div>
                  <div style={inputGroup}>
                    <label style={labelStyle}>Outlet</label>
                    <select style={selectStyle} value={editData.outlet} onChange={(e) => setEditData({...editData, outlet: e.target.value})}>
                      {outlets.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Update Photo</label>
                  <div style={previewArea} onClick={() => document.getElementById('edit-file').click()}>
                    {preview ? <img src={preview} style={imgStyle} alt="Recipe" /> : <span>Upload Photo</span>}
                    <input type="file" id="edit-file" hidden onChange={handleImageChange} accept="image/*" />
                  </div>
                </div>
              </div>
              <button style={btnUpdate} onClick={updateMenuInfo}>UPDATE BASIC INFO</button>
            </div>

            <div style={cardStyle}>
              <h3 style={sectionTitle}>🍎 Recipe Ingredients</h3>
              <div style={ingInputRow}>
                <select style={selectStyle} value={newIng.id} onChange={(e) => setNewIng({...newIng, id: e.target.value})}>
                  <option value="">-- Select Ingredient --</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                </select>
                <input type="number" placeholder="Qty" style={inputStyle} value={newIng.qty} onChange={(e) => setNewIng({...newIng, qty: e.target.value})} />
                <button style={btnAdd} onClick={addIngredient}>ADD</button>
              </div>
              
              <div style={tableWrapper}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Ingredient</th>
                      <th style={thStyle}>Qty</th>
                      <th style={thStyle}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recipeIngredients.map(item => (
                      <tr key={item.id}>
                        <td style={tdStyle}>{item.ingredients?.name}</td>
                        <td style={tdStyle}>{item.amount_needed} {item.ingredients?.unit}</td>
                        <td style={tdStyle}>
                          <button style={btnDel} onClick={() => deleteIng(item.id)}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={cardStyle}>
              <h3 style={sectionTitle}>📝 Cooking Method (SOP)</h3>
              <textarea 
                style={textareaStyle} 
                placeholder="Describe step-by-step..."
                value={editData.method}
                onChange={(e) => setEditData({...editData, method: e.target.value})}
              />
              <button style={btnSaveSOP} onClick={saveSOP}>SAVE SOP CHANGES</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// --- STYLES ---
const pageStyle = { marginLeft: '260px', padding: '40px 20px', background: '#f8f9fa', minHeight: '100vh', fontFamily: "'Inter', sans-serif" };
const containerStyle = { maxWidth: '900px', margin: '0 auto' };
const headerStyle = { borderLeft: '5px solid #d4af37', paddingLeft: '15px', marginBottom: '30px', color: '#1a1a1a' };
const filterCardStyle = { background: 'white', padding: '20px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '25px' };
const filterGrid = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' };
const cardStyle = { background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '25px' };
const sectionTitle = { fontSize: '16px', marginBottom: '20px', color: '#1a1a1a' };
const editGrid = { display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '30px' };
const inputGroup = { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '15px' };
const labelStyle = { fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' };
const inputStyle = { padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', outline: 'none' };
const selectStyle = { padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', background: 'white' };
const previewArea = { height: '180px', border: '2px dashed #cbd5e1', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden' };
const imgStyle = { width: '100%', height: '100%', objectFit: 'cover' };
const btnUpdate = { width: '100%', padding: '15px', background: '#8e44ad', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' };
const ingInputRow = { display: 'grid', gridTemplateColumns: '2fr 1fr 80px', gap: '10px', marginBottom: '20px' };
const btnAdd = { background: '#d4af37', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' };
const tableWrapper = { border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const thStyle = { background: '#f8fafc', padding: '12px', textAlign: 'left', fontSize: '12px', color: '#64748b' };
const tdStyle = { padding: '12px', borderTop: '1px solid #e2e8f0', fontSize: '14px' };
const btnDel = { background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' };
const textareaStyle = { width: '100%', height: '200px', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '10px', resize: 'vertical', outline: 'none' };
const btnSaveSOP = { width: '100%', padding: '15px', background: '#1a1a1a', color: '#d4af37', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', marginTop: '15px' };
const loadingStyle = { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#d4af37', fontWeight: 'bold' };

export default ManageRecipeDetail;