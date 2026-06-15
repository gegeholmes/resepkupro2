import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function AddNewMenu() {
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('single'); // 'single' atau 'batch'
  const [outlets, setOutlets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [preview, setPreview] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    outlet: '',
    category: '',
    image: null
  });

  const [batchText, setBatchText] = useState('');

  useEffect(() => {
    checkAccess();
  }, []);

  // Update categories whenever outlet changes
  useEffect(() => {
    if (userProfile && formData.outlet) {
      fetchCategories(userProfile.org_id, formData.outlet);
    } else {
      setCategories([]);
    }
  }, [formData.outlet, userProfile]);

  const checkAccess = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setUserProfile(profile);
        await fetchOutlets(profile);
      }
    } catch (err) {
      console.error("Error accessing profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOutlets = async (profile) => {
    let data;
    if (profile.role === 'owner') {
      const { data: ownerData } = await supabase
        .from('outlets')
        .select('name')
        .eq('org_id', profile.org_id);
      data = ownerData;
    } else {
      const { data: staffData } = await supabase
        .from('user_outlet_access')
        .select('outlets(name)')
        .eq('user_id', profile.id);
      data = staffData?.map(item => item.outlets) || [];
    }
    setOutlets(data || []);
  };

  const fetchCategories = async (orgId, outletName) => {
    const { data } = await supabase
      .from('recipes')
      .select('category')
      .eq('org_id', orgId)
      .eq('outlet', outletName);
    
    if (data) {
      const uniqueCats = [...new Set(data.map(item => item.category).filter(Boolean))];
      setCategories(uniqueCats);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      setPreview(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `menu-photos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('resep')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('resep').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const saveSingle = async () => {
    if (!formData.name || !formData.outlet) return alert("Menu Name and Outlet are required!");

    setLoading(true);
    try {
      let imageUrl = null;
      if (formData.image) imageUrl = await uploadImage(formData.image);

      const { data, error } = await supabase.from('recipes').insert([{
        name: formData.name,
        outlet: formData.outlet,
        category: formData.category,
        image_url: imageUrl,
        org_id: userProfile.org_id
      }]).select();

      if (error) throw error;
      
      alert("Recipe created successfully!");
      setFormData({ ...formData, name: '', image: null });
      setPreview(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveBatch = async () => {
    const names = batchText.split('\n').map(n => n.trim()).filter(n => n);
    if (!formData.outlet || names.length === 0) return alert("Select Outlet and enter names!");

    setLoading(true);
    try {
      const batchData = names.map(name => ({
        name,
        outlet: formData.outlet,
        category: formData.category,
        org_id: userProfile.org_id
      }));

      const { error } = await supabase.from('recipes').insert(batchData);
      if (error) throw error;

      alert(`Success! Created ${names.length} recipes.`);
      setBatchText('');
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={loadingOverlay}>Processing...</div>;

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <div style={headerSectionStyle}>
          <h1 style={titleStyle}>Create New Recipe</h1>
          <p style={subtitleStyle}>Connected as <b>{userProfile?.full_name}</b></p>
        </div>

        <div style={cardStyle}>
          <div style={toggleContainer}>
            <button 
              style={mode === 'single' ? activeToggle : inactiveToggle} 
              onClick={() => setMode('single')}
            >Single Entry</button>
            <button 
              style={mode === 'batch' ? activeToggle : inactiveToggle} 
              onClick={() => setMode('batch')}
            >Batch (Excel)</button>
          </div>

          <div style={formGridStyle}>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Outlet / Station</label>
              <select 
                style={inputStyle} 
                value={formData.outlet}
                onChange={(e) => setFormData({...formData, outlet: e.target.value})}
              >
                <option value="">-- Select Outlet --</option>
                {outlets.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}
              </select>
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Category</label>
              <input 
                style={inputStyle} 
                list="cats" 
                placeholder="e.g., Dessert"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              />
              <datalist id="cats">
                {categories.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>

          {mode === 'single' ? (
            <div style={{marginTop: '20px'}}>
              <div style={inputGroupStyle}>
                <label style={labelStyle}>Menu Name</label>
                <input 
                  style={inputStyle} 
                  placeholder="e.g., Wagyu Steak" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div style={{marginTop: '20px'}}>
                <label style={labelStyle}>Menu Photo</label>
                <div 
                  style={uploadAreaStyle} 
                  onClick={() => document.getElementById('fileInput').click()}
                >
                  {preview ? <img src={preview} style={previewImg} alt="preview" /> : <span>Click to upload photo</span>}
                  <input type="file" id="fileInput" hidden onChange={handleImageChange} accept="image/*" />
                </div>
              </div>
              <button style={btnSubmitStyle} onClick={saveSingle}>CREATE SINGLE RECIPE</button>
            </div>
          ) : (
            <div style={{marginTop: '20px'}}>
              <label style={labelStyle}>Paste Menu Names (One per line)</label>
              <textarea 
                style={textareaStyle} 
                placeholder="Menu 1&#10;Menu 2&#10;Menu 3..." 
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
              />
              <button style={{...btnSubmitStyle, background: '#8e44ad'}} onClick={saveBatch}>RUN BATCH CREATE</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- CSS STYLING (JSX Objects) ---
const pageStyle = { 
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-start',
  padding: '60px 20px', 
  background: '#f4f7f6', 
  minHeight: '100vh', 
  marginLeft: '260px', 
  fontFamily: "'Inter', sans-serif" 
};

const containerStyle = {
  width: '100%',
  maxWidth: '700px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center'
};

const headerSectionStyle = { 
  marginBottom: '30px',
  textAlign: 'center' 
};

const titleStyle = { fontSize: '2.2rem', fontWeight: '800', color: '#1a1a1a', margin: 0 };
const subtitleStyle = { color: '#666', marginTop: '8px' };

const cardStyle = { 
  background: 'white', 
  padding: '40px', 
  borderRadius: '24px', 
  boxShadow: '0 10px 30px rgba(0,0,0,0.05)', 
  width: '100%'
};

const toggleContainer = { 
  display: 'flex', 
  background: '#f1f5f9', 
  padding: '6px', 
  borderRadius: '14px', 
  width: 'fit-content', 
  margin: '0 auto 35px auto' 
};

const inactiveToggle = { padding: '10px 24px', border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: '10px', fontWeight: '600', color: '#64748b', transition: '0.2s' };
const activeToggle = { ...inactiveToggle, background: 'white', color: '#1a1a1a', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' };
const formGridStyle = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' };
const inputGroupStyle = { display: 'flex', flexDirection: 'column', gap: '8px' };
const labelStyle = { fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' };
const inputStyle = { padding: '14px', border: '1.5px solid #e2e8f0', borderRadius: '12px', fontSize: '14px', outline: 'none', transition: '0.2s' };
const uploadAreaStyle = { border: '2px dashed #cbd5e1', borderRadius: '16px', height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: '#f8fafc', overflow: 'hidden', transition: '0.2s' };
const previewImg = { width: '100%', height: '100%', objectFit: 'cover' };
const btnSubmitStyle = { width: '100%', padding: '18px', background: '#1a1a1a', color: '#d4af37', border: 'none', borderRadius: '14px', fontWeight: '800', marginTop: '30px', cursor: 'pointer', fontSize: '15px', letterSpacing: '1px', transition: '0.3s' };
const textareaStyle = { width: '100%', height: '220px', padding: '15px', borderRadius: '12px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginTop: '10px', outline: 'none', resize: 'vertical' };
const loadingOverlay = { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f4f7f6', color: '#d4af37', fontWeight: 'bold' };

export default AddNewMenu;